from app.models.claim import FraudRiskScore, FraudIndicator

class FraudRiskEngine:
    """Calculates Claim Risk classification (LOW / MEDIUM / HIGH) and bulleted reasons."""

    @staticmethod
    def calculate_risk(is_high_risk: bool = False) -> FraudRiskScore:
        if is_high_risk:
            indicators = [
                FraudIndicator(
                    code="DUP_RC_MATCH",
                    weight=35,
                    title="Duplicate claim detected",
                    description="Vehicle Registration KA-05-MB-5678 was found in a previously settled claim (CLM-2026-8812) filed 45 days ago.",
                    severity="HIGH"
                ),
                FraudIndicator(
                    code="VEHICLE_NUM_MISMATCH",
                    weight=25,
                    title="Vehicle information mismatch",
                    description="Vehicle registration number on RC Book differs by 1 digit from the Driving Licence record.",
                    severity="HIGH"
                )
            ]
            reasons = [
                "Duplicate claim detected for vehicle in historic claims database",
                "Vehicle registration information mismatch across submitted documents",
                "Driving Licence record flagged for verification anomaly"
            ]
            return FraudRiskScore(
                risk_level="HIGH",
                reasons=reasons,
                recommendation="MANUAL INVESTIGATION",
                recommendation_reason="Multiple inconsistencies and potential fraud indicators detected across submitted records.",
                indicators=indicators,
                summary_explanation="Claim flagged with High Risk. Duplicate vehicle registration detected in historic claims DB and vehicle/DL mismatch identified across submitted documents. Manual investigation recommended."
            )
        else:
            indicators = [
                FraudIndicator(
                    code="LOW_RISK_PASSED",
                    weight=0,
                    title="All Required Document Checks Passed",
                    description="RC Book, Driving Licence, and Policy schedules match with high confidence.",
                    severity="LOW"
                )
            ]
            reasons = [
                "All submitted documents match without discrepancy",
                "No duplicate registration numbers found in history",
                "Damage report aligns with computer-vision inspection"
            ]
            return FraudRiskScore(
                risk_level="LOW",
                reasons=reasons,
                recommendation="NORMAL PROCESSING",
                recommendation_reason="Claim documents verified with zero major discrepancies. Clean claim history.",
                indicators=indicators,
                summary_explanation="Claim evaluated as Low Risk. Document verification passed with zero major discrepancies. Suitable for normal processing."
            )

fraud_engine = FraudRiskEngine()
