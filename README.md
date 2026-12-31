# Kiddie Cove Teacher Applications

A website where teachers apply to work at Kiddie Cove Pre-school, with a password-protected page where the school reads and deletes applications.

## Features

- Three-step application form that checks answers as you go
- Unfinished answers are kept in the applicant's browser
- Retrying a failed submission never saves a duplicate
- Password-protected reviewer page

## Built with

- **Frontend:** React, TypeScript, Vite (vinext)
- **Backend:** Python, FastAPI
- **Database:** SQLite

## Run it on your computer

You need Node.js 22.13 or newer, Python 3.14 and Git. These commands are for Windows PowerShell.

**1. Download the project**

```powershell
git clone https://github.com/MihlaliNonyukela/Kiddie-cove-teacher-applications-.git
cd Kiddie-cove-teacher-applications-
```

**2. Start the backend**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:REVIEWER_PASSWORD = "choose-a-password"
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**3. Start the website** in a second terminal, from the project folder

```powershell
npm.cmd run install:ci
npm.cmd run dev -- --hostname 127.0.0.1
```

**4. Open it**

- Application form: http://127.0.0.1:5173/
- Reviewer page: http://127.0.0.1:5173/review (username `reviewer`, with the password you chose)

The database is created when the first application is sent. Please use made-up details.

## Project status

Written applications work from start to finish on a local computer. Video uploads are not connected to the Python backend yet, and the project is not hosted online. Some code from the original Cloudflare version is still in the repository.