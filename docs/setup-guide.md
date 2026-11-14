# ApplyIQ – Local Development & Setup Guide

This guide walks you through setting up and running all three services of ApplyIQ on your machine.

---

## 1. Prerequisites & Required Software

To run ApplyIQ locally, ensure you have the following installed:

1. **Node.js**: v18.x or v20.x (LTS recommended)
   - *Quick Install (Windows via winget)*:
     ```powershell
     winget install OpenJS.NodeJS.LTS
     ```
   - *Manual Download*: [https://nodejs.org](https://nodejs.org)

2. **Python**: v3.10, v3.11, or v3.12
   - *Quick Install (Windows via winget)*:
     ```powershell
     winget install Python.Python.3.11
     ```
   - *Manual Download*: [https://www.python.org/downloads/](https://www.python.org/downloads/) *(Ensure "Add Python to PATH" is checked during setup)*

3. **MongoDB**:
   - Option A: **Local MongoDB Community Server**
     ```powershell
     winget install MongoDB.Server
     ```
   - Option B: **MongoDB Atlas (Free Cloud)**
     - Create a free tier cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
     - Copy your connection string into `backend/.env` (e.g., `mongodb+srv://user:pass@cluster.mongodb.net/applyiq`)
   - Option C: **Docker**
     ```bash
     docker run -d -p 27017:27017 --name applyiq-mongo mongo:6.0
     ```

4. **Redis** (Optional for local dev - the backend features an auto-fallback scheduler if Redis is absent):
   - Option A (Docker):
     ```bash
     docker run -d -p 6379:6379 --name applyiq-redis redis:7-alpine
     ```
   - Option B (Windows): Memurai or Redis for Windows.

---

## 2. Fast Setup Steps

### Step 1: Configure Environment Variables
Copy `.env.example` in each service folder:
```powershell
# From root
Copy-Item backend\.env.example backend\.env
Copy-Item ai-service\.env.example ai-service\.env
Copy-Item frontend\.env.example frontend\.env
```

### Step 2: Install Dependencies

#### Backend:
```powershell
cd backend
npm install
```

#### Frontend:
```powershell
cd ../frontend
npm install
```

#### AI Microservice:
```powershell
cd ../ai-service
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

---

## 3. Running the Services

Open 3 terminal windows or tabs:

- **Terminal 1: Node.js Backend**
  ```powershell
  cd backend
  npm run dev
  ```
  *Server starts on `http://localhost:5000`*

- **Terminal 2: AI Microservice**
  ```powershell
  cd ai-service
  .\venv\Scripts\Activate.ps1
  uvicorn app.main:app --reload --port 8000
  ```
  *AI API starts on `http://localhost:8000` (Docs at `http://localhost:8000/docs`)*

- **Terminal 3: React Frontend**
  ```powershell
  cd frontend
  npm run dev
  ```
  *Vite App starts on `http://localhost:5173`*

---

## 4. One-Command Docker Setup (Alternative)

If Docker Desktop is installed, start the entire stack with a single command:
```bash
docker-compose up --build
```
Everything (Mongo, Redis, Backend, AI Microservice, Frontend) will launch automatically.
