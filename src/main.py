from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Optional
from uuid import uuid4
from datetime import datetime
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles


app = FastAPI(title="Task Tracker API", version="0.1.0")

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", include_in_schema=False)
def home():
    return RedirectResponse(url="/static/index.html")

# In-memory store (Phase 1). Later we'll swap this for a database.
TASKS: Dict[str, dict] = {}


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=1000)
    done: Optional[bool] = None


@app.get("/")
def root():
    return {"message": "Task Tracker API is running", "version": "0.1.0"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/tasks", status_code=201)
def create_task(payload: TaskCreate):
    task_id = str(uuid4())
    now = datetime.utcnow().isoformat() + "Z"
    task = {
        "id": task_id,
        "title": payload.title,
        "description": payload.description,
        "done": False,
        "created_at": now,
        "updated_at": now,
    }
    TASKS[task_id] = task
    return task


@app.get("/tasks")
def list_tasks(done: Optional[bool] = None):
    tasks = list(TASKS.values())
    if done is None:
        return {"count": len(tasks), "tasks": tasks}
    filtered = [t for t in tasks if t["done"] == done]
    return {"count": len(filtered), "tasks": filtered}


@app.get("/tasks/{task_id}")
def get_task(task_id: str):
    task = TASKS.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@app.patch("/tasks/{task_id}")
def update_task(task_id: str, payload: TaskUpdate):
    task = TASKS.get(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    updated = False
    if payload.title is not None:
        task["title"] = payload.title
        updated = True
    if payload.description is not None:
        task["description"] = payload.description
        updated = True
    if payload.done is not None:
        task["done"] = payload.done
        updated = True

    if updated:
        task["updated_at"] = datetime.utcnow().isoformat() + "Z"

    TASKS[task_id] = task
    return task


@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    if task_id not in TASKS:
        raise HTTPException(status_code=404, detail="Task not found")
    del TASKS[task_id]
    return None
