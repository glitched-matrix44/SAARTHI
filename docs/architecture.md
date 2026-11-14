# ApplyIQ – System Architecture Document

## 1. High-Level Overview

ApplyIQ is a full-stack, enterprise-grade AI-powered job search and career intelligence platform. The system is designed with a service-oriented monorepo architecture separating the user presentation layer, main transaction/business logic backend, and the intensive AI processing pipeline.

```
+-------------------------------------------------------------+
|                      React 18 SPA (Vite)                   |
|  - Tailwind CSS   - Recharts   - Lucide Icons   - Contexts  |
+-------------------------------------------------------------+
                              |
                              | HTTP / REST (JWT Auth)
                              v
+-------------------------------------------------------------+
|                Main Backend (Node.js + Express)             |
|  - Auth & Security (JWT, bcrypt, rateLimit, helmet)         |
|  - Business Domain Logic (12 Modules)                       |
|  - Document Management (Local / Cloudinary)                 |
|  - Notification & Reminder Scheduling (BullMQ / Cron)       |
+-------------------------------------------------------------+
         |                        |                     |
         | Mongoose               | Redis / BullMQ      | Internal Auth HTTP
         v                        v                     v
+-----------------+      +-----------------+   +-----------------------------+
| MongoDB Server  |      |   Redis Cache   |   |   FastAPI AI Microservice   |
| (Primary DB)    |      |   & Job Queue   |   | - PyMuPDF Resume Parser     |
+-----------------+      +-----------------+   | - Sentence-Transformers     |
                                               | - Scikit-Learn Cosine Match |
                                               | - OpenAI Structured LLM     |
                                               +-----------------------------+
```

## 2. Core Architectural Principles

1. **Strict Separation of Concerns**:
   - The React frontend connects exclusively to the Node.js API gateway. It never communicates directly with the Python AI microservice.
   - The Node.js backend handles user authentication, session security, database persistence, and internal authorization tokens.
   - The FastAPI AI microservice is a stateless compute engine responsible for document extraction, embeddings, semantic scoring, and structured prompt generation.

2. **Fault Tolerance & Graceful Degradation**:
   - **Database**: Standard MongoDB driver with Mongoose schemas, compound indexes, and aggregation pipelines.
   - **Queue System**: BullMQ powered by Redis for scheduled reminders and email sync. If Redis is unavailable in local environments, a seamless in-memory fallback scheduler activates without interrupting core CRUD operations.
   - **AI Service**: Semantic matching falls back to TF-IDF & heuristic cosine similarity if transformer weights or OpenAI API keys are not supplied.

3. **Data Isolation & Security**:
   - Multi-tenant architecture enforced at the database query level with `userId` scoping across all models.
   - Strict CORS configuration and Helmet security headers.
   - Internal microservice communication is secured via shared header secret `x-internal-api-key`.
