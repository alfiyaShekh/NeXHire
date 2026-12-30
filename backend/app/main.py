"""NexHire backend entry point. Runs the application that registers auth,
interview, and vision endpoints from app.vision_api.
"""
import uvicorn
from app.vision_api import app

if __name__ == "__main__":
    uvicorn.run("app.vision_api:app", host="127.0.0.1", port=8000, reload=True)
