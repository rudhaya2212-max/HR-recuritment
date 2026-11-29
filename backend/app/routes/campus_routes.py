from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.middleware.auth import get_current_user
from app.models.models import CampusDrive, User
from app.schemas.schemas import CampusDriveCreate

router = APIRouter(prefix="/campus", tags=["Campus Placement"])


@router.get("/drives")
def list_campus_drives(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    drives = db.query(CampusDrive).order_by(CampusDrive.created_at.desc()).all()
    return [
        {
            "id": d.id,
            "university_name": d.university_name,
            "drive_title": d.drive_title,
            "company_name": d.company_name,
            "one_student_one_offer": d.one_student_one_offer,
            "total_offers": d.total_offers,
            "verified_offers": d.verified_offers,
            "status": d.status,
        }
        for d in drives
    ]


@router.post("/drives")
def create_campus_drive(
    payload: CampusDriveCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    drive = CampusDrive(
        university_name=payload.university_name,
        drive_title=payload.drive_title,
        company_name=payload.company_name,
        one_student_one_offer=payload.one_student_one_offer,
        total_offers=0,
        verified_offers=0,
        status="Active",
    )
    db.add(drive)
    db.commit()
    db.refresh(drive)
    return {"id": drive.id, "drive_title": drive.drive_title, "status": drive.status}


@router.patch("/drives/{drive_id}/toggle-policy")
def toggle_one_student_one_offer(
    drive_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    drive = db.query(CampusDrive).filter(CampusDrive.id == drive_id).first()
    if not drive:
        raise HTTPException(status_code=404, detail="Campus drive not found")
    drive.one_student_one_offer = not drive.one_student_one_offer
    db.commit()
    return {"id": drive.id, "one_student_one_offer": drive.one_student_one_offer}
