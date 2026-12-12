"""Train the PCOS ultrasound classifier (MobileNetV2 transfer learning).

Supports:
  1. A single dataset directory containing class folders:
       PCOS/infected/*.jpg     (PCOS, label 1)
       PCOS/noninfected/*.jpg  (Normal, label 0)
     Automatically creates an 80% train / 10% val / 10% test split.
  2. A pre-split directory layout:
       data/train/normal/   data/train/pcos/
       data/val/normal/     data/val/pcos/
       data/test/normal/    data/test/pcos/

Run:
  python train.py --data ../PCOS --epochs 6 --fine_tune_epochs 3
Output:
  model/pcos_model.keras  +  model/metrics.json
"""
import argparse
import hashlib
import json
import os
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, Model
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split

IMG = (224, 224)
CLASSES = ["normal", "pcos"]  # label 0 = normal, 1 = pcos (sigmoid output = P(pcos))


def resolve_classes(path):
    """Detect whether folders are named normal/pcos or noninfected/infected."""
    if os.path.isdir(os.path.join(path, "noninfected")) and os.path.isdir(os.path.join(path, "infected")):
        return ["noninfected", "infected"]  # 0 = normal, 1 = pcos
    elif os.path.isdir(os.path.join(path, "normal")) and os.path.isdir(os.path.join(path, "pcos")):
        return ["normal", "pcos"]
    else:
        subdirs = [d for d in os.listdir(path) if os.path.isdir(os.path.join(path, d))]
        raise ValueError(
            f"Expected folders 'noninfected' and 'infected' or 'normal' and 'pcos' in {path}, found: {subdirs}"
        )


def load_from_split(data_dir, batch):
    """Loads pre-split train/val/test folders."""
    raw_classes = resolve_classes(f"{data_dir}/train")
    train = tf.keras.utils.image_dataset_from_directory(
        f"{data_dir}/train", labels="inferred", label_mode="binary", class_names=raw_classes,
        image_size=IMG, batch_size=batch, shuffle=True, seed=42, color_mode="rgb")
    val = tf.keras.utils.image_dataset_from_directory(
        f"{data_dir}/val", labels="inferred", label_mode="binary", class_names=raw_classes,
        image_size=IMG, batch_size=batch, shuffle=False, seed=42, color_mode="rgb")
    test = tf.keras.utils.image_dataset_from_directory(
        f"{data_dir}/test", labels="inferred", label_mode="binary", class_names=raw_classes,
        image_size=IMG, batch_size=batch, shuffle=False, seed=42, color_mode="rgb")
    counts = [len(os.listdir(os.path.join(f"{data_dir}/train", c))) for c in raw_classes]
    return train, val, test, counts


def load_from_single_dir(data_dir, batch):
    """Splits single directory: 80% train, 10% validation, 10% test."""
    raw_classes = resolve_classes(data_dir)
    print(f"Detected class folders: {raw_classes} (0=Normal, 1=PCOS)")

    # NOTE: the old version used image_dataset_from_directory(validation_split=...)
    # with shuffle=True for train but shuffle=False for val. Keras only shuffles the
    # file list before splitting when shuffle=True, so val/test became "last 20% of
    # the sorted list" = only PCOS images, overlapping with train. We now split the
    # file list ourselves, once, stratified by class.
    paths, labels, seen = [], [], {}
    for label, cls in enumerate(raw_classes):
        folder = os.path.join(data_dir, cls)
        for name in sorted(os.listdir(folder)):
            if name.rsplit(".", 1)[-1].lower() not in ("jpg", "jpeg", "png"):
                continue
            p = os.path.join(folder, name)
            with open(p, "rb") as f:
                h = hashlib.md5(f.read()).hexdigest()
            seen.setdefault(h, []).append((p, label))

    conflicts = dupes = 0
    for items in seen.values():
        if len({l for _, l in items}) > 1:
            conflicts += 1  # same image under both labels: unusable
            continue
        dupes += len(items) - 1
        paths.append(items[0][0])
        labels.append(items[0][1])
    print(f"Removed {dupes} exact duplicates and {conflicts} images labelled as both classes.")

    p_train, p_rest, y_train, y_rest = train_test_split(
        paths, labels, test_size=0.2, stratify=labels, random_state=42)
    p_val, p_test, y_val, y_test = train_test_split(
        p_rest, y_rest, test_size=0.5, stratify=y_rest, random_state=42)

    def make_ds(p, y, shuffle):
        ds = tf.data.Dataset.from_tensor_slices((p, np.array(y, dtype="float32").reshape(-1, 1)))
        if shuffle:
            ds = ds.shuffle(len(p), seed=42, reshuffle_each_iteration=True)

        def load(path, label):
            img = tf.io.decode_image(tf.io.read_file(path), channels=3, expand_animations=False)
            img = tf.image.resize(img, IMG)
            return img, label
        return ds.map(load, num_parallel_calls=tf.data.AUTOTUNE).batch(batch)

    print(f"Split sizes: train={len(p_train)} val={len(p_val)} test={len(p_test)}")
    counts = [y_train.count(0), y_train.count(1)]
    return make_ds(p_train, y_train, True), make_ds(p_val, y_val, False), make_ds(p_test, y_test, False), counts


def main():
    default_data_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "PCOS")
    if not os.path.exists(default_data_dir):
        default_data_dir = "data"

    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=default_data_dir, help="Path to dataset directory (e.g. PCOS or data)")
    ap.add_argument("--epochs", type=int, default=6, help="Epochs for initial head training")
    ap.add_argument("--fine_tune_epochs", type=int, default=3, help="Epochs for top backbone fine-tuning")
    ap.add_argument("--batch", type=int, default=32, help="Batch size")
    ap.add_argument("--out", default=os.path.join("model", "pcos_model.keras"), help="Output path for trained model")
    a = ap.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)

    print(f"Loading dataset from: {a.data}")
    if os.path.isdir(os.path.join(a.data, "train")):
        train, val, test, n = load_from_split(a.data, a.batch)
    else:
        train, val, test, n = load_from_single_dir(a.data, a.batch)

    total = sum(n)
    class_weight = {0: total / (2 * max(1, n[0])), 1: total / (2 * max(1, n[1]))}
    print("Class counts (Normal, PCOS):", dict(zip(CLASSES, n)), "class_weight:", class_weight)

    augment = tf.keras.Sequential([
        layers.RandomFlip("horizontal"),
        layers.RandomRotation(0.05),
        layers.RandomZoom(0.1),
        layers.RandomContrast(0.15),
    ])
    prep = lambda x, y: (preprocess_input(x), y)  # Scales to [-1, 1], matches model.py
    train_ds = train.map(lambda x, y: (augment(x, training=True), y)).map(prep).prefetch(tf.data.AUTOTUNE)
    val_ds = val.map(prep).prefetch(tf.data.AUTOTUNE)
    test_ds = test.map(prep).prefetch(tf.data.AUTOTUNE)

    print("Building MobileNetV2 flat architecture for Grad-CAM compatibility...")
    # Flat graph (base.input -> ... -> head) so Grad-CAM can reach `out_relu` directly
    base = MobileNetV2(include_top=False, weights="imagenet", input_shape=IMG + (3,))
    base.trainable = False
    x = layers.GlobalAveragePooling2D()(base.output)
    x = layers.Dropout(0.3)(x)
    out = layers.Dense(1, activation="sigmoid")(x)
    model = Model(base.input, out)

    metrics = ["accuracy", tf.keras.metrics.AUC(name="auc")]
    cb = [tf.keras.callbacks.EarlyStopping(monitor="val_auc", mode="max", patience=3, restore_best_weights=True)]

    print(f"\nPhase 1: Training classification head for {a.epochs} epochs...")
    model.compile(tf.keras.optimizers.Adam(1e-3), "binary_crossentropy", metrics=metrics)
    model.fit(train_ds, validation_data=val_ds, epochs=a.epochs, class_weight=class_weight, callbacks=cb)

    if a.fine_tune_epochs > 0:
        print(f"\nPhase 2: Fine-tuning top backbone layers for {a.fine_tune_epochs} epochs...")
        base.trainable = True
        for l in base.layers[:-30]:
            l.trainable = False
        for l in base.layers:
            if isinstance(l, layers.BatchNormalization) or l.__class__.__name__ == "BatchNormalization":
                l.trainable = False
        model.compile(tf.keras.optimizers.Adam(1e-5), "binary_crossentropy", metrics=metrics)
        model.fit(train_ds, validation_data=val_ds, epochs=a.fine_tune_epochs, class_weight=class_weight, callbacks=cb)

    print("\nEvaluating on untouched test set...")
    y_true = np.concatenate([y.numpy().ravel() for _, y in test_ds])
    y_prob = model.predict(test_ds, verbose=0).ravel()
    y_pred = (y_prob >= 0.5).astype(int)
    report = classification_report(y_true, y_pred, target_names=CLASSES, output_dict=True)
    result = {
        "test_auc": float(roc_auc_score(y_true, y_prob)),
        "confusion_matrix": confusion_matrix(y_true, y_pred).tolist(),
        "report": report,
        "n_test": int(len(y_true)),
    }
    print(classification_report(y_true, y_pred, target_names=CLASSES))
    print("Test AUC:", round(result["test_auc"], 4))
    print("Confusion Matrix [[TN, FP], [FN, TP]]:", result["confusion_matrix"])

    model.save(a.out)
    metrics_path = os.path.join(os.path.dirname(os.path.abspath(a.out)), "metrics.json")
    with open(metrics_path, "w") as f:
        json.dump(result, f, indent=2)
    print(f"\n✅ Successfully saved model to {a.out}")
    print(f"✅ Successfully saved metrics to {metrics_path}")


if __name__ == "__main__":
    main()
