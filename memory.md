# 🧠 ClaimPilot AI — Active Memory & State Tracker

> **Project Name:** ClaimPilot AI  
> **Core Focus:** Solving the 4 Motor Insurance Crises  
> **Status:** 4-Layer Architecture Strictly Mapped to App Routes  

---

## 🎯 4 Core Problems & ClaimPilot AI Solutions

1. **Manual Time Spent:** 45+ mins per claim line-by-line reading RC/DL ➔ **Solved by 30-Sec OCR & Cross-Doc AI (`/verification`)**.
2. **Fraud Cash Burn:** ₹10,000+ Cr ($1.2B) lost in fraudulent payouts ➔ **Solved by 0-100 Risk Score & Mismatch Engine (Integrated in `/claims/[id]`)**.
3. **Indirect Cost of Fraud Processing:** High investigation & surveyor overhead ➔ **Solved by Conversational AI Evidence Trail (`/claims/[id]`)**.
4. **Delays in Actual Claim Settlement:** 10-14 days turnaround time for honest policyholders ➔ **Solved by 30-Sec Fast-Track Auto-Approval (4 Decision Actions in `/claims/[id]`)**.

---

## 📌 Strict 4-Layer Route Architecture

| Layer | Functional Flow | App Route |
| :--- | :--- | :--- |
| **Layer 1: Claim Submission & Auth** | Officer Supabase Auth ➔ Create Claim ➔ Upload Documents (RC, DL, Claim Form, Policy) & Damage Photos | `/login`<br>`/register`<br>`/submit` |
| **Layer 2: AI Processing Pipeline** | **A/B.** Doc Intelligence (Docling+Surya OCR) & Cross-Document Field Verification<br>**C/D.** Vision Damage Detection & Repair Cost Range Estimation (₹32K - ₹46K) | `/verification`<br>`/estimation` |
| **Layer 3: Decision Engine** | Aggregate Signals ➔ Determine Risk (Low/Medium/High) ➔ 0-100 Fraud Risk Scoring | `/claims`<br>`/` (Dashboard) |
| **Layer 4: Review & Output** | Claims Triage Review ➔ Conversational AI Assistant ➔ 4 Action Buttons (`Approve`, `More Info`, `Review`, `Reject`) ➔ IRDAI Audit Stamp | `/`<br>`/claims/[id]` |

---

## 🛠️ Stack & Infrastructure
- **UI:** Stitch Light Theme (Porcelain `#F8FAFC`, White `#FFFFFF` Cards, Indigo `#4F46E5` Accents, No Dark Themes)
- **Backend:** Python FastAPI REST API (`backend/app`)
- **Database:** Supabase Cloud PostgreSQL (`claims` + `officers` tables)
- **AI Models:** Gemini API (OCR, Fraud Rules, Vision Damage Detection, AI Chat Agent)
