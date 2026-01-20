import uuid

from fastapi import APIRouter, File, UploadFile
from pydantic import BaseModel

from .scoring import score_document_image, score_liveness_video, score_face_presence

router = APIRouter()


class CreateSessionResponse(BaseModel):
    session_id: str


class KycResult(BaseModel):
    session_id: str
    document_quality: dict
    selfie_quality: dict
    face_presence: dict
    decision: str
    notes: list[str]


@router.post("/sessions", response_model=CreateSessionResponse)
def create_session():
    # In production: persist to DB + audit log.
    return CreateSessionResponse(session_id=str(uuid.uuid4()))


@router.post("/sessions/{session_id}/submit", response_model=KycResult)
async def submit(
    session_id: str,
    document_image: UploadFile = File(...),
    selfie_video: UploadFile | None = File(None),
    selfie_image: UploadFile | None = File(None),
):
    doc_bytes = await document_image.read()
    doc_score = score_document_image(doc_bytes)

    notes: list[str] = []
    decision = "manual_review"

    face_presence = {"document_face": False, "selfie_face": False}
    try:
        face_presence["document_face"] = score_face_presence(doc_bytes)
    except Exception:
        notes.append("document_face_check_failed")

    selfie_score: dict = {"kind": None}
    if selfie_video is not None:
        selfie_bytes = await selfie_video.read()
        selfie_score = score_liveness_video(selfie_bytes)
    elif selfie_image is not None:
        selfie_bytes = await selfie_image.read()
        selfie_score = score_document_image(selfie_bytes)
        selfie_score["kind"] = "image"
    else:
        notes.append("missing_selfie")

    # Very conservative auto-decision (we will harden with face match + OCR/MRZ next):
    if doc_score["ok"] and selfie_score.get("ok") and face_presence["document_face"]:
        decision = "pending_face_match"
        notes.append("needs_face_match")

    return KycResult(
        session_id=session_id,
        document_quality=doc_score,
        selfie_quality=selfie_score,
        face_presence=face_presence,
        decision=decision,
        notes=notes,
    )

