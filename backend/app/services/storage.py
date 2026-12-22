import os
import re
import uuid
from pathlib import Path
from typing import Optional, Tuple

from app.config import settings


def _safe_filename(filename: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", filename or "record.bin")
    return cleaned[-120:]


def _local_dir(owner_id: str) -> Path:
    base = Path(settings.LOCAL_STORAGE_DIR).resolve()
    target = base / owner_id
    target.mkdir(parents=True, exist_ok=True)
    return target


def save_file(
    file_bytes: bytes,
    original_filename: str,
    content_type: str,
    owner_id: str,
) -> Tuple[str, str, Optional[str]]:
    """
    Save uploaded medical document to Local Storage or Cloudinary.
    Returns (storage_backend, storage_path, storage_url).
    """
    safe_name = _safe_filename(original_filename)
    unique_name = f"{uuid.uuid4().hex}_{safe_name}"

    if settings.STORAGE_BACKEND == "cloudinary" and settings.cloudinary_configured:
        import cloudinary
        import cloudinary.uploader

        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )
        upload_result = cloudinary.uploader.upload(
            file_bytes,
            folder=f"mediconnect/{owner_id}",
            public_id=Path(unique_name).stem,
            resource_type="auto",
        )
        return (
            "cloudinary",
            upload_result["public_id"],
            upload_result.get("secure_url"),
        )

    # Default: Local Storage
    dest = _local_dir(owner_id) / unique_name
    dest.write_bytes(file_bytes)
    rel_path = os.path.join(owner_id, unique_name).replace("\\", "/")
    return ("local", rel_path, None)


def read_local_file(storage_path: str) -> Optional[bytes]:
    base = Path(settings.LOCAL_STORAGE_DIR).resolve()
    candidate = (base / storage_path).resolve()
    if not str(candidate).startswith(str(base)):
        return None
    if not candidate.exists():
        return None
    return candidate.read_bytes()


def delete_file(storage_backend: str, storage_path: str) -> None:
    if storage_backend == "cloudinary" and settings.cloudinary_configured:
        try:
            import cloudinary
            import cloudinary.uploader

            cloudinary.config(
                cloud_name=settings.CLOUDINARY_CLOUD_NAME,
                api_key=settings.CLOUDINARY_API_KEY,
                api_secret=settings.CLOUDINARY_API_SECRET,
                secure=True,
            )
            cloudinary.uploader.destroy(storage_path, invalidate=True)
        except Exception:
            pass
        return

    base = Path(settings.LOCAL_STORAGE_DIR).resolve()
    candidate = (base / storage_path).resolve()
    if str(candidate).startswith(str(base)) and candidate.exists():
        try:
            candidate.unlink()
        except OSError:
            pass
