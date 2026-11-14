# ApplyIQ – Complete REST API Documentation

Base URL: `/api`
Authentication: Bearer Token (`Authorization: Bearer <JWT_ACCESS_TOKEN>`)

---

## 1. Authentication Endpoints (`/api/auth`)
- `POST /api/auth/register` - Create new user account.
- `POST /api/auth/login` - Authenticate with email/password, returns tokens & user profile.
- `POST /api/auth/refresh` - Refresh access token using refresh token.
- `POST /api/auth/logout` - Invalidate current session.
- `POST /api/auth/forgot-password` - Request password reset link/code.
- `POST /api/auth/reset-password` - Reset password with token.
- `GET /api/auth/me` - Get current authenticated user session.
- `GET /api/auth/google` - Initiate Google OAuth2 flow.
- `GET /api/auth/google/callback` - OAuth2 callback handler.

---

## 2. User Profile (`/api/users`)
- `GET /api/users/profile` - Fetch detailed user profile.
- `PUT /api/users/profile` - Update user profile, target role, preferences.
- `POST /api/users/avatar` - Upload profile picture.

---

## 3. Career Dashboard (`/api/dashboard`)
- `GET /api/dashboard/stats` - Calculated summary counters (total, applied, interviews, offers, conversion rates).
- `GET /api/dashboard/trends` - Weekly/monthly application velocity.
- `GET /api/dashboard/upcoming-interviews` - Upcoming scheduled interviews.
- `GET /api/dashboard/activities` - Recent user activities timeline.

---

## 4. Job Application Management (`/api/jobs`)
- `GET /api/jobs` - List user jobs with filtering, search, pagination, and status queries.
- `POST /api/jobs` - Create new job application.
- `GET /api/jobs/:id` - Get single job details.
- `PUT /api/jobs/:id` - Update job application details.
- `PATCH /api/jobs/:id/status` - Fast status update (Kanban drag-and-drop).
- `DELETE /api/jobs/:id` - Delete job application.
- `POST /api/jobs/:id/notes` - Append note to job.

---

## 5. Resumes (`/api/resumes`)
- `GET /api/resumes` - List uploaded resumes.
- `POST /api/resumes/upload` - Upload PDF resume, extract text via AI microservice.
- `GET /api/resumes/:id` - Fetch resume metadata and extracted content.
- `DELETE /api/resumes/:id` - Delete resume.
- `PATCH /api/resumes/:id/primary` - Set primary resume.

---

## 6. AI Resume Analysis (`/api/ai/resume`)
- `POST /api/ai/resume/analyze` - Trigger deep ATS quality analysis on resume.
- `GET /api/ai/resume/history/:resumeId` - Retrieve past analysis reports.

---

## 7. AI Job Matching (`/api/ai/matching`)
- `POST /api/ai/matching/analyze` - Calculate match score between a resume & job description.
- `GET /api/ai/matching/history` - List past match evaluations.

---

## 8. AI Resume Tailoring (`/api/ai/tailoring`)
- `POST /api/ai/tailoring/optimize` - Generate tailored bullet points & summaries.
- `POST /api/ai/tailoring/cover-letter` - Generate customized cover letter.
- `GET /api/ai/tailoring/versions/:resumeId` - List tailored resume versions.
- `POST /api/ai/tailoring/save-version` - Save approved tailored version.

---

## 9. AI Interview Preparation (`/api/ai/interviews`)
- `POST /api/ai/interviews/generate` - Generate technical/behavioral/DSA questions with STAR guide.
- `GET /api/ai/interviews/saved` - Retrieve saved interview prep sessions.
- `POST /api/ai/interviews/save` - Save study cards/questions.

---

## 10. AI Mock Interviews (`/api/ai/mock-interviews`)
- `POST /api/ai/mock-interviews/start` - Initialize new mock interview session.
- `POST /api/ai/mock-interviews/:id/answer` - Submit answer to current question, receive live feedback & next question.
- `POST /api/ai/mock-interviews/:id/complete` - Finalize session, generate comprehensive score report.
- `GET /api/ai/mock-interviews/history` - List past mock interviews and scores.

---

## 11. Smart Reminders & Notifications (`/api/notifications`)
- `GET /api/notifications` - Fetch user in-app notifications.
- `PATCH /api/notifications/:id/read` - Mark single notification as read.
- `PATCH /api/notifications/read-all` - Mark all notifications as read.
- `DELETE /api/notifications/:id` - Delete notification.
- `GET /api/notifications/reminders` - List scheduled reminders.
- `POST /api/notifications/reminders` - Create new reminder.
- `DELETE /api/notifications/reminders/:id` - Cancel reminder.

---

## 12. Integrations (`/api/integrations`)
- `GET /api/integrations/status` - Check Gmail & Google Calendar connection states.
- `POST /api/integrations/gmail/scan` - Scan Gmail inbox for job application emails & propose status updates.
- `POST /api/integrations/calendar/sync` - Sync interview events with Google Calendar.
- `POST /api/integrations/disconnect` - Revoke connection tokens.

---

## 13. Career Analytics (`/api/analytics`)
- `GET /api/analytics/overview` - Aggregated funnel, conversion rates, and company breakdown.
- `GET /api/analytics/skills-gap` - Aggregated missing skills analysis across all applications.
- `GET /api/analytics/source-performance` - Performance by application source (LinkedIn, Indeed, etc.).

---

## 14. Document Management (`/api/documents`)
- `GET /api/documents` - List user documents (offer letters, transcripts, custom files).
- `POST /api/documents/upload` - Securely upload document.
- `GET /api/documents/:id/download` - Stream secure file download.
- `DELETE /api/documents/:id` - Delete document.
