# ApplyIQ – Production Deployment Guide

This guide details best practices for deploying ApplyIQ to production environments.

---

## Architecture Topology in Production

```
Users ---> Cloudflare / Vercel Edge CDN ---> Frontend (Vercel)
                                                    |
                                                    | HTTPS REST API
                                                    v
                                         Backend on Render / AWS ECS
                                                    |
             +--------------------+-----------------+--------------------+
             |                    |                                      |
             v                    v                                      v
      MongoDB Atlas        Upstash Redis / Redis Cloud         AI Microservice (Render/ECS)
```

## 1. Frontend (Vercel)
1. Link your GitHub repository to Vercel.
2. Select Root Directory as `frontend`.
3. Set Framework Preset: `Vite`.
4. Configure Environment Variable:
   - `VITE_API_BASE_URL`: `https://api.yourdomain.com/api`
5. Deploy.

## 2. Main Backend (Render / Railway / AWS ECS)
1. Select Root Directory as `backend`.
2. Environment: Node.js (Node 20+).
3. Build Command: `npm install --production`.
4. Start Command: `npm start`.
5. Set Environment Variables:
   - `PORT`: `5000`
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: `<Your MongoDB Atlas Production URI>`
   - `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`: Upstash or Redis Cloud details.
   - `JWT_SECRET`, `JWT_REFRESH_SECRET`: Secure 256-bit random keys.
   - `CLIENT_URL`: `https://applyiq.yourdomain.com`
   - `AI_SERVICE_URL`: `https://ai.yourdomain.com`
   - `INTERNAL_AI_API_KEY`: Strong internal shared token.

## 3. AI Microservice (Render / AWS ECS / Google Cloud Run)
1. Root Directory: `ai-service`.
2. Environment: Python 3.11.
3. Build Command: `pip install -r requirements.txt`.
4. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
5. Environment Variables:
   - `AI_PORT`: `8000`
   - `AI_SECRET_KEY`: Same internal shared token as backend.
   - `OPENAI_API_KEY`: Production OpenAI API key.

## 4. Security Hardening Checklist
- [x] Enforce HTTPS on all custom domains.
- [x] Configure strict CORS headers restricting calls strictly to frontend domain.
- [x] Enable rate limiting on authentication routes (`express-rate-limit`).
- [x] Configure MongoDB IP Whitelisting for your backend server IPs.
- [x] Set non-root execution permissions in Dockerfiles.
