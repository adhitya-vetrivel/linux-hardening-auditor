from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import os

from database import get_db
from models import Audit, Finding, UploadedFile
from schemas import AuditOut, AuditDetail, FindingOut, UploadedFileOut, DashboardStats
from audit_engine import detect_file_type, run_audit
from sample_data import SAMPLE_CONFIGS
from pdf_export import generate_report

router = APIRouter()


@router.post("/audit", response_model=AuditDetail)
async def create_audit(files: List[UploadFile] = File(...), db: Session = Depends(get_db)):
    file_contents = {}
    for upload_file in files:
        content = await upload_file.read()
        text = content.decode("utf-8", errors="replace")
        file_type = detect_file_type(upload_file.filename)
        file_contents[file_type] = text

    if not file_contents:
        raise HTTPException(status_code=400, detail="No files provided")

    findings_list, stats = run_audit(file_contents)

    audit = Audit(
        overall_score=stats["overall"],
        total_checks=stats["total"],
        passed_checks=stats["passed"],
        warning_checks=stats["warnings"],
        failed_checks=stats["failed"],
        is_sample=0,
    )
    db.add(audit)
    db.flush()

    for upload_file in files:
        content = await upload_file.read()
        text = content.decode("utf-8", errors="replace")
        file_type = detect_file_type(upload_file.filename)
        db_file = UploadedFile(
            audit_id=audit.id,
            filename=upload_file.filename,
            file_type=file_type,
            content=text,
        )
        db.add(db_file)

    for f in findings_list:
        db_finding = Finding(
            audit_id=audit.id,
            category=f["category"],
            title=f["title"],
            severity=f["severity"],
            description=f.get("description", ""),
            affected_config=f.get("affected_config", ""),
            recommendation=f.get("recommendation", ""),
        )
        db.add(db_finding)

    db.commit()
    db.refresh(audit)

    findings = db.query(Finding).filter(Finding.audit_id == audit.id).all()
    uploaded_files = db.query(UploadedFile).filter(UploadedFile.audit_id == audit.id).all()

    return AuditDetail(
        id=audit.id,
        created_at=audit.created_at,
        overall_score=audit.overall_score,
        total_checks=audit.total_checks,
        passed_checks=audit.passed_checks,
        warning_checks=audit.warning_checks,
        failed_checks=audit.failed_checks,
        is_sample=audit.is_sample,
        findings=[FindingOut.model_validate(f) for f in findings],
        files=[UploadedFileOut.model_validate(f) for f in uploaded_files],
    )


@router.post("/audit/sample", response_model=AuditDetail)
async def create_sample_audit(db: Session = Depends(get_db)):
    file_contents = dict(SAMPLE_CONFIGS)

    filename_map = {
        "sshd_config": "sshd_config",
        "passwd": "passwd",
        "sudoers": "sudoers",
        "sysctl.conf": "sysctl.conf",
        "fstab": "fstab",
        "login.defs": "login.defs",
        "ufw_status.txt": "ufw_status.txt",
        "auditd.conf": "auditd.conf",
    }

    findings_list, stats = run_audit(file_contents)

    audit = Audit(
        overall_score=stats["overall"],
        total_checks=stats["total"],
        passed_checks=stats["passed"],
        warning_checks=stats["warnings"],
        failed_checks=stats["failed"],
        is_sample=1,
    )
    db.add(audit)
    db.flush()

    for key, content in file_contents.items():
        filename = filename_map.get(key, key)
        db_file = UploadedFile(
            audit_id=audit.id,
            filename=filename,
            file_type=key,
            content=content,
        )
        db.add(db_file)

    for f in findings_list:
        db_finding = Finding(
            audit_id=audit.id,
            category=f["category"],
            title=f["title"],
            severity=f["severity"],
            description=f.get("description", ""),
            affected_config=f.get("affected_config", ""),
            recommendation=f.get("recommendation", ""),
        )
        db.add(db_finding)

    db.commit()
    db.refresh(audit)

    findings = db.query(Finding).filter(Finding.audit_id == audit.id).all()
    uploaded_files = db.query(UploadedFile).filter(UploadedFile.audit_id == audit.id).all()

    return AuditDetail(
        id=audit.id,
        created_at=audit.created_at,
        overall_score=audit.overall_score,
        total_checks=audit.total_checks,
        passed_checks=audit.passed_checks,
        warning_checks=audit.warning_checks,
        failed_checks=audit.failed_checks,
        is_sample=audit.is_sample,
        findings=[FindingOut.model_validate(f) for f in findings],
        files=[UploadedFileOut.model_validate(f) for f in uploaded_files],
    )


@router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard(db: Session = Depends(get_db)):
    latest_audit = db.query(Audit).order_by(Audit.id.desc()).first()

    if not latest_audit:
        return DashboardStats(
            overall_score=0,
            total_checks=0,
            passed_checks=0,
            warning_checks=0,
            failed_checks=0,
            category_breakdown={},
            risk_distribution={"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0, "pass": 0},
            recent_audits=[],
        )

    findings = db.query(Finding).filter(Finding.audit_id == latest_audit.id).all()

    category_breakdown = {}
    for f in findings:
        if f.category not in category_breakdown:
            category_breakdown[f.category] = {"passed": 0, "failed": 0, "warnings": 0}
        if f.severity == "pass":
            category_breakdown[f.category]["passed"] += 1
        elif f.severity in ("critical", "high"):
            category_breakdown[f.category]["failed"] += 1
        else:
            category_breakdown[f.category]["warnings"] += 1

    risk_distribution = {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0, "pass": 0}
    for f in findings:
        if f.severity in risk_distribution:
            risk_distribution[f.severity] += 1

    recent = db.query(Audit).order_by(Audit.id.desc()).limit(10).all()

    return DashboardStats(
        overall_score=latest_audit.overall_score,
        total_checks=latest_audit.total_checks,
        passed_checks=latest_audit.passed_checks,
        warning_checks=latest_audit.warning_checks,
        failed_checks=latest_audit.failed_checks,
        category_breakdown=category_breakdown,
        risk_distribution=risk_distribution,
        recent_audits=[AuditOut.model_validate(a) for a in recent],
    )


@router.get("/audits", response_model=List[AuditOut])
async def get_audits(db: Session = Depends(get_db)):
    audits = db.query(Audit).order_by(Audit.id.desc()).all()
    return [AuditOut.model_validate(a) for a in audits]


@router.get("/audit/{audit_id}", response_model=AuditDetail)
async def get_audit(audit_id: int, db: Session = Depends(get_db)):
    audit = db.query(Audit).filter(Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")

    findings = db.query(Finding).filter(Finding.audit_id == audit.id).all()
    uploaded_files = db.query(UploadedFile).filter(UploadedFile.audit_id == audit.id).all()

    return AuditDetail(
        id=audit.id,
        created_at=audit.created_at,
        overall_score=audit.overall_score,
        total_checks=audit.total_checks,
        passed_checks=audit.passed_checks,
        warning_checks=audit.warning_checks,
        failed_checks=audit.failed_checks,
        is_sample=audit.is_sample,
        findings=[FindingOut.model_validate(f) for f in findings],
        files=[UploadedFileOut.model_validate(f) for f in uploaded_files],
    )


@router.get("/findings", response_model=List[FindingOut])
async def get_findings(audit_id: int = None, severity: str = None, db: Session = Depends(get_db)):
    query = db.query(Finding)
    if audit_id:
        query = query.filter(Finding.audit_id == audit_id)
    if severity:
        query = query.filter(Finding.severity == severity)
    findings = query.order_by(Finding.id.desc()).all()
    return [FindingOut.model_validate(f) for f in findings]


@router.get("/report/{audit_id}")
async def get_report(audit_id: int, db: Session = Depends(get_db)):
    audit = db.query(Audit).filter(Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")

    findings = db.query(Finding).filter(Finding.audit_id == audit.id).all()
    uploaded_files = db.query(UploadedFile).filter(UploadedFile.audit_id == audit.id).all()

    filepath = generate_report(audit, findings, uploaded_files)

    return FileResponse(
        path=filepath,
        filename=f"linux_audit_report_{audit_id}.pdf",
        media_type="application/pdf",
    )
