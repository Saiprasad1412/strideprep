# StridePrep – Full-Stack Interview Preparation Platform

Act as a senior full-stack developer, UI/UX designer, software architect and QA engineer. Use Codex to implement, test and deploy this project.

I am attaching my existing Stride-100 project. Review its complete source code, curriculum, questions, features and assets before starting development.

Transform it into a professional, production-ready, full-stack interview preparation platform called **StridePrep**.

## 1. Local Development Workspace

- Create a dedicated project folder at `D:\StridePrep`.
- Keep the entire new version inside this folder.
- Include frontend, backend, database configuration, documentation, tests and assets.
- Preserve the original Stride-100 project as a backup.
- Do not modify unrelated files or manually create project files on the C drive.
- Maintain proper Git version control throughout development.
- Do not merely generate code snippets. Implement the actual working application.

## 2. Technology Stack

Use a modern, scalable full-stack architecture:

- Frontend: React, TypeScript, Vite
- Styling: Tailwind CSS and reusable UI components
- Backend: Node.js and Express.js
- Database: PostgreSQL
- ORM: Prisma
- Authentication: Secure email/password authentication
- Charts: Recharts
- Testing: Vitest, Supertest and Playwright
- Version control: Git and GitHub
- Deployment: Vercel or Render, with a compatible hosted PostgreSQL database

Prefer free-tier services. Do not purchase any paid service without my approval.

## 3. Convert to a 90-Day Challenge

Convert the existing 100-day preparation plan into 90 active preparation days.

Preserve all existing 424 questions:

- DSA: 212 questions
- SQL: 212 questions

Maintain the existing difficulty distribution:

| Difficulty | DSA | SQL |
|---|---:|---:|
| Easy | 60 | 118 |
| Medium | 112 | 54 |
| Hard | 40 | 40 |

Requirements:

- Maintain concept-wise learning progression.
- Introduce difficult concepts through Easy and Medium questions before progressing to Hard questions.
- Apply this progression to all complex concepts, not just Graphs.
- Avoid scheduling more than one Hard question across DSA and SQL on the same day.
- Balance daily workloads.
- Verify question links, difficulty labels and duplicate entries.
- Preserve additional SQL challenges.
- Do not remove existing questions simply to fit the 90-day schedule.
- Provide practical estimated preparation times.

## 4. Preparation Curriculum

Include:

- Data Structures and Algorithms
- SQL
- Object-Oriented Programming
- Database Management Systems
- Operating Systems
- Computer Networks
- Git and GitHub fundamentals
- English and interview communication
- HR interview preparation
- Weekly Mock Interviews
- Smart Revision

Remove System Design and the dedicated Debugging Practice section.

## 5. Authentication and User Accounts

Implement:

- Registration
- Login and logout
- Secure password hashing
- Forgot and reset password functionality
- User profile
- Account settings
- Secure session management
- Account and progress isolation
- Optional Google authentication if it can be implemented securely without paid services

Each user must have an independent preparation schedule, progress, bookmarks, notes, mock interview history and preferences.

Users should be able to continue their preparation from different devices without losing progress.

## 6. Flexible Challenge Dates

Do not hardcode challenge dates.

Allow users to:

- Select their own starting date.
- Start immediately or on a future date.
- View their expected completion date.
- Pause and resume preparation.
- Schedule vacations and planned breaks.
- Customize their preparation calendar.
- Restart the challenge with explicit confirmation.

The challenge must contain 90 active preparation days, regardless of calendar duration.

Handle time zones correctly.

## 7. Intelligent Skip and Rescheduling System

Implement a fully functional scheduling engine.

When a user skips a day:

- Allow an optional reason.
- Preserve completed tasks.
- Move unfinished tasks to the next suitable preparation day.
- Automatically adjust future study dates.
- Extend the completion date appropriately.
- Preserve concept order and difficulty balance.
- Prevent duplicate or missing questions.
- Support multiple consecutive skipped days.
- Support undo skip.
- Handle partially completed days.
- Display a preview before confirming schedule changes.

Example: If a user skips five full preparation days, the completion date should normally extend by five days.

Never silently mark missed tasks as completed.

Weekly mock interviews should remain aligned with actual Sundays without creating excessive workloads or losing scheduled preparation tasks.

## 8. Professional User Dashboard

Completely redesign the existing progress dashboard. The current progress interface is not sufficiently polished.

Build a meaningful dashboard with:

- Today's preparation tasks
- Current challenge day
- Overall completion percentage
- DSA and SQL progress
- Core subject progress
- Difficulty-wise completion
- Current and longest streak
- Weekly performance
- Upcoming revision tasks
- Mock interview performance
- Interactive preparation calendar
- Activity heatmap
- Subject-wise strengths and weaknesses
- Expected completion date
- Remaining workload

Use real database-backed user data instead of hardcoded statistics.

Provide meaningful empty states for new users.

## 9. Advanced Weekly Mock Interview System

This must be a major feature of the platform, not a placeholder.

Create at least 14 quality mock interview sets covering:

- DSA problem solving
- SQL queries
- OOPs
- DBMS
- Operating Systems
- Computer Networks
- Git
- Technical communication
- HR questions

Implement:

- Timed mock interviews
- Interview instructions
- Topic-based question selection
- Difficulty progression
- Question navigation
- Answer submission
- Automatic saving
- Previous interview history
- Performance comparison
- Detailed scorecards
- Answer explanations
- Topic-wise feedback
- Personalized improvement recommendations
- Retake functionality
- Follow-up questions based on supported answer patterns
- Revision tasks generated from weak areas

Support multiple interview modes:

1. Technical Interview
2. Coding Interview
3. SQL Interview
4. Core Subjects Interview
5. HR Interview
6. Full Placement Mock Interview

Where feasible, implement safe, isolated coding and SQL evaluation.

Never execute arbitrary user-submitted code directly on the application server.

Use deterministic grading for objectively verifiable answers. For subjective answers, provide reference answers, transparent rubrics and self-assessment functionality.

Do not generate fake AI feedback or arbitrary scores.

Any AI-powered interview functionality requiring an external API should remain optional and must not require paid services for the core application to work.

## 10. Advanced Smart Revision System

Implement a functional spaced-repetition revision engine.

Use configurable revision intervals such as:

- 1 day
- 3 days
- 7 days
- 14 days
- 30 days

Include:

- Automatic revision scheduling
- Weak-topic identification
- Mistake notebook
- Concept flashcards
- Bookmarked questions
- Confidence ratings
- Revision history
- Overdue revision tracking
- Personalized weekly revision plans
- Revision recommendations based on mock interview results

Allow users to classify their understanding as:

- Again
- Hard
- Good
- Easy

Adjust future revision intervals based on these responses.

Make revision workloads manageable and avoid interfering with the main challenge schedule.

## 11. Question Practice Experience

Build dedicated DSA and SQL practice interfaces.

Include:

- Search and filters
- Topic-wise question organization
- Difficulty filters
- Completion tracking
- Bookmarks
- Personal notes
- Attempt history
- External practice links
- Revision flags
- Problem-solving status
- Reference solutions where legally permitted

Provide useful status options:

- Not Started
- In Progress
- Solved
- Needs Revision

Preserve existing question sources and respect their content licenses.

## 12. UI/UX and Branding

The website must look like a premium personal portfolio project that impresses recruiters and interviewers.

Create original branding for StridePrep.

Design requirements:

- Modern SaaS-style interface
- Professional landing page
- Premium dashboard
- Clean typography
- Consistent spacing
- Refined color palette
- Professional icons
- Subtle animations
- Responsive desktop, tablet and mobile layouts
- Accessible components
- Smooth navigation
- Loading skeletons
- Useful empty states
- Clear success and error messages

Implement both Light and Dark themes.

- Respect the device theme by default.
- Allow manual theme switching.
- Persist theme preferences.
- Ensure charts and all components work correctly in both themes.

Avoid excessive gradients, unnecessary animations and generic template-like designs.

The application should look like a real, polished product rather than a basic student project.

## 13. Website Pages

Create all necessary functional pages:

- Landing Page
- Login
- Register
- Onboarding
- Dashboard
- My Day
- DSA Practice
- SQL Practice
- Core Fundamentals
- Mock Interviews
- Mock Interview Results
- Smart Revision
- Flashcards
- Mistake Notebook
- Bookmarks
- Preparation Calendar
- Progress Analytics
- Profile
- Settings
- About
- Privacy Policy
- 404 Page

## 14. Database Architecture

Design a normalized database schema covering:

- Users
- User preferences
- Questions
- Subjects
- Topics
- Challenge schedules
- Daily tasks
- Question attempts
- Completion records
- Skipped days
- Planned breaks
- Bookmarks
- Personal notes
- Mock interviews
- Mock interview questions
- Interview attempts
- Interview results
- Revision schedules
- Revision history
- Flashcards
- Activity records

Include database migrations, curriculum seed scripts, indexes, constraints and appropriate relationships.

Implement secure authorization for all user-specific data.

Preserve compatibility with existing progress backups where feasible.

## 15. Backend and Security

Implement a properly structured REST API.

Include:

- Input validation
- Authentication middleware
- Authorization
- Centralized error handling
- Rate limiting
- Secure password storage
- Secure cookie or token handling
- Appropriate CORS and CSRF protections
- Environment variable management
- Database transaction handling
- Health-check endpoint
- API documentation

Never expose passwords, API keys, database credentials or personal progress information.

Provide a `.env.example` file without real secrets.

## 16. Performance Optimization

Prioritize functionality and curriculum quality while maintaining a polished interface.

Optimize:

- Initial page loading
- Database queries
- API response times
- Frontend bundle size
- Mobile responsiveness
- Chart rendering
- Large question lists
- Unnecessary component re-rendering

Use lazy loading, pagination and appropriate caching where beneficial.

## 17. Testing and Quality Assurance

Do not declare the project complete without meaningful testing.

Test:

- All 90 active preparation days
- Preservation of all 424 questions
- Difficulty distribution
- Concept progression
- Daily Hard-question limits
- Registration and login
- Cross-device progress synchronization
- User data isolation
- Flexible starting dates
- Multiple skipped days
- Partial completion
- Pause and resume
- Undo skip
- Sunday mock scheduling
- Mock interview grading
- Smart revision scheduling
- Database persistence
- Light and Dark themes
- Responsive layouts
- Error handling
- Production builds

Use Playwright or an available browser to inspect the actual application visually.

Fix discovered bugs before final delivery.

## 18. GitHub Portfolio Preparation

Create a GitHub repository named `strideprep`, or reuse the correct existing repository if one already exists.

Push the complete tested source code.

Include:

- Professional README
- Project description
- Feature documentation
- Architecture diagram
- Database schema diagram
- Technology stack
- Installation instructions
- Environment configuration
- API documentation
- Screenshots
- Testing instructions
- Deployment instructions
- Known limitations

Use meaningful Git commits.

Do not commit secrets, personal user data, unnecessary backups or generated dependency folders.

## 19. Deployment

Deploy the complete full-stack application using suitable free-tier services.

Preferred options:

- Frontend: Vercel
- Backend: Render
- Database: Compatible hosted PostgreSQL service

Alternatively, use another suitable deployment architecture if it is more reliable and remains within the approved budget.

Configure production environment variables, database migrations, seed data and secure frontend-backend communication.

Verify that authentication, database persistence, scheduling, mocks and revision work on the deployed application.

Do not provide a deployment URL until the deployment actually succeeds.

## 20. Live Preview and Final Handover

After implementation:

1. Start the application locally.
2. Open it in the browser.
3. Show me the actual interactive preview.
4. Demonstrate the landing page and dashboard.
5. Demonstrate Light and Dark themes.
6. Demonstrate flexible dates and skip-day rescheduling.
7. Demonstrate mock interviews and smart revision.
8. Push the tested code to GitHub.
9. Deploy the application.
10. Verify the production website.

Provide a final report containing:

- Local project folder path
- GitHub repository URL
- Live website URL
- Screenshots
- Completed features
- Test results
- Database and deployment architecture
- Remaining limitations
- Local startup instructions

## 21. Execution Instructions

Continue through actual implementation, testing, GitHub integration and deployment.

Do not stop after generating a plan or basic prototype.

Do not unnecessarily ask for confirmation at every stage.

Ask me only when authentication, permissions, paid resources or significant architectural decisions genuinely require my involvement.

Maintain a progress document inside the project folder so development can resume from the exact stopping point if interrupted.

Never claim a feature is completed unless it has actually been implemented and verified.

The final goal is a fully functional, modern, portfolio-quality interview preparation platform that I can confidently demonstrate to recruiters and interviewers.