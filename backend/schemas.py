from pydantic import BaseModel
from datetime import datetime
from typing import List


class FindingBase(BaseModel):
    category: str
    title: str
    severity: str
    description: str = ""
    affected_config: str = ""
    recommendation: str = ""


class FindingOut(FindingBase):
    id: int
    audit_id: int

    class Config:
        from_attributes = True


class UploadedFileOut(BaseModel):
    id: int
    audit_id: int
    filename: str
    file_type: str
    content: str

    class Config:
        from_attributes = True


class AuditOut(BaseModel):
    id: int
    created_at: datetime
    overall_score: float
    total_checks: int
    passed_checks: int
    warning_checks: int
    failed_checks: int
    is_sample: int

    class Config:
        from_attributes = True


class AuditDetail(AuditOut):
    findings: List[FindingOut] = []
    files: List[UploadedFileOut] = []


class DashboardStats(BaseModel):
    overall_score: float
    total_checks: int
    passed_checks: int
    warning_checks: int
    failed_checks: int
    category_breakdown: dict
    risk_distribution: dict
    recent_audits: List[AuditOut]
