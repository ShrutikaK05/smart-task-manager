from flask import Flask, render_template, request, jsonify
from task_manager import TaskManager
from datetime import date

app = Flask(__name__)
manager = TaskManager()

PROFILE = {
    "name": "Shrutika Khedekar",
    "role": "IT Graduate | Aspiring Python & Data Analyst",
    "location": "Mumbai, India",
    "education": "B.Sc. Information Technology",
    "graduation": "2026",
    "about": "Motivated IT graduate interested in Python development, data analysis and modern web technologies. Enjoys building practical applications and learning new tools.",
    "skills": ["Python", "Flask", "SQL", "HTML", "CSS", "JavaScript", "Excel", "Power BI", "GitHub"],
    "github": "https://github.com/ShrutikaK05",
    "linkedin": "https://www.linkedin.com/in/shrutika-k-0aa51b228/"
}

@app.get("/")
def dashboard():
    return render_template("index.html", profile=PROFILE, today=date.today().strftime("%A, %d %B %Y"))

@app.get("/api/tasks")
def get_tasks():
    return jsonify(manager.get_tasks())

@app.get("/api/stats")
def get_stats():
    return jsonify(manager.get_stats())

@app.post("/api/tasks")
def create_task():
    data = request.get_json(silent=True) or {}
    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Please enter a task title."}), 400
    task = manager.create_task(
        title=title,
        description=(data.get("description") or "").strip(),
        priority=data.get("priority", "Medium"),
        due_date=data.get("due_date") or None,
        status=data.get("status", "Pending"),
        assignee=(data.get("assignee") or PROFILE["name"]).strip()
    )
    return jsonify(task), 201

@app.put("/api/tasks/<int:task_id>")
def update_task(task_id):
    data = request.get_json(silent=True) or {}
    task = manager.update_task(task_id, data)
    if task is None:
        return jsonify({"error": "Task not found."}), 404
    return jsonify(task)

@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    if not manager.delete_task(task_id):
        return jsonify({"error": "Task not found."}), 404
    return jsonify({"success": True})

@app.get("/api/profile")
def get_profile():
    return jsonify(PROFILE)

if __name__ == "__main__":
    app.run(debug=True)
