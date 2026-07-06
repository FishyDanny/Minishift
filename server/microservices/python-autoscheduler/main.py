"""
Python Auto Scheduler Microservice
===================================
FastAPI microservice for shift auto-scheduling using Google OR-Tools CP-SAT.

This service provides endpoints for generating optimal shift schedules based on:
- Employee availabilities
- Labour law constraints (daily/monthly hour limits, rest periods)
- Role hierarchy requirements
- Shift overlap prevention

The service runs on port 3081 and communicates with the main Node.js server.
"""

import uvicorn
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from scheduler_api import router as scheduler_router

load_dotenv()

app = FastAPI(title="Python Auto Scheduler Microservice")


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "scheduler"}


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scheduler_router, prefix="/api/scheduler", tags=["Scheduler"])

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=3081)
