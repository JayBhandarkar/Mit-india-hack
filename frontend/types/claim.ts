export interface OcrField {
  field_name: string;
  value: string;
  confidence: number;
  status: 'MATCH' | 'MISMATCH' | 'WARNING';
}

export interface DocumentExtraction {
  document_type: 'RC_BOOK' | 'DRIVING_LICENCE' | 'CLAIM_FORM' | 'POLICY';
  file_name: string;
  status: 'VERIFIED' | 'FLAGGED' | 'UNREADABLE';
  extracted_fields: OcrField[];
}

export interface DiscrepancyItem {
  id: string;
  field_compared: string;
  doc1_type: string;
  doc1_value: string;
  doc2_type: string;
  doc2_value: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  explanation: string;
}

export interface DamagedPart {
  part_name: string;
  severity: 'MINOR' | 'MODERATE' | 'SEVERE';
  cost_min: number;
  cost_max: number;
  confidence: number;
}

export interface RepairCostEstimate {
  total_min: number;
  total_max: number;
  currency: string;
  formatted_range: string;
  damaged_parts: DamagedPart[];
}

export interface FraudIndicator {
  code: string;
  weight: number;
  title: string;
  description: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface FraudRiskScore {
  score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  indicators: FraudIndicator[];
  summary_explanation: string;
}

export interface ClaimItem {
  id: string;
  claim_number: string;
  claimant_name: string;
  vehicle_no: string;
  policy_no: string;
  dl_no: string;
  incident_date: string;
  incident_location: string;
  vehicle_model: string;
  status: 'SUBMITTED' | 'APPROVED' | 'MORE_INFO' | 'REVIEW' | 'REJECTED' | 'SETTLED';
  documents: DocumentExtraction[];
  discrepancies: DiscrepancyItem[];
  repair_estimate: RepairCostEstimate;
  fraud_risk: FraudRiskScore;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender: 'USER' | 'AI';
  text: string;
  timestamp: string;
}
