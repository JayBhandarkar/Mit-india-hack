# 🤖 AI Assistant Workspace Rules & Memory System

Whenever you work in this workspace, you MUST follow these guidelines:

1. **Check Memory & Context First:**
   Always inspect [`memory.md`](file:///Users/samarth/PROJECTS/major/memory.md), [`prd.md`](file:///Users/samarth/PROJECTS/major/prd.md), and [`hackathon_strategy.md`](file:///Users/samarth/PROJECTS/major/hackathon_strategy.md) before starting work or generating code.

2. **Strict UI Design Rules:**
   - **Enforce Light Theme ONLY:** Never create dark or cyberpunk themes. Use porcelain backgrounds (`#F8FAFC`), white cards (`#FFFFFF`), soft shadows, and indigo accents (`#4F46E5`).
   - Ensure high visual hierarchy, clean typography, and friendly pastel badges.

3. **Full-Stack Authenticity Rules:**
   - Always connect frontend UI to real Express backend endpoints (`/api/process`, `/api/records`).
   - Use Supabase Cloud PostgreSQL for database persistence.
   - Use Google Gemini API (`@google/genai`) for real-time AI processing.

4. **Complete Workflow Integration:**
   - Never leave un-wired placeholder buttons. Every button must trigger client-side view routing, modal popups, API calls, or toast notifications.
