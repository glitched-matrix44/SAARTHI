# ApplyIQ

> **Track. Optimize. Prepare. Get Hired.**  
> *AI-Powered Job Search & Career Intelligence Platform*

ApplyIQ is a commercial-grade, full-stack AI SaaS application that serves as your personal AI career assistant. It guides job seekers through their entire employment journey—from application tracking and ATS resume optimization to AI-powered mock interviews and career funnel analytics.

---

## Key Features

- **Kanban & Table Job Tracker**: Manage job applications across 7 lifecycle stages (Saved, Applied, Assessment, Interviewing, Offered, Rejected, Withdrawn).
- **AI Resume Audit**: Extract resume sections using PyMuPDF and evaluate overall ATS quality, highlighting weak bullet points and missing components.
- **Semantic Job Matching**: Match resumes to job descriptions using embedding similarity and weighted criteria (Skills, Experience, Keywords).
- **AI Resume Tailoring**: Rewrite bullet points using action verbs and quantifiable metrics without ever hallucinating or inventing user facts.
- **AI Interview Prep & Mock Interviews**: Multi-turn text-based interactive mock interview simulator with real-time scoring and comprehensive post-interview feedback.
- **Career Intelligence Dashboard**: MongoDB aggregation pipelines calculating conversion rates, application velocity, and missing skill frequency.
- **Email & Calendar Intelligence**: Gmail sync to detect application status updates (with human-in-the-loop approval) and Google Calendar interview scheduling.
- **Modern Light/Dark UI**: Fully responsive Tailwind CSS SaaS interface with theme switching.

---

## Monorepo Architecture

```
ApplyIQ/
├── frontend/       # React 18, Vite, Tailwind CSS, Recharts, Lucide React
├── backend/        # Node.js, Express.js, MongoDB (Mongoose), JWT, BullMQ
├── ai-service/     # Python 3.11, FastAPI, PyMuPDF, Scikit-learn, OpenAI API
├── docs/           # Architecture, Database, API, Setup, and Deployment guides
└── docker-compose.yml
```

---

## Getting Started

Refer to [docs/setup-guide.md](docs/setup-guide.md) for full installation instructions.

### Quick Start with Docker
```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- AI Microservice Docs: `http://localhost:8000/docs`

---

## License
MIT License. Built for modern job seekers and career professionals.
