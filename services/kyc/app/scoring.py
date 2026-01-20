from __future__ import annotations

import io
import math
import tempfile

import cv2
import numpy as np


def _decode_image(image_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("invalid_image")
    return img


def _variance_of_laplacian(gray: np.ndarray) -> float:
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def score_document_image(image_bytes: bytes) -> dict:
    """Basic quality checks (blur, size)."""
    img = _decode_image(image_bytes)
    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur = _variance_of_laplacian(gray)

    ok_size = (w >= 800 and h >= 600) or (h >= 800 and w >= 600)
    ok_blur = blur >= 80.0

    return {
        "kind": "image",
        "width": int(w),
        "height": int(h),
        "blur_score": blur,
        "ok": bool(ok_size and ok_blur),
        "flags": {
            "low_resolution": not ok_size,
            "blurry": not ok_blur,
        },
    }


def score_face_presence(image_bytes: bytes) -> bool:
    """Detect if there is at least one face (Haar cascade baseline)."""
    img = _decode_image(image_bytes)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(80, 80))
    return len(faces) > 0


def score_liveness_video(video_bytes: bytes) -> dict:
    """
    MVP liveness: check we can read frames and face appears in some frames.
    (Full blink/head-turn challenge will be added next.)
    """
    with tempfile.NamedTemporaryFile(suffix=".mp4") as f:
        f.write(video_bytes)
        f.flush()

        cap = cv2.VideoCapture(f.name)
        if not cap.isOpened():
            return {"kind": "video", "ok": False, "reason": "invalid_video"}

        total = 0
        with_face = 0
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            total += 1
            if total % 5 != 0:
                continue
            try:
                ok_face = score_face_presence(cv2.imencode(".jpg", frame)[1].tobytes())
                if ok_face:
                    with_face += 1
            except Exception:
                pass
            if total >= 120:
                break
        cap.release()

        return {
            "kind": "video",
            "frames_scanned": total,
            "face_frames": with_face,
            "ok": bool(with_face >= 3),
        }

