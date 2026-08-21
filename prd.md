# 📄 Product Requirements Document (PRD) — ClaimPilot AI

> **Product:** ClaimPilot AI  
> **Architecture Reference:** 4-Layer Automated Insurance Processing Pipeline  
> **Theme:** Friendly Light Theme (Porcelain `#F8FAFC`, White `#FFFFFF` Cards, Indigo `#4F46E5` Accents, Soft Ambient Shadows)

---

## 🎯 1. The 4 Core Problems Solved by ClaimPilot AI

| Core Problem | Industry Impact | ClaimPilot AI Solution |
| :--- | :--- | :--- |
| **1. Manual Time Spent** | Claims officers spend 45+ mins per claim manually reading and cross-checking RC, DL, and Policy documents line-by-line. | **Automated OCR & Cross-Doc Verification:** Reduces verification time from 45 mins to **30 seconds**. |
| **2. Fraud Cash Burn** | Insurers lose ₹10,000+ Cr ($1.2B+) annually in direct payouts to duplicate, altered, or fraudulent claims. | **0-100 Fraud Risk Scoring & Mismatch Engine:** Automatically flags duplicates, vehicle/DL mismatches, and anomalies *before* cash payout. |
| **3. Indirect Cost of Fraud Processing** | Massive administrative overhead (LAE), surveyor dispatch fees, and legal/investigation costs managing suspicious claims. | **Explainable AI Evidence & Automated Prioritization:** Provides instant human-readable evidence trails, cutting investigation overhead by 80%. |
| **4. Delays in Actual Claim Settlement** | 10–14 days settlement turnaround time (TAT) causes customer frustration and 35% customer churn for honest policyholders. | **30-Second Tri-Tier Decision Engine:** Fast-tracks 70% of low-risk claims for instant approval, getting vehicles repaired in hours. |

---

## 🏗️ 2. 4-Layer Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 1. CLAIM SUBMISSION LAYER                                                              │
│ Login / Register ➔ Create Claim ➔ Upload Docs (RC, DL, Claim Form) ➔ Upload Damage Photos │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 2. AI PROCESSING PIPELINE (5 STAGES)                                                  │
│ A. Document Intelligence (OCR & Key Field Extraction)                                  │
│ B. Document Verification (Cross-check RC, DL, Policy, Claim Form)                       │
│ C. Damage Detection (Visual Part Detection & Severity Classification)                  │
│ D. Cost Estimation (Parts Pricing Lookup & Range Calculation: e.g. ₹32,000 - ₹46,000)   │
│ E. Fraud & Risk Analysis (Duplicate Check, Consistency Rules, 0-100 Risk Score)        │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 3. DECISION ENGINE LAYER                                                               │
│ Aggregate Signals ➔ Determine Claim Risk ➔ Route to Low Risk / Medium Risk / High Risk │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 4. REVIEW & OUTPUT LAYER (CLAIMS OFFICER DASHBOARD)                                    │
│ Claim Dashboard ➔ AI Agent Assistant (Explains Risk) ➔ 4 Action Buttons ➔ PDF Report   │
└──────────────────────────────────────────┬─────────────────────────────────────────────┘
```

---

## 3. Tech Stack & Supabase Database Schema

### Tech Stack:
- **Frontend:** Next.js / React / HTML5 + Tailwind CSS (Stitch Light Theme).
- **Backend:** Express.js / Python FastAPI.
- **AI Models:** Gemini API (OCR, Fraud Rules, Vision Damage Detection, & Conversational AI Agent).
- **Database & Storage:** Supabase (Cloud PostgreSQL + Supabase Storage).

### Supabase Table: `claims`
- `id` (UUID / BigInt, PK)
- `claim_number` (Text, Unique)
- `claimant_name` (Text)
- `vehicle_no` (Text)
- `policy_no` (Text)
- `dl_no` (Text)
- `incident_date` (Date)
- `extracted_doc_data` (JSONB)
- `document_verification_status` (Text: 'PASSED' | 'MISMATCH')
- `damage_parts` (JSONB - Array of damaged parts)
- `estimated_cost_min` (Numeric)
- `estimated_cost_max` (Numeric)
- `fraud_score` (Integer, 0-100)
- `risk_level` (Text: 'LOW' | 'MEDIUM' | 'HIGH')
- `fraud_reasons` (JSONB - Array of explanations)
- `status` (Text: 'SUBMITTED' | 'APPROVED' | 'MORE_INFO' | 'REVIEW' | 'REJECTED' | 'SETTLED')
- `image_urls` (JSONB)
- `created_at` (Timestamp)
