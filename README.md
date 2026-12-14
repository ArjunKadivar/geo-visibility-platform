# GEO Visibility Tracker

AI-powered brand visibility analytics using Python and Next.js.

## Prerequisites
- Python 3.10+
- Node.js and npm
- Required AI provider API keys

## Setup

### 1. Install Python dependencies

```bash
python -m venv .venv
pip install -r requirements.txt
```

### 2. Configure environment variables

Create `.env` and `geo-frontend/.env.local` files. Configure API keys, `PYTHON_PROJECT_DIR`, and `PYTHON_BIN`.

### 3. Start the frontend

```bash
cd geo-frontend
npm install
npm run dev
```

Open http://localhost:3000.

## Staging

Configure environment variables and persistent storage for `data/`. Then build and start the frontend:

```bash
cd geo-frontend
npm install
npm run build
npm run start
```
