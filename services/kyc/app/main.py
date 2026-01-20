from fastapi import FastAPI

from .routes import router as kyc_router


app = FastAPI(title="DubaiMatcher KYC Service", version="0.0.1")

app.include_router(kyc_router, prefix="/kyc")


@app.get("/health")
def health():
    return {"status": "ok"}

