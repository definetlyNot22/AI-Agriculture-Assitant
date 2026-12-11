"""
Train and evaluate the MobileNetV2 Plant Disease Classification model
using TensorFlow/Keras transfer learning on train/val/test image splits.
"""

import json
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
import tensorflow as tf
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)

from app.ml.generate_synthetic_datasets import generate_plant_disease_dataset

PROJECT_ROOT = Path(__file__).resolve().parents[3]
PLANT_DISEASE_DIR = PROJECT_ROOT / "datasets" / "plant_disease"
MODEL_DIR = PROJECT_ROOT / "trained_models"

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS_HEAD = 6


def _has_populated_splits(base_dir: Path) -> bool:
    for split in ("train", "val", "test"):
        split_dir = base_dir / split
        if not split_dir.exists():
            return False
        subdirs = [d for d in split_dir.iterdir() if d.is_dir()]
        if not subdirs:
            return False
    return True


def train_disease_model(epochs: int = EPOCHS_HEAD) -> dict:
    if not _has_populated_splits(PLANT_DISEASE_DIR):
        generate_plant_disease_dataset()
        dataset_source = "synthetic_development_dataset"
    else:
        # Check if directory only contains synthetic filenames
        sample_files = list((PLANT_DISEASE_DIR / "train").rglob("*.jpg"))
        if sample_files and all("_train_" in f.name for f in sample_files[:5]):
            dataset_source = "synthetic_development_dataset"
        else:
            dataset_source = "custom_or_plantvillage_dataset"

    train_ds = tf.keras.utils.image_dataset_from_directory(
        PLANT_DISEASE_DIR / "train",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="int",
        shuffle=True,
        seed=42,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        PLANT_DISEASE_DIR / "val",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="int",
        shuffle=False,
    )
    test_ds = tf.keras.utils.image_dataset_from_directory(
        PLANT_DISEASE_DIR / "test",
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="int",
        shuffle=False,
    )

    class_names = list(train_ds.class_names)
    num_classes = len(class_names)

    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)
    test_ds = test_ds.prefetch(buffer_size=AUTOTUNE)

    data_augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal_and_vertical"),
            tf.keras.layers.RandomRotation(0.15),
            tf.keras.layers.RandomZoom(0.1),
        ],
        name="leaf_augmentation",
    )

    # Load MobileNetV2 base (prefer ImageNet weights; fallback if offline)
    weights_used = "imagenet"
    try:
        base_model = tf.keras.applications.MobileNetV2(
            input_shape=(224, 224, 3),
            include_top=False,
            weights="imagenet",
        )
    except Exception:
        weights_used = "random_init_offline_fallback"
        base_model = tf.keras.applications.MobileNetV2(
            input_shape=(224, 224, 3),
            include_top=False,
            weights=None,
        )

    if weights_used == "imagenet":
        base_model.trainable = False
    else:
        # Never freeze random weights if offline fallback occurs
        base_model.trainable = True

    inputs = tf.keras.Input(shape=(224, 224, 3), name="leaf_image")
    x = data_augmentation(inputs)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    x = tf.keras.layers.Dense(128, activation="relu")(x)
    x = tf.keras.layers.Dropout(0.2)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs, name="SmartAgri_MobileNetV2")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    early_stop = tf.keras.callbacks.EarlyStopping(
        monitor="val_loss", patience=3, restore_best_weights=True
    )

    history = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=epochs,
        callbacks=[early_stop],
        verbose=1,
    )

    if weights_used == "imagenet":
        # Fine-tune top 20 layers with a low learning rate
        base_model.trainable = True
        for layer in base_model.layers[:-20]:
            layer.trainable = False
        model.compile(
            optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
            loss="sparse_categorical_crossentropy",
            metrics=["accuracy"],
        )
        ft_history = model.fit(
            train_ds,
            validation_data=val_ds,
            epochs=4,
            callbacks=[early_stop],
            verbose=1,
        )
        history.history["loss"].extend(ft_history.history["loss"])
        history.history["accuracy"].extend(ft_history.history["accuracy"])
        history.history["val_accuracy"].extend(ft_history.history["val_accuracy"])

    # Evaluate on held-out test set
    y_true = []
    y_pred_probs = []
    for batch_imgs, batch_labels in test_ds:
        preds = model.predict(batch_imgs, verbose=0)
        y_true.extend(batch_labels.numpy().tolist())
        y_pred_probs.extend(preds.tolist())

    y_true_arr = np.array(y_true)
    y_pred_arr = np.argmax(np.array(y_pred_probs), axis=1)

    test_accuracy = float(accuracy_score(y_true_arr, y_pred_arr))
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_true_arr, y_pred_arr, average="weighted", zero_division=0
    )
    cm = confusion_matrix(
        y_true_arr, y_pred_arr, labels=list(range(num_classes))
    ).tolist()
    report = classification_report(
        y_true_arr,
        y_pred_arr,
        target_names=class_names,
        output_dict=True,
        zero_division=0,
    )

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    model_path = MODEL_DIR / "plant_disease_mobilenetv2.keras"
    classes_path = MODEL_DIR / "disease_class_indices.json"
    metrics_path = MODEL_DIR / "disease_model_metrics.json"

    model.save(model_path)
    classes_path.write_text(
        json.dumps(
            {
                "class_names": class_names,
                "model_version": "mobilenetv2-v1.0",
                "weights_used": weights_used,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    metrics = {
        "model_version": "mobilenetv2-v1.0",
        "architecture": "MobileNetV2 Transfer Learning",
        "weights_used": weights_used,
        "dataset_source": dataset_source,
        "classes": class_names,
        "epochs_completed": len(history.history["loss"]),
        "final_train_accuracy": round(float(history.history["accuracy"][-1]), 4),
        "final_val_accuracy": round(float(history.history["val_accuracy"][-1]), 4),
        "test_samples": int(len(y_true_arr)),
        "test_accuracy": round(test_accuracy, 4),
        "weighted_precision": round(float(precision), 4),
        "weighted_recall": round(float(recall), 4),
        "weighted_f1_score": round(float(f1), 4),
        "confusion_matrix": {"labels": class_names, "matrix": cm},
        "classification_report": report,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    results = train_disease_model()
    print(f"Dataset source: {results['dataset_source']}")
    print(f"Test Accuracy:  {results['test_accuracy']:.4f}")
    print(f"Weighted F1:    {results['weighted_f1_score']:.4f}")
    print(f"Saved model & metrics to {MODEL_DIR}")
