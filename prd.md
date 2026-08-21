# 📄 Product Requirements Document (PRD) — ClaimPilot AI

> **Product:** ClaimPilot AI  
> **Architecture Reference:** 4-Layer Automated Insurance Processing Pipeline  
> **Theme:** Friendly Light Theme (Porcelain `#F8FAFC`, White `#FFFFFF` Cards, Indigo `#4F46E5` Accents, Soft Ambient Shadows)

---

## 🎯 1. The 4 Core Problems Solved by ClaimPilot AI

| Core Problem | Industry Impact | ClaimPilot AI Solution |
| :--- | :--- | :--- |
| **1. Manual Time Spent** | Claims officers spend 45+ mins per claim manually reading and cross-checking RC, DL, and Policy documents line-by-line. | **Automated OCR & Cross-Doc Verification (`/verification`):** Reduces verification time from 45 mins to **30 seconds**. |
| **2. Fraud Cash Burn** | Insurers lose ₹10,000+ Cr ($1.2B+) annually in direct payouts to duplicate, altered, or fraudulent claims. | **0-100 Fraud Risk Scoring & Mismatch Engine:** Automatically flags duplicates, vehicle/DL mismatches, and anomalies *before* payout directly inside the claim decision view (`/claims/[id]`). |
| **3. Indirect Cost of Fraud Processing** | Massive administrative overhead (LAE), surveyor dispatch fees, and legal/investigation costs managing suspicious claims. | **Explainable AI Evidence & Conversational Agent:** Provides instant human-readable evidence trails and interactive chat in `/claims/[id]`, cutting investigation overhead by 80%. |
| **4. Delays in Actual Claim Settlement** | 10–14 days settlement turnaround time (TAT) causes customer frustration and 35% customer churn for honest policyholders. | **30-Second Tri-Tier Decision Engine:** Fast-tracks 70% of low-risk claims for instant approval via 4 actionable decision buttons (`Approve`, `Request Info`, `Review`, `Reject`). |

---

## 🏗️ 2. 4-Layer Architecture & Route Mapping

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ LAYER 1: CLAIM SUBMISSION & OFFICER AUTH                                              │
│ Routes: /login, /register, /submit                                                    │
│ Flow: Supabase Auth ➔ Create Claim ➔ Upload Docs (RC, DL, Claim Form) + Photos         │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ LAYER 2: AI PROCESSING PIPELINE                                                        │
│ Routes: /verification (A/B), /estimation (C/D)                                         │
│ A. Doc Intelligence (Docling + Surya OCR Key Field Extraction)                        │
│ B. Document Verification (Cross-check RC, DL, Policy, Claim Form)                      │
│ C. Damage Detection (Visual Part Detection & Severity Classification)                 │
│ D. Cost Estimation (Parts Pricing Lookup & Range: e.g. ₹32,000 - ₹46,000)             │
│ E. Fraud & Risk Analysis (Duplicate Check, Consistency Rules, 0-100 Risk Score)       │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ LAYER 3: DECISION ENGINE LAYER                                                         │
│ Routes: / (Dashboard KPIs), /claims (Queue Table)                                      │
│ Aggregate Signals ➔ Determine Claim Risk ➔ Route to Low Risk / Medium Risk / High Risk│
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ LAYER 4: REVIEW & OUTPUT LAYER (CLAIMS OFFICER CONSOLE)                                │
│ Routes: /claims/[id]                                                                   │
│ Claim Details ➔ Conversational AI Assistant ➔ 4 Actions ➔ IRDAI Decision Audit Stamp  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Tech Stack & Supabase Database Schema

### Tech Stack:
- **Frontend:** Next.js 14 / React / Tailwind CSS (Stitch Light Theme).
- **Backend:** Python FastAPI REST API.
- **AI Models:** Gemini API (OCR, Fraud Rules, Vision Damage Detection, & Conversational AI Agent).
- **Database & Auth:** Supabase (Cloud PostgreSQL + Supabase Auth).

### Supabase Tables:
- **`officers`**: `id`, `badge_id`, `name`, `email`, `password_hash`, `role`, `department`, `jurisdiction`, `designation`.
- **`claims`**: `id`, `claim_number`, `claimant_name`, `vehicle_no`, `policy_no`, `dl_no`, `incident_date`, `extracted_doc_data`, `document_verification_status`, `damage_parts`, `estimated_cost_min`, `estimated_cost_max`, `fraud_score`, `risk_level`, `fraud_reasons`, `status`, `created_at`.
- **`extracted_documents`**: Docling + Surya OCR Extracted JSON payloads.
- **`discrepancies`**: Cross-document verification discrepancies.
- **`repair_estimates`**: Damaged parts, severity, and repair cost ranges.
- **`fraud_scores`**: Fraud indicators, risk scoring (0-100), and explanations.
- **`ai_chat_messages`**: Chat history with the claim conversational AI assistant.
