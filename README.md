# Linux Hardening Auditor

A modern, portfolio-ready Linux security auditing web application that analyzes system configuration files, performs security audits, assigns a security score, and provides remediation recommendations.

> **This is an educational security auditing tool that only analyzes uploaded configuration files. It never modifies your system.**

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│  Vite + TypeScript + TailwindCSS + Recharts + Router    │
├─────────────────────────────────────────────────────────┤
│                    REST API (FastAPI)                    │
├─────────────────────────────────────────────────────────┤
│              Security Audit Engine (Python)              │
│  SSH • Passwords • Sudo • Firewall • Kernel • FS        │
├─────────────────────────────────────────────────────────┤
│              SQLite + SQLAlchemy ORM                     │
└─────────────────────────────────────────────────────────┘
```

## Features

- **Dashboard** — Overall security score, stats, charts, and recent audits
- **Configuration Upload** — Upload multiple Linux config files at once
- **Security Audit Engine** — 30+ checks across SSH, passwords, sudo, firewall, kernel, filesystem, and audit
- **Security Score** — 0–100 score with severity-based rating
- **Findings** — Detailed findings with severity, description, affected config, and recommendations
- **Configuration Viewer** — Syntax-highlighted file viewer with insecure setting highlighting
- **Audit History** — Store and browse previous audits
- **Export PDF** — Generate downloadable PDF reports
- **Sample Data** — Auto-generate sample insecure configurations for exploration

## Security Checks

| Category   | Checks                                                                  |
|------------|-------------------------------------------------------------------------|
| SSH        | PermitRootLogin, PasswordAuthentication, MaxAuthTries, AllowUsers, etc. |
| Passwords  | Length, aging, empty passwords, UID 0 accounts, hash algorithms         |
| Sudo       | NOPASSWD rules, least privilege, unrestricted access                    |
| Firewall   | UFW/iptables status, default deny policy                                |
| Kernel     | IP forwarding, ASLR, core dumps, TCP SYN cookies                        |
| Filesystem | nosuid/noexec mount options                                             |
| Audit      | auditd enabled, log configuration                                       |

## Installation

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

## Running

### Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

API docs available at http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm run dev
```

App available at http://localhost:5173

## How Audits Work

1. Upload Linux configuration files (or use sample data)
2. The audit engine parses each file and runs category-specific security checks
3. Each check evaluates a security setting against best practices (CIS Benchmark guidelines)
4. Findings are classified by severity: Critical, High, Medium, Low, Informational, or Pass
5. A security score (0–100) is calculated based on weighted severity penalties
6. Remediation recommendations are generated for each failing check
7. Results are stored in SQLite and displayed in the dashboard

## API Endpoints

| Method | Endpoint           | Description                     |
|--------|--------------------|---------------------------------|
| POST   | `/api/audit`       | Upload files and run audit      |
| POST   | `/api/audit/sample`| Run audit with sample data      |
| GET    | `/api/dashboard`   | Get dashboard statistics        |
| GET    | `/api/audits`      | List all audits                 |
| GET    | `/api/audit/{id}`  | Get audit detail with findings  |
| GET    | `/api/findings`    | List findings (filterable)      |
| GET    | `/api/report/{id}` | Download PDF report             |

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, SQLite, Pydantic, fpdf2
- **Frontend:** React, Vite, TypeScript, TailwindCSS, Recharts, React Router, Lucide React

## Future Improvements

- User authentication and multi-user support
- Scheduled/automated audits
- More configuration file types (nginx, Apache, docker)
- Comparison between audits (diff view)
- Custom check rules
- CI/CD integration
- Dark/light theme toggle
