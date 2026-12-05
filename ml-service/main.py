from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import joblib
import pandas as pd
import numpy as np
import os

app = FastAPI(title="RoomWe ML Matching Service")

# Load model globally
model_path = "models/roommate_matcher_v1.pkl"
model = None


@app.on_event("startup")
def load_model():
    global model

    if os.path.exists(model_path):
        model = joblib.load(model_path)
        print("Model loaded successfully.")
    else:
        print(
            f"Warning: Model not found at {model_path}. "
            "Service will return 503 for predictions."
        )


class CandidateFeatures(BaseModel):
    candidateId: str
    roomType_match: float
    sleep_match: float
    food_match: float
    location_match: float
    budget_overlap: float
    lifestyle_match: float
    cleanliness_match: float
    interests_overlap: float
    goals_match: float
    floor_match: float


class PredictionRequest(BaseModel):
    studentId: str
    candidates: List[CandidateFeatures]


class PredictionResult(BaseModel):
    candidateId: str
    mlScore: float


class PredictionResponse(BaseModel):
    success: bool
    predictions: List[PredictionResult]


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "modelLoaded": model is not None
    }


@app.post("/predict", response_model=PredictionResponse)
def predict_matches(request: PredictionRequest):

    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not trained or loaded yet."
        )

    if not request.candidates:
        return PredictionResponse(
            success=True,
            predictions=[]
        )

    records = []
    candidate_ids = []

    for c in request.candidates:

        candidate_ids.append(c.candidateId)

        records.append({
            "roomType_match": c.roomType_match,
            "sleep_match": c.sleep_match,
            "food_match": c.food_match,
            "location_match": c.location_match,
            "budget_overlap": c.budget_overlap,
            "lifestyle_match": c.lifestyle_match,
            "cleanliness_match": c.cleanliness_match,
            "interests_overlap": c.interests_overlap,
            "goals_match": c.goals_match,
            "floor_match": c.floor_match,
        })

    df = pd.DataFrame(records)

    try:

        # Predict compatibility score directly
        scores = model.predict(df)

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )

    predictions = []

    for cid, score in zip(candidate_ids, scores):

        score = round(
            float(np.clip(score, 0, 100)),
            2
        )

        predictions.append(
            PredictionResult(
                candidateId=cid,
                mlScore=score
            )
        )

    return PredictionResponse(
        success=True,
        predictions=predictions
    )


if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000
    )
