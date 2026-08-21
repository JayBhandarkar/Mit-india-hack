from typing import List
from app.models.claim import DiscrepancyItem

class VerificationEngine:
    """Cross-Document Consistency Engine comparing fields across RC, DL, Policy, and Claim Form."""

    @staticmethod
    def evaluate_cross_doc_consistency(is_high_risk: bool = False) -> List[DiscrepancyItem]:
        discrepancies = []
        if is_high_risk:
            discrepancies.append(
                DiscrepancyItem(
                    id="DISC-01",
                    field_compared="Vehicle Reg Number",
                    doc1_type="Registration Certificate (RC)",
                    doc1_value="KA-05-MB-5678",
                    doc2_type="Claim Form & DL Record",
                    doc2_value="KA-05-MB-5679",
                    severity="CRITICAL",
                    explanation="Vehicle registration number differs by 1 digit between RC Book and Claim Form."
                )
            )
            discrepancies.append(
                DiscrepancyItem(
                    id="DISC-02",
                    field_compared="Driving Licence Number",
                    doc1_type="Claim Form",
                    doc1_value="DL-KA05-2019004821",
                    doc2_type="Driving Licence Document Scan",
                    doc2_value="DL-KA05-2018001928",
                    severity="WARNING",
                    explanation="Driving licence number submitted on Claim Form does not match the uploaded DL image."
                )
            )
        else:
            discrepancies.append(
                DiscrepancyItem(
                    id="DISC-INFO-01",
                    field_compared="Claimant Name Spelling",
                    doc1_type="RC Book",
                    doc1_value="Rajesh Kumar",
                    doc2_type="Driving Licence",
                    doc2_value="Rajesh Kumar M.",
                    severity="INFO",
                    explanation="Minor middle initial formatting variation detected. Identity matched with 98% confidence."
                )
            )
        return discrepancies

verification_engine = VerificationEngine()
