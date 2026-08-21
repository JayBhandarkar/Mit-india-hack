-- =============================================================================
-- ClaimPilot AI — Production Supabase PostgreSQL Schema
-- Database tables for motor insurance claim triage, Docling + Surya OCR JSON,
-- cross-document verification, vision damage cost estimates, & fraud scoring.
-- =============================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CLAIMS MASTER TABLE
CREATE TABLE IF NOT EXISTS claims (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_number VARCHAR(50) UNIQUE NOT NULL,
  claimant_name VARCHAR(255) NOT NULL,
  vehicle_no VARCHAR(50) NOT NULL,
  policy_no VARCHAR(50) NOT NULL,
  dl_no VARCHAR(50) NOT NULL,
  incident_date DATE NOT NULL,
  incident_location TEXT,
  vehicle_model VARCHAR(255),
  status VARCHAR(30) DEFAULT 'REVIEW' CHECK (status IN ('SUBMITTED', 'APPROVED', 'MORE_INFO', 'REVIEW', 'REJECTED', 'SETTLED')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for fast lookup by claim number and vehicle registration
CREATE INDEX IF NOT EXISTS idx_claims_number ON claims(claim_number);
CREATE INDEX IF NOT EXISTS idx_claims_vehicle ON claims(vehicle_no);

-- 2. EXTRACTED DOCUMENTS TABLE (Docling + Surya OCR JSON Payload)
CREATE TABLE IF NOT EXISTS extracted_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('RC_BOOK', 'DRIVING_LICENCE', 'CLAIM_FORM', 'POLICY')),
  file_name VARCHAR(255) NOT NULL,
  status VARCHAR(30) DEFAULT 'VERIFIED' CHECK (status IN ('VERIFIED', 'FLAGGED', 'UNREADABLE')),
  confidence_score NUMERIC(5, 4) DEFAULT 0.98,
  extracted_json JSONB NOT NULL, -- Full Docling + Surya OCR Extracted JSON Tree
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for querying inside JSONB data (Postgres GIN Index)
CREATE INDEX IF NOT EXISTS idx_extracted_json_gin ON extracted_documents USING GIN (extracted_json);

-- 3. CROSS-DOCUMENT DISCREPANCIES TABLE
CREATE TABLE IF NOT EXISTS discrepancies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  field_compared VARCHAR(100) NOT NULL,
  doc1_type VARCHAR(100) NOT NULL,
  doc1_value TEXT NOT NULL,
  doc2_type VARCHAR(100) NOT NULL,
  doc2_value TEXT NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL', 'WARNING', 'INFO')),
  explanation TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. VISION DAMAGE & REPAIR COST ESTIMATES TABLE
CREATE TABLE IF NOT EXISTS repair_estimates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  total_min NUMERIC(12, 2) NOT NULL,
  total_max NUMERIC(12, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  formatted_range VARCHAR(50) NOT NULL,
  damaged_parts JSONB NOT NULL, -- Array of damaged parts & severity
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. FRAUD RISK SCORING & INDICATORS TABLE
CREATE TABLE IF NOT EXISTS fraud_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
  indicators JSONB NOT NULL, -- Array of weighted fraud indicators
  summary_explanation TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. AI CONVERSATIONAL AGENT CHAT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id UUID REFERENCES claims(id) ON DELETE CASCADE,
  sender VARCHAR(10) NOT NULL CHECK (sender IN ('USER', 'AI')),
  message TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. INVESTIGATION OFFICERS & SURVEYORS TABLE (Supabase User Persistence)
CREATE TABLE IF NOT EXISTS officers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  badge_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(50) DEFAULT 'INVESTIGATION_OFFICER' CHECK (role IN ('INVESTIGATION_OFFICER', 'FIELD_SURVEYOR', 'CLAIMS_ADJUDICATOR', 'ADMIN')),
  department VARCHAR(255) NOT NULL,
  jurisdiction VARCHAR(255) NOT NULL,
  designation VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  assigned_cases_count INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- =============================================================================
-- SAMPLE SEED DATA INSERTION (CLM-2026-9948 Demo Claim)
-- =============================================================================

INSERT INTO claims (id, claim_number, claimant_name, vehicle_no, policy_no, dl_no, incident_date, incident_location, vehicle_model, status)
VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'CLM-2026-9948',
  'Rajesh Kumar',
  'KA-05-MB-5678',
  'POL-99482104',
  'DL-KA05-2019004821',
  '2026-08-18',
  'Outer Ring Road, Marathahalli, Bengaluru',
  'Hyundai Creta 1.5 SX (2022)',
  'REVIEW'
) ON CONFLICT (claim_number) DO NOTHING;

-- Seed Docling + Surya OCR Extracted JSON Payload
INSERT INTO extracted_documents (claim_id, document_type, file_name, status, confidence_score, extracted_json)
VALUES 
(
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'RC_BOOK',
  'Registration_Certificate_RC.jpg',
  'VERIFIED',
  0.9900,
  '{"registration_number": "KA-05-MB-5678", "registered_owner": "Rajesh Kumar", "vehicle_class": "Motor Car (LMV)", "maker_model": "Hyundai Creta 1.5 SX", "fuel_type": "PETROL", "chassis_number": "MA3E341B20994821", "engine_number": "ENG-99482104-X", "registration_date": "2021-04-12"}'::jsonb
),
(
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'DRIVING_LICENCE',
  'Driving_Licence_Front.jpg',
  'FLAGGED',
  0.9600,
  '{"licence_number": "DL-KA05-2019004821", "holder_name": "Rajesh Kumar M.", "date_of_birth": "1988-06-14", "issue_date": "2019-02-10", "validity_transport": "2038-02-09", "authorised_class": ["MCWG", "LMV"]}'::jsonb
);

-- Seed Fraud Risk Score
INSERT INTO fraud_scores (claim_id, score, risk_level, indicators, summary_explanation)
VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  72,
  'HIGH',
  '[{"code": "DUP_RC_MATCH", "weight": 35, "title": "Duplicate Registration Flag", "description": "Vehicle KA-05-MB-5678 matched past settled claim CLM-2026-8812.", "severity": "HIGH"}, {"code": "VEHICLE_NUM_MISMATCH", "weight": 25, "title": "Vehicle Reg Mismatch", "description": "RC Book vehicle number differs by 1 digit from DL record.", "severity": "HIGH"}]'::jsonb,
  'Claim flagged with High Fraud Risk (72/100). Duplicate vehicle registration number detected in historic claims DB and vehicle/DL number mismatch identified across submitted documents.'
);

-- Enable Row Level Security (RLS) policies for Supabase
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE extracted_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE repair_estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_chat_messages ENABLE ROW LEVEL SECURITY;

-- Allow anonymous access for hackathon prototype
CREATE POLICY "Allow public read access on claims" ON claims FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on claims" ON claims FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access on extracted_documents" ON extracted_documents FOR SELECT USING (true);
CREATE POLICY "Allow public insert access on extracted_documents" ON extracted_documents FOR INSERT WITH CHECK (true);
