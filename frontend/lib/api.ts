import { ClaimItem } from '@/types/claim';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export async function fetchAllClaims(): Promise<ClaimItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch claims');
    return await res.json();
  } catch (error) {
    console.warn('Backend API offline, returning fallback data');
    return getFallbackClaims();
  }
}

export async function fetchClaimById(claimId: string): Promise<ClaimItem> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch claim detail');
    return await res.json();
  } catch (error) {
    return getFallbackClaims().find(c => c.id === claimId) || getFallbackClaims()[0];
  }
}

export async function postClaimDecision(claimId: string, action: string): Promise<ClaimItem> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    });
    return await res.json();
  } catch (error) {
    const fallback = getFallbackClaims()[0];
    fallback.status = action === 'APPROVE' ? 'APPROVED' : action === 'REJECT' ? 'REJECTED' : 'REVIEW';
    return fallback;
  }
}

export async function postAiChat(claimId: string, message: string): Promise<string> {
  try {
    const res = await fetch(`${API_BASE_URL}/agent/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ claim_id: claimId, message })
    });
    const data = await res.json();
    return data.reply;
  } catch (error) {
    return `Analysis for ${claimId}: The claim is flagged with High Fraud Risk (72/100) due to a vehicle registration number mismatch between the RC Book (KA-05-MB-5678) and DL record, plus a duplicate RC match in historic DB. Manual officer review is recommended.`;
  }
}

function getFallbackClaims(): ClaimItem[] {
  return [
    {
      id: "CLM-2026-9948",
      claim_number: "CLM-2026-9948",
      claimant_name: "Rajesh Kumar",
      vehicle_no: "KA-05-MB-5678",
      policy_no: "POL-99482104",
      dl_no: "DL-KA05-2019004821",
      incident_date: "2026-08-18",
      incident_location: "Outer Ring Road, Marathahalli, Bengaluru",
      vehicle_model: "Hyundai Creta 1.5 SX (2022)",
      status: "REVIEW",
      documents: [
        {
          document_type: "CLAIM_FORM",
          file_name: "Motor_Claim_Form_Signed.pdf",
          status: "VERIFIED",
          extracted_fields: [
            { field_name: "Claimant Name", value: "Rajesh Kumar", confidence: 0.98, status: "MATCH" },
            { field_name: "Vehicle Reg No", value: "KA-05-MB-5678", confidence: 0.99, status: "MATCH" },
            { field_name: "Policy No", value: "POL-99482104", confidence: 0.97, status: "MATCH" },
            { field_name: "Driving Licence No", value: "DL-KA05-2019004821", confidence: 0.96, status: "MATCH" }
          ]
        },
        {
          document_type: "RC_BOOK",
          file_name: "Registration_Certificate_RC.jpg",
          status: "VERIFIED",
          extracted_fields: [
            { field_name: "Registration No", value: "KA-05-MB-5678", confidence: 0.99, status: "MATCH" },
            { field_name: "Registered Owner", value: "Rajesh Kumar", confidence: 0.95, status: "MATCH" }
          ]
        },
        {
          document_type: "DRIVING_LICENCE",
          file_name: "Driving_Licence_Front.jpg",
          status: "FLAGGED",
          extracted_fields: [
            { field_name: "Licence Number", value: "KA-05-2018001928", confidence: 0.98, status: "MISMATCH" },
            { field_name: "Licence Holder", value: "Rajesh Kumar M.", confidence: 0.96, status: "MATCH" }
          ]
        }
      ],
      discrepancies: [
        {
          id: "DISC-01",
          field_compared: "Vehicle Reg Number",
          doc1_type: "Registration Certificate (RC)",
          doc1_value: "KA-05-MB-5678",
          doc2_type: "Claim Form & DL Record",
          doc2_value: "KA-05-MB-5679",
          severity: "CRITICAL",
          explanation: "Vehicle registration number differs by 1 digit between RC Book and Claim Form."
        },
        {
          id: "DISC-02",
          field_compared: "Driving Licence Number",
          doc1_type: "Claim Form",
          doc1_value: "DL-KA05-2019004821",
          doc2_type: "Driving Licence Document Scan",
          doc2_value: "DL-KA05-2018001928",
          severity: "WARNING",
          explanation: "Driving licence number submitted on Claim Form does not match the uploaded DL image."
        }
      ],
      repair_estimate: {
        total_min: 32000,
        total_max: 46000,
        currency: "INR",
        formatted_range: "₹32,000 - ₹46,000",
        damaged_parts: [
          { part_name: "Front Bumper Assembly", severity: "SEVERE", cost_min: 14500, cost_max: 18000, confidence: 0.96 },
          { part_name: "Left LED Headlight Cluster", severity: "SEVERE", cost_min: 11000, cost_max: 16000, confidence: 0.94 },
          { part_name: "Radiator Grille & Mounting Bracket", severity: "MODERATE", cost_min: 6500, cost_max: 12000, confidence: 0.91 }
        ]
      },
      fraud_risk: {
        score: 72,
        risk_level: "HIGH",
        indicators: [
          {
            code: "DUP_RC_MATCH",
            weight: 35,
            title: "Duplicate Registration Number Flag",
            description: "Vehicle Registration KA-05-MB-5678 was found in a previously settled claim (CLM-2026-8812) filed 45 days ago.",
            severity: "HIGH"
          },
          {
            code: "VEHICLE_NUM_MISMATCH",
            weight: 25,
            title: "Vehicle Reg Number Mismatch",
            description: "Vehicle registration number on RC Book differs by 1 digit from the Driving Licence record.",
            severity: "HIGH"
          }
        ],
        summary_explanation: "Claim flagged with High Fraud Risk (72/100). Duplicate vehicle registration number detected in historic claims DB and vehicle/DL number mismatch identified across submitted documents. Manual investigation recommended."
      },
      created_at: "2026-08-19 10:14:22"
    }
  ];
}

export async function fetchClaimOcrJson(claimId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE_URL}/claims/${claimId}/ocr-json`, { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to fetch OCR JSON');
    return await res.json();
  } catch (error) {
    return {
      claim_id: claimId,
      processor: "Docling + Surya OCR Pipeline v2.4",
      extracted_documents: [
        {
          document_type: "RC_BOOK",
          file_name: "Registration_Certificate_RC.jpg",
          engine: "Docling + Surya OCR",
          confidence_score: 0.98,
          extracted_json: {
            registration_number: "KA-05-MB-5678",
            registered_owner: "Rajesh Kumar",
            father_husband_name: "M. Kumar",
            vehicle_class: "Motor Car (LMV)",
            maker_model: "Hyundai Creta 1.5 SX",
            fuel_type: "PETROL",
            chassis_number: "MA3E341B20994821",
            engine_number: "ENG-99482104-X",
            registration_date: "2021-04-12",
            fitness_valid_upto: "2036-04-11",
            rto_office: "KA-05 Bengaluru South"
          }
        },
        {
          document_type: "DRIVING_LICENCE",
          file_name: "Driving_Licence_Front.jpg",
          engine: "Docling + Surya OCR",
          confidence_score: 0.96,
          extracted_json: {
            licence_number: "DL-KA05-2019004821",
            holder_name: "Rajesh Kumar M.",
            date_of_birth: "1988-06-14",
            issue_date: "2019-02-10",
            validity_transport: "2038-02-09",
            authorised_class: ["MCWG", "LMV"],
            issuing_authority: "RTO Bengaluru South"
          }
        }
      ]
    };
  }
}
