import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base


class Audit(Base):
    __tablename__ = "audits"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    overall_score = Column(Float, default=0.0)
    total_checks = Column(Integer, default=0)
    passed_checks = Column(Integer, default=0)
    warning_checks = Column(Integer, default=0)
    failed_checks = Column(Integer, default=0)
    is_sample = Column(Integer, default=0)

    findings = relationship("Finding", back_populates="audit", cascade="all, delete-orphan")
    files = relationship("UploadedFile", back_populates="audit", cascade="all, delete-orphan")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(Integer, ForeignKey("audits.id"), nullable=False)
    category = Column(String, nullable=False)
    title = Column(String, nullable=False)
    severity = Column(String, nullable=False)
    description = Column(Text, default="")
    affected_config = Column(Text, default="")
    recommendation = Column(Text, default="")

    audit = relationship("Audit", back_populates="findings")


class UploadedFile(Base):
    __tablename__ = "uploaded_files"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(Integer, ForeignKey("audits.id"), nullable=False)
    filename = Column(String, nullable=False)
    file_type = Column(String, nullable=False)
    content = Column(Text, default="")

    audit = relationship("Audit", back_populates="files")
