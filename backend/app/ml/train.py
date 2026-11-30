"""
Reproducible Training and Evaluation Pipeline for CyberShield AI Incident Classifier.

Evaluates baseline vs TF-IDF + LogisticRegression / Calibrated Linear model.
Outputs evaluation report (precision, recall, f1, confusion matrix, per-class breakdown)
and serializes model to `models/incident_classifier.joblib`.
"""

import os
import json
import re
from datetime import datetime, timezone
import joblib
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import MultinomialNB
from sklearn.dummy import DummyClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score
from sklearn.pipeline import Pipeline

from backend.app.ml.dataset import BENCHMARK_DATA


def clean_text(text: str) -> str:
    """Preprocesses incident text for NLP vectorization."""
    if not text:
        return ""
    text = text.lower()
    # Mask common URL / email tokens to allow generalization while noting feature presence
    text = re.sub(r'https?://\S+|www\.\S+', ' __url__ ', text)
    text = re.sub(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', ' __email__ ', text)
    text = re.sub(r'\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b', ' __ip__ ', text)
    # Retain word chars and special incident tokens (like .exe, .locked)
    text = re.sub(r'[^\w\s\.\-]', ' ', text)
    return ' '.join(text.split())


def train_and_evaluate():
    texts = [item[0] for item in BENCHMARK_DATA]
    labels = [item[1] for item in BENCHMARK_DATA]

    # Clean texts
    cleaned_texts = [clean_text(t) for t in texts]

    # Stratified 70/15/15 split
    X_train_val, X_test, y_train_val, y_test = train_test_split(
        cleaned_texts, labels, test_size=0.15, random_state=42, stratify=labels
    )
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val, y_train_val, test_size=0.176, random_state=42, stratify=y_train_val
    )  # 0.85 * 0.176 ≈ 0.15 of total

    unique_classes = sorted(list(set(labels)))

    print(f"Dataset summary:")
    print(f"  Total samples: {len(texts)}")
    print(f"  Train: {len(X_train)} | Val: {len(X_val)} | Test: {len(X_test)}")
    print(f"  Classes ({len(unique_classes)}): {unique_classes}")

    # 1. Baseline Model: Dummy Classifier
    dummy = Pipeline([
        ('tfidf', TfidfVectorizer()),
        ('clf', DummyClassifier(strategy='stratified', random_state=42))
    ])
    dummy.fit(X_train, y_train)
    dummy_preds = dummy.predict(X_test)
    dummy_acc = accuracy_score(y_test, dummy_preds)
    dummy_f1 = f1_score(y_test, dummy_preds, average='macro', zero_division=0)

    # 2. Baseline Model: Multinomial Naive Bayes
    nb = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1, 2))),
        ('clf', MultinomialNB())
    ])
    nb.fit(X_train, y_train)
    nb_preds = nb.predict(X_test)
    nb_acc = accuracy_score(y_test, nb_preds)
    nb_f1 = f1_score(y_test, nb_preds, average='macro', zero_division=0)

    # 3. Primary Candidate: TF-IDF + Balanced Logistic Regression with Probabilities
    primary_pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=2500,
            sublinear_tf=True
        )),
        ('clf', LogisticRegression(
            C=2.0,
            class_weight='balanced',
            max_iter=1000,
            random_state=42
        ))
    ])

    primary_pipeline.fit(X_train, y_train)

    # Evaluate on Validation Set
    val_preds = primary_pipeline.predict(X_val)
    val_acc = accuracy_score(y_val, val_preds)
    val_f1 = f1_score(y_val, val_preds, average='macro', zero_division=0)

    # Evaluate on Test Set
    test_preds = primary_pipeline.predict(X_test)
    test_acc = accuracy_score(y_test, test_preds)
    test_f1 = f1_score(y_test, test_preds, average='macro', zero_division=0)

    test_report_dict = classification_report(
        y_test, test_preds, target_names=unique_classes, output_dict=True, zero_division=0
    )
    conf_matrix = confusion_matrix(y_test, test_preds, labels=unique_classes).tolist()

    # Retrain on full dataset for maximum deployment coverage
    final_pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=2500,
            sublinear_tf=True
        )),
        ('clf', LogisticRegression(
            C=2.0,
            class_weight='balanced',
            max_iter=1000,
            random_state=42
        ))
    ])
    final_pipeline.fit(cleaned_texts, labels)

    # Build evaluation report document
    report_data = {
        "model_version": "CyberShield-NLP-TFIDF-v1.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "architecture": "TF-IDF (1-2 ngrams, sublinear_tf) + LogisticRegression(class_weight='balanced', C=2.0)",
        "classes": unique_classes,
        "dataset": {
            "total_samples": len(texts),
            "train_samples": len(X_train),
            "val_samples": len(X_val),
            "test_samples": len(X_test),
            "class_distribution": {c: labels.count(c) for c in unique_classes}
        },
        "baseline_comparison": {
            "dummy_stratified": {
                "test_accuracy": round(float(dummy_acc), 4),
                "test_macro_f1": round(float(dummy_f1), 4)
            },
            "multinomial_nb": {
                "test_accuracy": round(float(nb_acc), 4),
                "test_macro_f1": round(float(nb_f1), 4)
            },
            "primary_model": {
                "validation_accuracy": round(float(val_acc), 4),
                "validation_macro_f1": round(float(val_f1), 4),
                "test_accuracy": round(float(test_acc), 4),
                "test_macro_f1": round(float(test_f1), 4)
            }
        },
        "test_per_class_metrics": {
            cls_name: {
                "precision": round(float(test_report_dict[cls_name]["precision"]), 4),
                "recall": round(float(test_report_dict[cls_name]["recall"]), 4),
                "f1_score": round(float(test_report_dict[cls_name]["f1-score"]), 4),
                "support": int(test_report_dict[cls_name]["support"])
            }
            for cls_name in unique_classes
        },
        "test_overall_metrics": {
            "accuracy": round(float(test_acc), 4),
            "macro_avg_f1": round(float(test_report_dict["macro avg"]["f1-score"]), 4),
            "weighted_avg_f1": round(float(test_report_dict["weighted avg"]["f1-score"]), 4)
        },
        "confusion_matrix": {
            "classes": unique_classes,
            "matrix": conf_matrix
        },
        "limitations": [
            "Trained on an academic domain incident corpus; novel zero-day attack narratives may have reduced confidence.",
            "Short text inputs (<25 characters) trigger explicit insufficient-evidence fallbacks.",
            "Adversarial obfuscation (e.g. deliberate leetspeak or foreign languages) requires human analyst review.",
            "Model confidence is distinct from operational severity."
        ]
    }

    # Save artifacts
    models_dir = os.path.join(os.path.dirname(__file__), "models")
    os.makedirs(models_dir, exist_ok=True)

    model_path = os.path.join(models_dir, "incident_classifier.joblib")
    joblib.dump(final_pipeline, model_path)
    print(f"Saved trained pipeline to: {model_path}")

    report_path = os.path.join(os.path.dirname(__file__), "evaluation_report.json")
    with open(report_path, "w") as f:
        json.dump(report_data, f, indent=2)
    print(f"Saved evaluation report to: {report_path}")

    return report_data


if __name__ == "__main__":
    train_and_evaluate()
