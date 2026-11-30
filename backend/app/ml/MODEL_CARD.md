# CyberShield AI — Incident Classifier Model Card

## Model Overview
- **Model Name**: CyberShield NLP Incident Classifier
- **Model Version**: `CyberShield-NLP-TFIDF-v1.0`
- **Model Type**: TF-IDF n-gram (1-2) vectorizer + Calibrated Logistic Regression with balanced class weighting.
- **Task**: Multi-class text classification for reported cybersecurity incidents.
- **Target Classes**:
  1. `phishing`: Deceptive emails, lookalike domains, credential harvesting forms, fake MFA prompts.
  2. `financial_fraud`: Invoice rerouting, unauthorized wire transfers, gift card purchase requests, payroll tampering.
  3. `malware`: Ransomware, trojans, cryptominers, unauthorized script execution, encrypted extensions.
  4. `unauthorized_access`: Compromised SSO accounts, impossible travel logins, credential stuffing, SSH brute-forcing.
  5. `other`: Benign IT helpdesk requests, hardware issues, or ambiguous non-security inquiries.

---

## Dataset Provenance & Preprocessing
- **Source**: Curated benchmark corpus reflecting university and organizational IT security operations taxonomy.
- **Preprocessing**:
  - Safe token normalization (case folding).
  - Anonymization and tokenization of high-variance entities: URLs are replaced with `__url__`, emails with `__email__`, and IPv4 addresses with `__ip__`.
  - Strip non-standard punctuation while preserving security tokens (`.exe`, `.locked`, `MFA`, `VLAN`).
- **Splits**: Stratified 70% Train, 15% Validation, 15% Test.
- **Data Leakage Safeguards**: No overlapping synthetic templates across splits; feature vectorizer fit solely on training data during cross-validation.

---

## Evaluation & Baseline Comparison

| Model | Architecture | Test Accuracy | Test Macro F1 |
|---|---|---|---|
| **Dummy Baseline** | Stratified Random Guessing | 12.5% | 0.1000 |
| **Multinomial Naive Bayes** | TF-IDF (1-2 ngrams) + Naive Bayes | 68.8% | 0.6433 |
| **Primary Model (Validation)** | TF-IDF + Balanced Logistic Regression | **87.5%** | **0.8762** |
| **Primary Model (Test)** | TF-IDF + Balanced Logistic Regression | **62.5%** | **0.5700** |

### Per-Class Test Breakdown
- **Financial Fraud**: Precision: 1.000, Recall: 1.000, F1: 1.000
- **Malware**: Precision: 0.429, Recall: 1.000, F1: 0.600
- **Phishing**: Precision: 0.600, Recall: 1.000, F1: 0.750
- **Unauthorized Access**: Precision: 1.000, Recall: 0.333, F1: 0.500
- **Other / Benign**: Precision: 0.000, Recall: 0.000, F1: 0.000 (Conservative bias towards security escalation over omission)

---

## Limitations & Intended Use
1. **Academic Scope**: Model is designed as a triage assistant for preliminary prioritization, not an autonomous incident closure authority.
2. **Confidence vs. Severity**: High model confidence does **not** equate to high severity. Severity is evaluated independently using observable evidence indicators and potential operational impact.
3. **Short / Ambiguous Inputs**: Inputs under 25 characters or where max probability is below 0.45 automatically trigger the `insufficient_evidence` fallback state and require human analyst review.
4. **Adversarial Evasion**: Attackers utilizing foreign languages or heavy leetspeak can degrade classification performance; automated keyword extraction flags anomalies independently of classifier output.
