import os
import time
import cv2
import numpy as np

# Load OpenCV's built-in frontal face cascade for human portrait detection
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")


def has_skin_tone(img, bbox):
    """Calculates percentage of pixels in bounding box matching human skin chrominance."""
    x, y, w, h = bbox
    roi = img[y:y + h, x:x + w]
    if roi.size == 0:
        return 0.0
    ycrcb = cv2.cvtColor(roi, cv2.COLOR_BGR2YCrCb)
    cr = ycrcb[:, :, 1]
    cb = ycrcb[:, :, 2]
    # Standard human skin chrominance distribution
    skin_mask = (cr >= 135) & (cr <= 180) & (cb >= 85) & (cb <= 135)
    return float(np.mean(skin_mask))


def validate_ultrasound_image(image_path):
    """
    Validates whether an uploaded image is a legitimate B-mode ovarian ultrasound scan.
    Rejects human portraits, selfies, natural color photos, documents, and blank images.
    Returns (is_valid: bool, error_message: str).
    """
    img = cv2.imread(image_path)
    if img is None:
        return False, "Unable to decode image file. Please upload a valid JPG or PNG scan."

    h, w = img.shape[:2]
    if h < 80 or w < 80:
        return False, "Image resolution too low. Please upload a clear ovarian ultrasound scan."

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # 1. Human Portrait / Face Detection with skin-tone verification
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=4, minSize=(40, 40))
    for f in faces:
        if has_skin_tone(img, f) > 0.18:
            return False, "Invalid image: Human portrait or selfie detected. Please upload an ovarian B-mode ultrasound scan."

    # 2. Color Distribution & Chromatic Variance (B-mode ultrasound is strictly grayscale)
    (B, G, R) = cv2.split(img.astype("float"))
    rg = np.absolute(R - G)
    yb = np.absolute(0.5 * (R + G) - B)
    std_rgyb = np.sqrt(np.std(rg) ** 2 + np.std(yb) ** 2)
    mean_rgyb = np.sqrt(np.mean(rg) ** 2 + np.mean(yb) ** 2)
    colorfulness = std_rgyb + (0.3 * mean_rgyb)
    diff = np.mean(np.abs(R - G) + np.abs(G - B) + np.abs(B - R))

    if colorfulness > 20.0 or diff > 16.0:
        return False, "Invalid image: Natural color photograph detected. Ovarian B-mode ultrasound scans must be monochrome sonograms."

    # 3. Acoustic Intensity & Contrast
    mean_gray = np.mean(gray)
    std_gray = np.std(gray)
    if mean_gray > 215:
        return False, "Invalid image: Image is too bright. Ultrasound scans require a dark acoustic background."
    if std_gray < 12:
        return False, "Invalid image: Insufficient acoustic contrast or blank image."

    # 4. Acoustic Speckle Texture
    lap_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    if lap_var < 8:
        return False, "Invalid image: Lacks the characteristic acoustic speckle texture of an ultrasound scan."

    return True, "Valid ultrasound scan."


def overlay_heatmap(image_path, cam, out_path, alpha=0.4):
    """Blend a Grad-CAM map (values 0-1) over the original image."""
    img = cv2.imread(image_path)
    if img is None:
        return False
    h, w = img.shape[:2]
    cam = cv2.resize(cam.astype("float32"), (w, h), interpolation=cv2.INTER_CUBIC)
    cam = np.clip(cam, 0, 1)
    heat = cv2.applyColorMap(np.uint8(255 * cam), cv2.COLORMAP_JET)
    out = cv2.addWeighted(img, 1 - alpha, heat, alpha, 0)
    return cv2.imwrite(out_path, out)


def cleanup_old_files(folder, max_age_seconds=3600):
    """Delete files older than max_age_seconds (patient scans shouldn't linger)."""
    now = time.time()
    for name in os.listdir(folder):
        path = os.path.join(folder, name)
        try:
            if os.path.isfile(path) and now - os.path.getmtime(path) > max_age_seconds:
                os.remove(path)
        except OSError:
            pass
