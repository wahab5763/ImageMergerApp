import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import CreditTransaction, Generation, User
from ..schemas import GenerationOut
from ..security import get_current_user
from ..services import STYLE_DIMENSIONS, compose_ad

router = APIRouter(prefix="/generation", tags=["generation"])
settings = get_settings()

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}


def _save_upload(upload: UploadFile, prefix: str) -> Path:
    if upload.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail=f"{prefix} must be PNG, JPG, or WEBP")
    suffix = Path(upload.filename or "image.png").suffix.lower()
    if suffix not in {".jpg", ".jpeg", ".png", ".webp"}:
        suffix = ".png"
    out_path = settings.storage_dir / "uploads" / f"{prefix}_{uuid.uuid4().hex}{suffix}"
    size = 0
    with out_path.open("wb") as buffer:
        while True:
            chunk = upload.file.read(1024 * 1024)
            if not chunk:
                break
            size += len(chunk)
            if size > settings.max_upload_mb * 1024 * 1024:
                out_path.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail=f"File too large. Max {settings.max_upload_mb}MB")
            buffer.write(chunk)
    return out_path


@router.get("/styles")
def styles():
    return [
        {"id": "instagram_ad", "label": "Instagram Ad", "dimensions": STYLE_DIMENSIONS["instagram_ad"]},
        {"id": "linkedin_post", "label": "LinkedIn Promo", "dimensions": STYLE_DIMENSIONS["linkedin_post"]},
        {"id": "product_poster", "label": "Product Launch Poster", "dimensions": STYLE_DIMENSIONS["product_poster"]},
        {"id": "brand_ambassador", "label": "Brand Ambassador", "dimensions": STYLE_DIMENSIONS["brand_ambassador"]},
        {"id": "youtube_thumbnail", "label": "YouTube Thumbnail", "dimensions": STYLE_DIMENSIONS["youtube_thumbnail"]},
    ]


@router.post("/generate", response_model=GenerationOut)
def generate(
    person_image: UploadFile = File(...),
    product_image: UploadFile = File(...),
    style: str = Form("instagram_ad"),
    mode: str = Form("poster"),
    brand_name: str = Form(""),
    headline: str = Form(""),
    subheadline: str = Form(""),
    cta: str = Form(""),
    consent_confirmed: bool = Form(False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not consent_confirmed:
        raise HTTPException(status_code=400, detail="You must confirm rights/consent to use the person and product images")
    if style not in STYLE_DIMENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported style")
    if current_user.credits < settings.credits_per_generation:
        raise HTTPException(status_code=402, detail="Not enough credits. Please upgrade or buy more credits")

    person_path = _save_upload(person_image, "person")
    product_path = _save_upload(product_image, "product")

    try:
        result_path, meta = compose_ad(
            person_path=person_path,
            product_path=product_path,
            style=style,
            brand_name=brand_name.strip(),
            headline=headline.strip(),
            subheadline=subheadline.strip(),
            cta=cta.strip(),
            mode=mode,
            plan=current_user.plan,
        )
    except Exception as exc:
        person_path.unlink(missing_ok=True)
        product_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Image generation failed: {exc}")

    rel_url = f"/static/results/{result_path.name}"
    full_url = f"{settings.backend_url}{rel_url}"

    current_user.credits -= settings.credits_per_generation
    generation = Generation(
        user_id=current_user.id,
        style=style,
        brand_name=brand_name.strip(),
        headline=headline.strip(),
        cta=cta.strip(),
        mode=mode,
        consent_confirmed=consent_confirmed,
        prompt=meta.get("prompt", ""),
        person_path=str(person_path),
        product_path=str(product_path),
        result_path=str(result_path),
        result_url=full_url,
        width=meta.get("width", 1080),
        height=meta.get("height", 1080),
    )
    db.add(generation)
    db.add(CreditTransaction(user_id=current_user.id, amount=-settings.credits_per_generation, reason="Image generation"))
    db.commit()
    db.refresh(generation)
    return generation


@router.get("/history", response_model=list[GenerationOut])
def history(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return (
        db.query(Generation)
        .filter(Generation.user_id == current_user.id)
        .order_by(Generation.created_at.desc())
        .limit(50)
        .all()
    )
