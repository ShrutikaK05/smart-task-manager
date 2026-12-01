# TaskFlow — Smart Task Manager

A responsive personal task-management dashboard built with Python, Flask, SQLite, HTML, CSS and JavaScript.

## Features
- Personal dashboard with completed, in-progress, pending and total task summaries
- Dynamic task-statistics donut chart
- Today, upcoming and overdue schedule panels
- Create, edit, complete, search, filter and delete tasks
- Task priority, due date, description and assignee fields
- SQLite persistence
- Responsive dark dashboard layout
- Profile section with education, skills and professional links

## Profile details
The dashboard is prefilled with the profile information supplied for this portfolio project. Review the profile links and details in `app.py` and `templates/index.html` before publishing.

## Run locally (Windows)
1. Install Python 3.
2. Open this project folder in VS Code.
3. Open Terminal → New Terminal.
4. Create a virtual environment:
   ```powershell
   python -m venv venv
   ```
5. Activate it in PowerShell:
   ```powershell
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   .\venv\Scripts\Activate.ps1
   ```
   If using Command Prompt instead:
   ```bat
   venv\Scripts\activate.bat
   ```
6. Install dependencies:
   ```powershell
   python -m pip install -r requirements.txt
   ```
7. Start the application:
   ```powershell
   python app.py
   ```
8. Open http://127.0.0.1:5000 in your browser.

The SQLite database `tasks.db` is created automatically in the project folder the first time the app runs.

## Project structure
```text
smart_task_manager/
├── app.py
├── task_manager.py
├── requirements.txt
├── README.md
├── .gitignore
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── style.css
    └── js/
        └── app.js
```

## API endpoints
- `GET /api/tasks` — list tasks
- `POST /api/tasks` — create a task
- `PUT /api/tasks/<id>` — update a task
- `DELETE /api/tasks/<id>` — delete a task
- `GET /api/stats` — dashboard counts
- `GET /api/profile` — profile details

## GitHub
Create a repository named `smart-task-manager`, then run these commands from this project folder:
```bash
git init
git add .
git commit -m "Build TaskFlow Flask task manager dashboard"
git branch -M main
git remote add origin https://github.com/ShrutikaK05/smart-task-manager.git
git push -u origin main
```
## Application Preview

![Smart Task Manager Dashboard](screenshots/dashboard.png)

This is a local-development Flask application. Before public production deployment, configure a production WSGI server, secure configuration, CSRF protection and any required authentication.
