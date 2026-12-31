# Kiddie Cove Teacher Applications

A website where teachers apply to work at Kiddie Cove Pre-school, with a password-protected page where the school reads and deletes applications.

## Screenshots

### 1. About you

![Step 1 of the application form, asking for contact details](docs/screenshots/form-1-about-you.png)

### 2. Teaching questions

![Step 2 of the application form, with questions about working with children](docs/screenshots/form-2-teaching.png)

### 3. Review and send

![Step 3 of the application form, where applicants check and send their answers](docs/screenshots/form-3-review.png)

### Reviewer page

![Reviewer page showing a list of applications and one applicant's answers](docs/screenshots/reviewer.png)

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
git clone https://github.com/MihlaliNonyukela/kiddie-cove-teacher-applications.git
cd kiddie-cove-teacher-applications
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

The database is created when the backend starts. Please use made-up details.

## Project status

Written applications work from start to finish on a local computer. Video uploads are not connected to the Python backend yet, and the project is not hosted online. Some code from the original Cloudflare version is still in the repository.

- Password-protected reviewer page
- One-click interview invitations that open a ready-written emai


