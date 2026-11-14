# ApplyIQ – Database Schema & Data Dictionary

Database Engine: **MongoDB**
ODM: **Mongoose**

## Collection Index & Entity Relationships

The system maintains 16 distinct collections ensuring clean domain boundaries and relational referential integrity via MongoDB ObjectIds:

1. **users**: Core user accounts, authentication hashes, roles, notification preferences.
2. **jobapplications**: Individual application entries, status tracking, interview dates, salary, notes.
3. **resumes**: Master uploaded resumes, file references, extracted raw text, and parsed metadata.
4. **resumeanalyses**: In-depth quality audits, ATS scoring, missing sections, and weak bullet feedback.
5. **jobmatches**: Computed semantic compatibility between a specific resume and a target job.
6. **resumeversions**: Tailored variants of resumes optimized for specific positions.
7. **coverletters**: AI-generated tailored cover letters associated with jobs.
8. **interviewpreparations**: Question banks, model STAR answers, and study notes.
9. **mockinterviews**: Interactive mock interview sessions, transcript histories, question progression.
10. **interviewquestions**: Granular question ratings, user answers, and AI critique.
11. **notifications**: In-app notifications with read status, categorized types, and action links.
12. **reminders**: Scheduled follow-up and assessment alerts tied to jobs.
13. **documents**: Auxiliary user career assets (offer letters, transcripts, certificates).
14. **calendarevents**: Synced or manual interview events and schedules.
15. **emailintegrations**: OAuth tokens and sync states for Google Gmail / Calendar.
16. **useractivities**: Comprehensive audit log of platform actions for career dashboard timelines.

## Detailed Schema Definitions

### 1. User (`users`)
- `_id`: ObjectId
- `name`: String (required, trimmed)
- `email`: String (required, unique, indexed)
- `password`: String (required, bcrypt hashed)
- `role`: String (enum: `['user', 'admin']`, default: `'user'`)
- `avatar`: String (URL or local path)
- `headline`: String (e.g., "Full Stack Engineer")
- `targetRole`: String
- `targetSalary`: Number
- `themePreference`: String (enum: `['light', 'dark']`, default: `'light'`)
- `emailNotifications`: Boolean (default: true)
- `createdAt`, `updatedAt`: Date timestamps

### 2. JobApplication (`jobapplications`)
- `_id`: ObjectId
- `userId`: ObjectId (ref: 'User', indexed, required)
- `company`: String (required, indexed)
- `title`: String (required, indexed)
- `description`: String
- `jobUrl`: String
- `salaryMin`: Number
- `salaryMax`: Number
- `currency`: String (default: 'USD')
- `location`: String (e.g. "Remote", "San Francisco, CA")
- `employmentType`: String (enum: `['full-time', 'part-time', 'contract', 'internship', 'freelance']`)
- `applicationSource`: String (enum: `['LinkedIn', 'Indeed', 'Company Website', 'Referral', 'Glassdoor', 'Other']`)
- `status`: String (enum: `['Saved', 'Applied', 'Assessment', 'Interviewing', 'Offered', 'Rejected', 'Withdrawn']`, indexed)
- `appliedDate`: Date
- `resumeId`: ObjectId (ref: 'Resume')
- `notes`: String
- `contactName`: String
- `contactEmail`: String
- `order`: Number (for Kanban drag & drop sorting)
- `createdAt`, `updatedAt`: Date timestamps

### 3. Resume (`resumes`)
- `_id`: ObjectId
- `userId`: ObjectId (ref: 'User', indexed, required)
- `filename`: String (original filename)
- `filePath`: String (storage path or cloud URL)
- `fileSize`: Number
- `mimeType`: String
- `rawText`: String
- `parsedData`: Object (contact, education, skills, experience, projects)
- `isPrimary`: Boolean (default: false)
- `createdAt`, `updatedAt`: Date timestamps

### 4. ResumeAnalysis (`resumeanalyses`)
- `_id`: ObjectId
- `userId`: ObjectId (ref: 'User', indexed, required)
- `resumeId`: ObjectId (ref: 'Resume', required)
- `overallScore`: Number (0 - 100)
- `atsScore`: Number (0 - 100)
- `contactScore`: Number
- `educationScore`: Number
- `skillsScore`: Number
- `experienceScore`: Number
- `missingSections`: Array of Strings
- `weakBulletPoints`: Array of Objects `{ original: String, critique: String, suggestion: String }`
- `detectedSkills`: Array of Strings
- `recommendations`: Array of Strings
- `createdAt`: Date timestamp

### 5. JobMatch (`jobmatches`)
- `_id`: ObjectId
- `userId`: ObjectId (ref: 'User', indexed, required)
- `resumeId`: ObjectId (ref: 'Resume', required)
- `jobId`: ObjectId (ref: 'JobApplication', optional)
- `jobTitle`: String
- `jobDescription`: String
- `overallMatchScore`: Number (0 - 100)
- `technicalSkillScore`: Number (0 - 100)
- `experienceScore`: Number (0 - 100)
- `matchedSkills`: Array of Strings
- `missingSkills`: Array of Strings
- `keywordGaps`: Array of Strings
- `explanation`: String
- `recommendations`: Array of Strings
- `createdAt`: Date timestamp

*(Additional schemas for ResumeVersion, CoverLetter, InterviewPreparation, MockInterview, Notification, Reminder, Document, CalendarEvent, EmailIntegration, UserActivity follow matching patterns with proper indexes and user references).*
