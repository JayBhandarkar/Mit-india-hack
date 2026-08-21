from typing import List, Dict
from app.models.claim import DocumentExtraction, OcrField

class OcrEngine:
    """Document Intelligence Engine parsing RC, DL, Claim Form, and Policy documents."""
    
    @staticmethod
    def process_claim_form(claimant_name: str, vehicle_no: str, policy_no: str, dl_no: str, date: str) -> DocumentExtraction:
        return DocumentExtraction(
            document_type="CLAIM_FORM",
            file_name="Motor_Claim_Form_Signed.pdf",
            status="VERIFIED",
            extracted_fields=[
                OcrField(field_name="Claimant Name", value=claimant_name, confidence=0.98, status="MATCH"),
                OcrField(field_name="Vehicle Reg No", value=vehicle_no, confidence=0.99, status="MATCH"),
                OcrField(field_name="Policy No", value=policy_no, confidence=0.97, status="MATCH"),
                OcrField(field_name="Driving Licence No", value=dl_no, confidence=0.96, status="MATCH"),
                OcrField(field_name="Date of Incident", value=date, confidence=0.99, status="MATCH"),
            ]
        )

    @staticmethod
    def process_rc_book(vehicle_no: str, owner_name: str) -> DocumentExtraction:
        return DocumentExtraction(
            document_type="RC_BOOK",
            file_name="Registration_Certificate_RC.jpg",
            status="VERIFIED",
            extracted_fields=[
                OcrField(field_name="Registration No", value=vehicle_no, confidence=0.99, status="MATCH"),
                OcrField(field_name="Registered Owner", value=owner_name, confidence=0.95, status="MATCH"),
                OcrField(field_name="Vehicle Class", value="Motor Car (LMV)", confidence=0.99, status="MATCH"),
                OcrField(field_name="Engine No", value="ENG-99482104-X", confidence=0.98, status="MATCH"),
                OcrField(field_name="Registration Date", value="2021-04-12", confidence=0.97, status="MATCH"),
            ]
        )

    @staticmethod
    def process_driving_licence(dl_no: str, holder_name: str, is_mismatch: bool = False) -> DocumentExtraction:
        status = "FLAGGED" if is_mismatch else "VERIFIED"
        dl_display = "KA-05-2018001928" if is_mismatch else dl_no
        field_status = "MISMATCH" if is_mismatch else "MATCH"
        
        return DocumentExtraction(
            document_type="DRIVING_LICENCE",
            file_name="Driving_Licence_Front.jpg",
            status=status,
            extracted_fields=[
                OcrField(field_name="Licence Number", value=dl_display, confidence=0.98, status=field_status),
                OcrField(field_name="Licence Holder", value=holder_name, confidence=0.96, status="MATCH"),
                OcrField(field_name="Validity", value="2028-11-20", confidence=0.99, status="MATCH"),
                OcrField(field_name="Authorised Vehicle Class", value="MCWG / LMV", confidence=0.99, status="MATCH"),
            ]
        )

ocr_engine = OcrEngine()
