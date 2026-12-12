"""Real PCOS classifier wrapper (MobileNetV2 transfer learning) + Grad-CAM.

Model contract (see train.py): a flat Keras functional model whose input is a
224x224 RGB image scaled to [-1, 1] and whose output is a single sigmoid =
P(PCOS). The flat graph (no nested sub-model) lets Grad-CAM reach the last
conv layer `out_relu` directly.
"""
import os
import random
import numpy as np
from PIL import Image

IMG_SIZE = (224, 224)
LAST_CONV_LAYER = "out_relu"   # last conv activation of MobileNetV2
THRESHOLD = 0.5


class ModelNotFoundError(RuntimeError):
    pass


class PCOSModel:
    def __init__(self, model_path, allow_demo=False):
        self.model = None
        self.demo = False
        self._grad_model = None
        self._tf = None

        # A real model is megabytes; the old placeholder was ~17 bytes of text.
        if os.path.exists(model_path) and os.path.getsize(model_path) > 100_000:
            import tensorflow as tf
            self._tf = tf
            self.model = tf.keras.models.load_model(model_path, compile=False)
            print(f"Loaded model from {model_path}")
        elif allow_demo:
            self.demo = True
            print("WARNING: no trained model found -> DEMO MODE (random output).")
        else:
            raise ModelNotFoundError(
                f"No trained model at {model_path}. Run train.py first, "
                "or start with ALLOW_DEMO=1 for UI testing only."
            )

    # ---------- preprocessing ----------
    @staticmethod
    def preprocess(image_path):
        """RGB, 224x224, scaled to [-1, 1] (== mobilenet_v2.preprocess_input)."""
        img = Image.open(image_path).convert("RGB").resize(IMG_SIZE)
        arr = np.asarray(img, dtype="float32") / 127.5 - 1.0
        return np.expand_dims(arr, 0)

    # ---------- inference ----------
    def predict(self, batch):
        """Returns dict(pcos_prob, is_pcos, label, confidence[0-100])."""
        if self.demo:
            p = random.random()
        else:
            p = float(self.model.predict(batch, verbose=0)[0][0])
        is_pcos = p >= THRESHOLD
        conf = p if is_pcos else 1.0 - p
        return {
            "pcos_prob": p,
            "is_pcos": is_pcos,
            "label": "PCOS Detected" if is_pcos else "No PCOS",
            "confidence": round(conf * 100, 2),
        }

    # ---------- Grad-CAM ----------
    def gradcam(self, batch, is_pcos):
        """Real Grad-CAM for the predicted class. Returns HxW array in [0,1]
        (7x7 for MobileNetV2) or None in demo mode."""
        if self.demo:
            return None
        tf = self._tf
        if self._grad_model is None:
            self._grad_model = tf.keras.Model(
                self.model.inputs,
                [self.model.get_layer(LAST_CONV_LAYER).output, self.model.output],
            )
        with tf.GradientTape() as tape:
            conv, pred = self._grad_model(batch, training=False)
            # sigmoid output = P(PCOS); explain "Normal" via 1 - p
            score = pred[:, 0] if is_pcos else 1.0 - pred[:, 0]
        grads = tape.gradient(score, conv)
        weights = tf.reduce_mean(grads, axis=(0, 1, 2))
        cam = tf.reduce_sum(conv[0] * weights, axis=-1)
        cam = tf.nn.relu(cam).numpy()
        if cam.max() > 0:
            cam = cam / cam.max()
        return cam
