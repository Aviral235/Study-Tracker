Here is a detailed prompt you can copy and paste into Claude to generate your project report. 

Replace the `[Insert...]` bracketed texts with your code or specific details, or if you are using an IDE extension like Claude Dev / Cline, you can just give it this prompt and it will read your file system automatically.

***

**Copy the prompt below:**

```markdown
# Role and Context
You are an expert Technical Writer and Software Architect. I need you to generate a detailed "Project Documentation Report" for my web application.

The project is a "Study Tracker" / "Learning Analytics Dashboard" built using the MEAN stack (MongoDB, Express.js, Node.js) with standard HTML/JS on the frontend. The system includes features like a Resource Library, Planner vault, and study tracking.

# Task
Generate a comprehensive, professionally formatted project report that strictly adheres to the "Documentation Requirements" listed below. The report should be written in Markdown format. Where diagrams are required, please use Mermaid.js syntax so they render automatically. 

For placeholders like "Screenshots", provide clear markdown image placeholders and descriptions of what I should screenshot.

---
# Documentation Requirements

### 1. Problem Statement
Write a clear, multi-paragraph section explaining the core problem that a "Study Tracker" solves. Emphasize why managing academic resources, tracking study times, preventing data leakage between multi-tenants, and organizing subjects/topics dynamically is necessary for students. 

### 2. System Architecture
Describe the complete full-stack architecture:
- **Frontend**: HTML5, Vanilla JavaScript, CSS (Glassmorphism, futuristic UI). Explain how the views (`public/views/`) and controllers (`public/controllers/`) handle client-side rendering and logic.
- **Backend**: Node.js and Express.js REST API. Explain the role of routing (`routes/`) and controller logic (`controllers/`).
- **Database**: MongoDB hosted locally or via Atlas, structured using Mongoose ORM (`models/`). 
Explain how these three layers interact (e.g., Frontend sends JWT-authenticated fetch requests to Express endpoints, which execute business logic and Query MongoDB via Mongoose, returning JSON to the client).

### 3. URI Design/User flow Diagram
- List the main frontend navigational routes and describe how the user moves through the system (e.g., Login -> Dashboard -> Library/Planner/Analytics).
- Generate a comprehensive **Flow Diagram** using Mermaid.js (`mermaid` code block) showing the User Interaction flow from login to accessing a course, viewing topics, and tracking time.

### 4. Database Design
- Describe the database schema based on the following models: `User`, `Course`, `Topic`, `Asset`, and `Track`.
- Explain how they relate to each other (e.g., one User has many Courses, Course has many Topics, User has Tracks). 
- Generate an **ER (Entity-Relationship) Diagram** using Mermaid.js (`mermaid` code block) illustrating these models, their fields, and relationships. 

### 5. REST API Endpoints
List the primary API routes used in the system, organized by resource. For each, describe the HTTP Method, Route path, and what it does. 
Please cover the following domains based on standard REST principles:
- `/api/auth` (Register, Login)
- `/api/courses` (CRUD for courses)
- `/api/topics` (CRUD for syllabus topics)
- `/api/tracks` (Study time tracking and analytics)
- `/api/assets` / `/api/library` (Managing files, links, and PDFs)

### 6. Screenshots
Create a structured section for visual evidence. Provide formatted Markdown image placeholders (e.g., `![Login Page Screenshot](./images/login.png)`) accompanied by a 1-sentence caption explaining the feature shown. Include placeholders for:
- Futuristic User Login/Register screen
- Main Dashboard with Glassmorphism UI
- Course/Syllabus Planner View 
- Resource Library PDF Preview Modal
- Analytics/Tracking Dashboard

### 7. Conclusion
Write a strong conclusion summarizing the core functionality of the Learning Analytics Dashboard. Highlight its primary benefits: centralizing academic resources, ensuring secure multi-tenant data isolation, providing clear visual analytics for study habits, and delivering a premium, engaging user experience.

---
# Provided Context
Below are the schema models and routes for the project to help you write exact details for the DB Design and API Endpoints. 

**Database Models:**
[Insert contents of your models folder: User.js, Course.js, Topic.js, Asset.js, Track.js]

**Routes:**
[Insert contents of your routes folder, or just standard CRUD descriptions if you prefer Claude to infer them]

Please begin writing the report.
```
