# StudyRepo - Full-Stack Study Platform

StudyRepo is a full-stack study platform designed to help students organise their learning, manage study materials, and track their progress in one place.

The application combines study organisation tools with progress tracking and scheduling features.

## Features

### Organisation
- **Subject Repositories:** Create repositories (repos) for each subject, containing all study materials for that subject.
- **Nested Folders:** Create nested folders to organise resources within a repo.
- **Document Management:** Upload and manage documents through repos.

### Study tools
- **Rich-text notes:** Write and manage notes using a rich-text editor.
- **Flashcards:** Create flashcards to support revision.
- **Study Goals:** Create study goals with a goal type and a timeframe.
- **Events and Scheduling:** Create events on a schedule, with custom tags.

### Progress
- **Progress Tracking:** Study sessions, streaks, and daily missions are tracked and stored.
- **Experience System:** Earn experience (XP) after reviewing resources, completing daily missions, and spending time studying.
- **Dashboard:** View progress through a weekly chart, plus current streak, total time studied, and time studied today. Also see recent repos, recently uploaded documents, study goals, daily missions, and upcoming schedule items.

### Authentication
- **Authentication and Validation:** JWT cookie-based authentication, password hashing, request validation, and rate limiting.

## Screenshots

### Home Page
![StudyRepo - Home Page](screenshots/homePage.png)
![StudyRepo Home Page](screenshots/homePage2.png)

### StudyRepos Page
![StudyRepo - StudyRepos Page](screenshots/studyReposPage.png)

### StudyRepo Page
![StudyRepo - StudyRepo Page](screenshots/studyRepoPage.png)
![StudyRepo - StudyRepo Page](screenshots/studyRepoPage2.png)
![StudyRepo - Nested Folder Page](screenshots/studyRepoPage3.png)

### Document Viewer Page
![StudyRepo - Document Viewer Page](screenshots/documentViewerPage.png)

### Note Editor Page
![StudyRepo - Note Editor Page](screenshots/noteEditorPage.png)

### Schedule Page
![StudyRepo - Schedule Page](screenshots/schedulePage.png)

### Study Goals Page
![StudyRepo - Study Goals Page](screenshots/studyGoalsPage.png)

### Add/Create Pages
![StudyRepo - Create StudyRepo Page](screenshots/createStudyRepoPage.png)
![StudyRepo - Add Document Page](screenshots/addDocumentPage.png)
![StudyRepo - Create Goal Page](screenshots/createGoalPage.png)

## Tech Stack

### Frontend
- JavaScript
- Vite
- TipTap
- FullCalendar
- Chart.js

### Backend
- Node.js
- Express.js
- REST APIs
- JWT cookie-based authentication
- bcrypt password hashing
- Zod validation
- Rate limiting

### Database and Storage
- PostgreSQL
- Cloudflare R2 for document storage

## Project Structure

The project is split into frontend and backend directories.

```text
StudyRepo/
    frontend/
    backend/
    migrations/
    screenshots/
    README.md
```

## Getting Started

### Prerequisites
Before running StudyRepo locally, ensure you have:
- Node.js and npm installed
- Access to a PostgreSQL database
- Cloudflare R2 credentials and configuration, if required for file uploads

### Installation
1. Clone the repository:
```
git clone https://github.com/MohammedAbidur00/StudyRepo.git
cd StudyRepo
```
2. Install the project dependencies:
```
npm install
```
3. Create a `.env` file in the `backend` directory and add the following variables:
```env
# Authentication
JWT_SECRET=

# PostgreSQL Database
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=

# Cloudflare R2 Storage
R2_ACCOUNT_ID=
R2_ACCESS_KEY=
R2_SECRET_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_URL=

# Application Configuration
CLIENT_URL=http://localhost:5500
PORT=3000

# Email (optional — email verification is coming soon)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
MAIL_FROM=
```
4. Apply database migrations:
```
npm run migrate:up
```
5. Start the frontend:
```
npm run dev
```
6. In a separate terminal, start the backend server in development mode:
```
npm run server:dev
```
7. Open [http://localhost:5500](http://localhost:5500) in the browser.

## Security Considerations

The application uses JWT cookie-based authentication, bcrypt password hashing, Zod validation, and rate limiting for authentication and request handling.

## Project Status

StudyRepo is an ongoing personal software development project. The source code is available in this repository; a public live demo is not currently available.

Email verification via SMTP is planned and not fully implemented yet. The optional SMTP variables above can be left blank for local use.

## Author

**Mohammed Abidur Rahman**

- GitHub: [MohammedAbidur00](https://github.com/MohammedAbidur00)
