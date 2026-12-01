import sqlite3
from pathlib import Path
from datetime import datetime

DB_PATH = Path(__file__).with_name("tasks.db")
VALID_PRIORITIES = {"Low", "Medium", "High"}
VALID_STATUSES = {"Pending", "In Progress", "Completed"}

class TaskManager:
    def __init__(self, db_path=DB_PATH):
        self.db_path = str(db_path)
        self._initialize()

    def _connect(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _initialize(self):
        with self._connect() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    description TEXT DEFAULT '',
                    priority TEXT NOT NULL DEFAULT 'Medium',
                    status TEXT NOT NULL DEFAULT 'Pending',
                    due_date TEXT,
                    assignee TEXT DEFAULT 'Shrutika Khedekar',
                    created_at TEXT NOT NULL
                )
            """)
            conn.commit()

    def get_tasks(self):
        with self._connect() as conn:
            rows = conn.execute("""
                SELECT * FROM tasks
                ORDER BY
                    CASE status WHEN 'Pending' THEN 1 WHEN 'In Progress' THEN 2 ELSE 3 END,
                    CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
                    COALESCE(due_date, '9999-12-31'),
                    id DESC
            """).fetchall()
        return [dict(row) for row in rows]

    def get_stats(self):
        with self._connect() as conn:
            row = conn.execute("""
                SELECT COUNT(*) AS total,
                       SUM(CASE WHEN status='Completed' THEN 1 ELSE 0 END) AS completed,
                       SUM(CASE WHEN status='In Progress' THEN 1 ELSE 0 END) AS in_progress,
                       SUM(CASE WHEN status='Pending' THEN 1 ELSE 0 END) AS pending
                FROM tasks
            """).fetchone()
        return {key: int(row[key] or 0) for key in ("total", "completed", "in_progress", "pending")}

    def create_task(self, title, description="", priority="Medium", due_date=None,
                    status="Pending", assignee="Shrutika Khedekar"):
        if priority not in VALID_PRIORITIES:
            priority = "Medium"
        if status not in VALID_STATUSES:
            status = "Pending"
        created_at = datetime.now().isoformat(timespec="seconds")
        with self._connect() as conn:
            cursor = conn.execute("""
                INSERT INTO tasks (title, description, priority, status, due_date, assignee, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (title, description, priority, status, due_date, assignee, created_at))
            task_id = cursor.lastrowid
            conn.commit()
        return next(task for task in self.get_tasks() if task["id"] == task_id)

    def update_task(self, task_id, data):
        allowed = {"title", "description", "priority", "status", "due_date", "assignee"}
        updates = {key: value for key, value in data.items() if key in allowed}
        if "title" in updates:
            updates["title"] = str(updates["title"]).strip()
            if not updates["title"]:
                return None
        if "priority" in updates and updates["priority"] not in VALID_PRIORITIES:
            updates["priority"] = "Medium"
        if "status" in updates and updates["status"] not in VALID_STATUSES:
            updates["status"] = "Pending"
        if not updates:
            return next((task for task in self.get_tasks() if task["id"] == task_id), None)
        columns = ", ".join(f"{column}=?" for column in updates)
        values = list(updates.values()) + [task_id]
        with self._connect() as conn:
            cursor = conn.execute(f"UPDATE tasks SET {columns} WHERE id=?", values)
            conn.commit()
            if cursor.rowcount == 0:
                return None
        return next((task for task in self.get_tasks() if task["id"] == task_id), None)

    def delete_task(self, task_id):
        with self._connect() as conn:
            cursor = conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
            conn.commit()
        return cursor.rowcount > 0
