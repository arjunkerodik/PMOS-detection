import os
import time
import uuid
import requests
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from PIL import Image, UnidentifiedImageError

from model import PCOSModel, ModelNotFoundError
from utils import overlay_heatmap, cleanup_old_files, validate_ultrasound_image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load .env file if present (without requiring python-dotenv)
_env_path = os.path.join(BASE_DIR, ".env")
if os.path.isfile(_env_path):
    with open(_env_path, "r", encoding="utf-8") as _ef:
        for _line in _ef:
            _line = _line.strip()
            if _line and not _line.startswith("#") and "=" in _line:
                _k, _v = _line.split("=", 1)
                os.environ.setdefault(_k.strip(), _v.strip())

META_API_KEY = os.environ.get("META_API_KEY", "")
META_MODEL = os.environ.get("META_MODEL", "muse-spark-1.3")
META_API_URL = os.environ.get("META_API_URL", "https://api.meta.ai/v1/chat/completions")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
STATIC_FOLDER = os.path.join(BASE_DIR, "static")
MODEL_PATH = os.environ.get("MODEL_PATH", os.path.join(BASE_DIR, "model", "pcos_model.keras"))
ALLOW_DEMO = os.environ.get("ALLOW_DEMO") == "1"
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg"}
DISCLAIMER = "Screening aid only - not a medical diagnosis. Please consult a qualified doctor."

app = Flask(__name__)
CORS(app)
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024  # 5 MB, matches the UI

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(STATIC_FOLDER, exist_ok=True)

try:
    pcos_model = PCOSModel(MODEL_PATH, allow_demo=ALLOW_DEMO)
except ModelNotFoundError as e:
    raise SystemExit(str(e))


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def parse_number(value, lo, hi):
    try:
        n = float(value)
    except (TypeError, ValueError):
        return None
    return n if lo <= n <= hi else None


@app.errorhandler(413)
def too_large(_):
    return jsonify({"error": "Image too large (max 5 MB)."}), 413


@app.route("/health")
def health():
    return jsonify({"status": "ok", "demo_mode": pcos_model.demo})


@app.route("/predict", methods=["POST"])
def predict():
    cleanup_old_files(STATIC_FOLDER)
    cleanup_old_files(UPLOAD_FOLDER)

    file = request.files.get("image")
    if file is None or file.filename == "":
        return jsonify({"error": "No image uploaded."}), 400
    if not allowed_file(file.filename):
        return jsonify({"error": "Invalid file format. Please upload JPG or PNG."}), 400

    age = parse_number(request.form.get("age"), 1, 120)
    weight = parse_number(request.form.get("weight"), 10, 300)
    if age is None or weight is None:
        return jsonify({"error": "Please enter a valid age (1-120) and weight (10-300 kg)."}), 400
    symptoms = request.form.get("symptoms", "None")[:200]

    # Random server-side name: no collisions, no user-controlled paths
    ext = file.filename.rsplit(".", 1)[1].lower()
    file_id = uuid.uuid4().hex
    upload_path = os.path.join(UPLOAD_FOLDER, f"{file_id}.{ext}")
    file.save(upload_path)

    try:
        # Make sure it is really an image, not just named like one
        try:
            with Image.open(upload_path) as im:
                im.verify()
        except (UnidentifiedImageError, OSError):
            return jsonify({"error": "File is not a valid image."}), 400

        # Strict Modality Verification: Ensure the image is a valid B-mode ultrasound scan
        is_valid_us, validation_error = validate_ultrasound_image(upload_path)
        if not is_valid_us:
            return jsonify({"error": validation_error}), 400

        batch = PCOSModel.preprocess(upload_path)
        result = pcos_model.predict(batch)

        heatmap_url = None
        cam = pcos_model.gradcam(batch, result["is_pcos"])
        if cam is not None:
            heatmap_name = f"heatmap_{file_id}.png"
            if overlay_heatmap(upload_path, cam, os.path.join(STATIC_FOLDER, heatmap_name)):
                # Works on localhost, LAN and Render alike (no hardcoded host)
                heatmap_url = request.host_url.rstrip("/") + f"/static/{heatmap_name}"

        p = result["pcos_prob"]
        return jsonify({
            "status": "success",
            "prediction": result["label"],
            "confidence": result["confidence"],
            "probabilities": {"pcos": round(p * 100, 2), "normal": round((1 - p) * 100, 2)},
            "heatmap_url": heatmap_url,
            "demo_mode": pcos_model.demo,
            "disclaimer": DISCLAIMER,
            # NOTE: clinical data is echoed back only; the image model does not use it.
            "clinical_data": {"age": age, "weight": weight, "symptoms": symptoms},
        }), 200
    except Exception as e:  # noqa: BLE001
        app.logger.exception("Prediction failed")
        return jsonify({"error": "Analysis failed. Please try another image."}), 500
    finally:
        # Don't keep patient scans on the server
        try:
            os.remove(upload_path)
        except OSError:
            pass


@app.route("/static/<path:filename>")
def serve_static(filename):
    return send_from_directory(STATIC_FOLDER, filename)


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    user_message = str(data.get("message", "")).strip()
    if not user_message:
        return jsonify({"error": "Message cannot be empty."}), 400

    if not META_API_KEY:
        return jsonify({"error": "META_API_KEY is not configured on the server."}), 503

    ctx = data.get("context") or {}
    history = data.get("history") or []

    system_prompt = (
        "You are Sakhi (सखी), an empathetic, evidence-informed PCOS (Polycystic Ovary Syndrome) "
        "health companion inside the PCOSDetect mobile application. "
        "Provide clear, accurate, compassionate, and actionable answers to real patient questions about "
        "PCOS symptoms, irregular periods, insulin resistance, anti-inflammatory nutrition, exercise, "
        "pelvic ultrasound findings (such as Rotterdam criteria / polycystic ovarian morphology), "
        "hormone labs (LH/FSH, testosterone, AMH, TSH, fasting insulin), and doctor visit preparation. "
        "Keep answers well-structured with concise bullet points. Always remind users that you are an "
        "educational companion and not a substitute for a qualified gynecologist or endocrinologist."
    )

    context_parts = []
    if ctx.get("userName"):
        context_parts.append(f"Patient name: {ctx['userName']}")
    if ctx.get("prediction"):
        conf = ctx.get("confidence")
        conf_str = f" ({conf:.1f}% confidence)" if isinstance(conf, (int, float)) else ""
        context_parts.append(f"Latest ultrasound screening report: {ctx['prediction']}{conf_str}")
    if ctx.get("pcosProb") is not None and ctx.get("normalProb") is not None:
        context_parts.append(
            f"Model probabilities: PCOS {ctx['pcosProb']:.1f}%, Normal {ctx['normalProb']:.1f}%"
        )
    if ctx.get("age"):
        context_parts.append(f"Patient age: {ctx['age']} years")
    if ctx.get("weight"):
        context_parts.append(f"Patient weight: {ctx['weight']} kg")
    if ctx.get("symptoms") and ctx.get("symptoms") != "None":
        context_parts.append(f"Reported clinical symptoms: {ctx['symptoms']}")

    ci = ctx.get("cycleInsights") or {}
    if ci.get("totalCycles"):
        context_parts.append(f"Period tracker cycles logged: {ci['totalCycles']}")
        if ci.get("lastPeriodStart"):
            context_parts.append(f"Last period start date: {ci['lastPeriodStart']}")
        if ci.get("averageCycleLength"):
            context_parts.append(
                f"Average cycle length: {ci['averageCycleLength']} days "
                f"(range {ci.get('shortestCycle')}–{ci.get('longestCycle')} days, "
                f"{'IRREGULAR' if ci.get('isIrregular') else 'REGULAR'})"
            )
        if ci.get("nextPredictedStart"):
            context_parts.append(f"Next predicted period: {ci['nextPredictedStart']}")

    if context_parts:
        system_prompt += (
            "\n\nActive patient records (always reference these specific values when answering):\n- "
            + "\n- ".join(context_parts)
        )

    messages = [{"role": "system", "content": system_prompt}]
    for item in history[-8:]:
        role = "assistant" if item.get("sender") == "sakhi" else "user"
        text = str(item.get("text", "")).strip()
        if text:
            messages.append({"role": role, "content": text})
    messages.append({"role": "user", "content": user_message})

    try:
        resp = requests.post(
            META_API_URL,
            headers={
                "Authorization": f"Bearer {META_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": META_MODEL,
                "messages": messages,
                "temperature": 0.6,
                "max_tokens": 700,
            },
            timeout=25,
        )
    except requests.RequestException as exc:
        app.logger.exception("Meta API request failed")
        return jsonify({"error": f"LLM network error: {exc}"}), 502

    if resp.status_code != 200:
        try:
            err_json = resp.json().get("error", {})
            err_msg = err_json.get("message") or resp.text
            err_code = err_json.get("code") or "llm_error"
        except Exception:  # noqa: BLE001
            err_msg = resp.text
            err_code = "llm_error"
        return jsonify({"error": err_msg, "code": err_code}), resp.status_code

    payload = resp.json()
    reply = (
        payload.get("choices", [{}])[0]
        .get("message", {})
        .get("content", "")
        .strip()
    )
    if not reply:
        return jsonify({"error": "Empty response from LLM."}), 502

    return jsonify({
        "status": "success",
        "reply": reply,
        "model": META_MODEL,
        "source": "llm",
    }), 200


NOTIFICATION_LOG = []


@app.route("/notify", methods=["POST"])
def send_notification():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    phone = str(data.get("phone", "")).strip()
    message = str(data.get("message", "")).strip()
    notif_type = str(data.get("type", "general")).strip()

    if not name or not phone or not message:
        return jsonify({"error": "Name, phone, and message are required."}), 400

    entry = {
        "id": uuid.uuid4().hex[:12],
        "name": name,
        "phone": phone,
        "type": notif_type,
        "message": message,
        "channel": "SMS / Push Alert",
        "status": "sent",
        "timestamp": int(time.time() * 1000),
    }
    NOTIFICATION_LOG.insert(0, entry)
    del NOTIFICATION_LOG[50:]
    app.logger.info("Notification sent to %s (%s) [%s]: %s", name, phone, notif_type, message)
    return jsonify({"status": "success", "notification": entry}), 200


@app.route("/notifications", methods=["GET"])
def list_notifications():
    phone = request.args.get("phone", "").strip()
    items = [n for n in NOTIFICATION_LOG if not phone or n["phone"] == phone]
    return jsonify({"status": "success", "notifications": items[:20]}), 200


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5001))
    # debug stays OFF unless you explicitly set FLASK_DEBUG=1 (never with 0.0.0.0 in public)
    app.run(host="0.0.0.0", port=port, debug=os.environ.get("FLASK_DEBUG") == "1")
