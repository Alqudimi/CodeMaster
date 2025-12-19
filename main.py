from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from typing import Dict, Any, Optional
from starlette.middleware.sessions import SessionMiddleware
import os
import json
import uuid
from pathlib import Path

from challenges import get_all_challenges, get_challenge_by_id
from code_runner import run_code

app = FastAPI(title="Python Problem Solving Platform")

app.add_middleware(SessionMiddleware, secret_key=os.getenv("SESSION_SECRET", "default-secret-key-change-in-production"))

app.mount("/static", StaticFiles(directory="static"), name="static")

PROGRESS_DIR = Path("user_progress")
PROGRESS_DIR.mkdir(exist_ok=True)


class CodeSubmission(BaseModel):
    challenge_id: int
    code: str


class UserProgress(BaseModel):
    completed_challenges: list = []
    total_points: int = 0


def get_session_id(request: Request) -> str:
    if "user_id" not in request.session:
        request.session["user_id"] = str(uuid.uuid4())
    return request.session["user_id"]


def load_user_progress(user_id: str) -> UserProgress:
    progress_file = PROGRESS_DIR / f"{user_id}.json"
    if progress_file.exists():
        try:
            with open(progress_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                return UserProgress(**data)
        except Exception:
            pass
    return UserProgress()


def save_user_progress(user_id: str, progress: UserProgress):
    progress_file = PROGRESS_DIR / f"{user_id}.json"
    with open(progress_file, "w", encoding="utf-8") as f:
        json.dump(progress.dict(), f, ensure_ascii=False, indent=2)


@app.get("/")
async def read_root():
    return FileResponse("static/index.html")


@app.get("/challenges")
async def challenges_page():
    return FileResponse("static/challenges.html")


@app.get("/challenge")
async def challenge_page():
    return FileResponse("static/challenge.html")


@app.get("/profile")
async def profile_page():
    return FileResponse("static/profile.html")


@app.get("/api/challenges")
async def get_challenges(request: Request):
    user_id = get_session_id(request)
    user_progress = load_user_progress(user_id)
    
    challenges = get_all_challenges()
    challenges_summary = []
    for challenge in challenges:
        challenges_summary.append({
            "id": challenge["id"],
            "title": challenge["title"],
            "difficulty": challenge["difficulty"],
            "description": challenge["description"],
            "points": challenge["points"],
            "completed": challenge["id"] in user_progress.completed_challenges
        })
    return JSONResponse(content=challenges_summary)


@app.get("/api/challenges/{challenge_id}")
async def get_challenge(challenge_id: int, request: Request):
    user_id = get_session_id(request)
    user_progress = load_user_progress(user_id)
    
    challenge = get_challenge_by_id(challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="التحدي غير موجود")
    
    return JSONResponse(content={
        "id": challenge["id"],
        "title": challenge["title"],
        "difficulty": challenge["difficulty"],
        "description": challenge["description"],
        "instructions": challenge["instructions"],
        "starter_code": challenge["starter_code"],
        "points": challenge["points"],
        "completed": challenge["id"] in user_progress.completed_challenges
    })


@app.post("/api/submit")
async def submit_code(submission: CodeSubmission, request: Request):
    user_id = get_session_id(request)
    user_progress = load_user_progress(user_id)
    
    challenge = get_challenge_by_id(submission.challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="التحدي غير موجود")
    
    function_name = challenge["starter_code"].split("def ")[1].split("(")[0]
    
    result = run_code(
        code=submission.code,
        test_cases=challenge["test_cases"],
        function_name=function_name
    )
    
    if result["success"] and submission.challenge_id not in user_progress.completed_challenges:
        user_progress.completed_challenges.append(submission.challenge_id)
        user_progress.total_points += challenge["points"]
        save_user_progress(user_id, user_progress)
    
    return JSONResponse(content={
        "result": result,
        "challenge_completed": result["success"],
        "points_earned": challenge["points"] if result["success"] else 0,
        "total_points": user_progress.total_points
    })


@app.get("/api/progress")
async def get_progress(request: Request):
    user_id = get_session_id(request)
    user_progress = load_user_progress(user_id)
    
    total_challenges = len(get_all_challenges())
    completed_count = len(user_progress.completed_challenges)
    
    return JSONResponse(content={
        "completed_challenges": user_progress.completed_challenges,
        "total_points": user_progress.total_points,
        "completed_count": completed_count,
        "total_challenges": total_challenges,
        "completion_percentage": round((completed_count / total_challenges) * 100, 1) if total_challenges > 0 else 0
    })


@app.delete("/api/progress/reset")
async def reset_progress(request: Request):
    user_id = get_session_id(request)
    user_progress = UserProgress()
    save_user_progress(user_id, user_progress)
    return JSONResponse(content={"message": "تم إعادة تعيين التقدم بنجاح"})


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
