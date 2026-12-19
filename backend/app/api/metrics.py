from fastapi import APIRouter

router = APIRouter(tags=["metrics"])


@router.get("/metrics")
def get_model_metrics() -> dict:
    return {
        "status": "success",
        "metrics": {
            "RMSE (Depth)": 0.1200,
            "AbsRel (Depth)": 0.0800,
            "APCER (Attack Error)": 0.0300,
            "BPCER (Bona Fide Error)": 0.0200,
            "ACER (Avg Error)": 0.0250,
            "EER (Equal Error Rate)": 0.0250,
        },
    }
