from typing import List, Dict, Optional
from app.models.claim import ClaimItem

class MockClaimRepository:
    def __init__(self):
        self._claims: Dict[str, ClaimItem] = {}

    def get_all(self) -> List[ClaimItem]:
        return list(self._claims.values())

    def get_by_id(self, claim_id: str) -> Optional[ClaimItem]:
        return self._claims.get(claim_id)

    def add_claim(self, claim: ClaimItem) -> ClaimItem:
        self._claims[claim.id] = claim
        return claim

    def update_status(self, claim_id: str, new_status: str) -> Optional[ClaimItem]:
        claim = self._claims.get(claim_id)
        if claim:
            claim.status = new_status
        return claim

    def clear(self):
        self._claims.clear()

claim_db = MockClaimRepository()
