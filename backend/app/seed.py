from sqlalchemy.orm import Session

from app.models import MedicalRecord, ProcessingStatus, RecordCategory, User, UserRole
from app.security import hash_password


def seed_demo_data(db: Session) -> None:
    """Populate demo users and sample medical records on an empty database."""
    if db.query(User).first():
        return

    patient = User(
        email="patient@mediconnect.demo",
        full_name="Aarav Mehta",
        hashed_password=hash_password("Patient@123"),
        role=UserRole.PATIENT,
        phone="+91 98765 43210",
        blood_group="O+",
    )
    doctor = User(
        email="doctor@mediconnect.demo",
        full_name="Dr. Priya Sharma",
        hashed_password=hash_password("Doctor@123"),
        role=UserRole.DOCTOR,
        phone="+91 98111 22334",
        specialization="Internal Medicine",
    )
    admin = User(
        email="admin@mediconnect.demo",
        full_name="MediConnect Admin",
        hashed_password=hash_password("Admin@123"),
        role=UserRole.ADMIN,
    )
    db.add_all([patient, doctor, admin])
    db.flush()

    sample_text_1 = (
        "Complete Blood Count (CBC) & Metabolic Panel\n"
        "Patient: Aarav Mehta | Date: 2026-11-18 | Lab: Apollo Diagnostics\n"
        "Hemoglobin: 14.1 g/dL (Ref: 13.5-17.5)\n"
        "WBC Count: 6.4 x10^3/uL (Ref: 4.0-11.0)\n"
        "Platelets: 245 x10^3/uL (Ref: 150-450)\n"
        "Fasting Glucose: 108 mg/dL (Ref: 70-99) [HIGH]\n"
        "HbA1c: 5.9% (Ref: <5.7%) [ELEVATED - Prediabetes range]\n"
        "Total Cholesterol: 194 mg/dL | LDL: 118 mg/dL | HDL: 46 mg/dL\n"
        "Vitamin D (25-OH): 19 ng/mL (Ref: 30-100) [LOW]\n"
        "Doctor Note: Increase physical activity, reduce refined carbohydrates, "
        "and start Cholecalciferol (Vitamin D3) 60,000 IU once weekly for 8 weeks. "
        "Recheck HbA1c and Vitamin D in 3 months."
    )

    rec1 = MedicalRecord(
        owner_id=patient.id,
        uploaded_by_id=patient.id,
        title="Annual Blood Panel & HbA1c",
        category=RecordCategory.LAB_REPORT,
        provider_name="Apollo Diagnostics",
        record_date="2026-11-18",
        notes="Annual preventive health screening.",
        original_filename="apollo_cbc_hba1c_2026.txt",
        content_type="text/plain",
        file_size_bytes=len(sample_text_1.encode("utf-8")),
        storage_backend="local",
        storage_path="seed/apollo_cbc_hba1c_2026.txt",
        status=ProcessingStatus.SUMMARIZED,
        extracted_text=sample_text_1,
        ocr_engine="seed-demo",
        ai_summary=(
            "Blood counts (hemoglobin, WBC, platelets) and cholesterol are within normal limits. "
            "Fasting glucose (108 mg/dL) and HbA1c (5.9%) are mildly elevated in the prediabetes range. "
            "Vitamin D is low at 19 ng/mL. Weekly Vitamin D3 supplementation and lifestyle adjustments "
            "are recommended with a 3-month follow-up."
        ),
        ai_summary_structured={
            "overview": (
                "Preventive blood panel shows healthy blood counts and lipids, mildly elevated "
                "glycemic markers (prediabetes range), and Vitamin D deficiency."
            ),
            "key_findings": [
                "CBC parameters (Hemoglobin 14.1 g/dL, WBC 6.4, Platelets 245) are normal.",
                "Total cholesterol (194 mg/dL) and LDL (118 mg/dL) are acceptable.",
            ],
            "medications": ["Cholecalciferol (Vitamin D3) 60,000 IU once weekly for 8 weeks"],
            "abnormal_values": [
                "Fasting Glucose: 108 mg/dL (High; ref 70-99)",
                "HbA1c: 5.9% (Elevated; ref <5.7%)",
                "Vitamin D (25-OH): 19 ng/mL (Low; ref 30-100)",
            ],
            "recommended_actions": [
                "Increase regular physical activity and reduce refined sugars.",
                "Repeat HbA1c and Vitamin D blood tests in 3 months.",
            ],
            "disclaimer": (
                "AI-generated summary for informational purposes only. "
                "Always consult a licensed physician."
            ),
        },
        ai_provider_used="seed-demo",
        is_indexed_for_rag=True,
    )

    sample_text_2 = (
        "Outpatient Prescription — Fortis Clinic\n"
        "Patient: Aarav Mehta | Date: 2026-12-04 | Physician: Dr. Priya Sharma\n"
        "Chief Complaint: Seasonal allergic rhinitis & mild dry cough\n"
        "Medications:\n"
        "1. Cetirizine 10 mg — 1 tablet at bedtime for 7 days\n"
        "2. Fluticasone Nasal Spray 50 mcg — 2 sprays each nostril once daily for 14 days\n"
        "3. Continue Vitamin D3 60,000 IU weekly\n"
        "Advice: Warm saline gargles, stay hydrated, avoid cold dust exposure. "
        "Follow up if fever or shortness of breath develops."
    )

    rec2 = MedicalRecord(
        owner_id=patient.id,
        uploaded_by_id=doctor.id,
        title="Seasonal Allergy Prescription",
        category=RecordCategory.PRESCRIPTION,
        provider_name="Fortis Clinic",
        record_date="2026-12-04",
        notes="Follow-up if symptoms persist past 2 weeks.",
        original_filename="fortis_prescription_dec2026.txt",
        content_type="text/plain",
        file_size_bytes=len(sample_text_2.encode("utf-8")),
        storage_backend="local",
        storage_path="seed/fortis_prescription_dec2026.txt",
        status=ProcessingStatus.SUMMARIZED,
        extracted_text=sample_text_2,
        ocr_engine="seed-demo",
        ai_summary=(
            "Prescribed short-term treatment for seasonal allergic rhinitis and mild dry cough "
            "including Cetirizine 10 mg (7 days) and Fluticasone nasal spray (14 days), while "
            "continuing weekly Vitamin D3 supplementation."
        ),
        ai_summary_structured={
            "overview": "Outpatient treatment plan for seasonal allergic rhinitis and mild dry cough.",
            "key_findings": ["Diagnosis: Seasonal allergic rhinitis with mild dry cough."],
            "medications": [
                "Cetirizine 10 mg — once at bedtime for 7 days",
                "Fluticasone Nasal Spray 50 mcg — 2 sprays per nostril daily for 14 days",
                "Vitamin D3 60,000 IU — continue weekly",
            ],
            "abnormal_values": [],
            "recommended_actions": [
                "Warm saline gargles and adequate hydration.",
                "Seek follow-up care if fever or shortness of breath occurs.",
            ],
            "disclaimer": (
                "AI-generated summary for informational purposes only. "
                "Always consult a licensed physician."
            ),
        },
        ai_provider_used="seed-demo",
        is_indexed_for_rag=True,
    )

    db.add_all([rec1, rec2])
    db.commit()
