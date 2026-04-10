# Concierge AI - Product Requirements Document

## Original Problem Statement
Build an AI-powered business concierge system called "Concierge AI" with:
- WhatsApp & Instagram integration (MOCKED)
- Smart booking system with calendar slots
- Appointment reminders (24h and 1h before)
- FAQ handling from customizable knowledge base
- Human handoff for complex queries

## Architecture
- **Backend**: FastAPI (Python) with async MongoDB (Motor)
- **Frontend**: React with Shadcn UI components
- **Database**: MongoDB
- **AI**: Claude Sonnet 4.5 via Emergent LLM key
- **Auth**: JWT-based with httpOnly cookies

## User Personas
1. **Business Admin**: Views dashboard, manages conversations, edits knowledge base, handles appointments
2. **Customers**: Interact via WhatsApp/Instagram (mock webhooks)

## Core Requirements
- [x] JWT Authentication with admin seeding
- [x] Dashboard with stats overview
- [x] Auto-reply toggle
- [x] Conversations management with 2-column view
- [x] Knowledge base CRUD
- [x] Appointments CRUD with calendar
- [x] Business settings management
- [x] Human handoff flagging

## What's Been Implemented (January 2026)

### Initial MVP
- Full authentication system (login/register/logout/refresh)
- Dashboard with real-time stats
- Conversations page with search, message history, admin replies
- Knowledge base editor with categories
- Appointments management with calendar
- Settings page with business info
- AI integration using Claude for auto-responses
- Mock webhook endpoints for WhatsApp/Instagram
- Dark theme with purple accents

### Improvements (Phase 2)
- **Dashboard**: Added recent conversations panel with handoff indicators
- **Dashboard**: Added upcoming appointments preview
- **Conversations**: AI Response Simulator to test AI before deployment
- **Conversations**: Filter by handoff status (All/Handoff/Active)
- **Knowledge Base**: Import/Export functionality for FAQ entries
- **Settings**: AI Connection Test button
- **UX**: Toast notifications for all user actions
- **Backend**: Reminders endpoint for pending 24h/1h reminders
- **Backend**: AI test endpoint for connection verification

## Mock Integrations (Ready for Real APIs)
- WhatsApp via Twilio (webhook at /api/webhook/whatsapp)
- Instagram via Meta API (webhook at /api/webhook/instagram)
- Google Calendar (mock slots at /api/calendar/slots)

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/refresh

### Conversations
- GET /api/conversations
- GET /api/conversations/{id}
- POST /api/conversations/{id}/messages
- PUT /api/conversations/{id}/handoff

### Appointments
- GET /api/appointments
- POST /api/appointments
- PUT /api/appointments/{id}/status
- DELETE /api/appointments/{id}

### Knowledge Base
- GET /api/knowledge-base
- POST /api/knowledge-base
- PUT /api/knowledge-base/{id}
- DELETE /api/knowledge-base/{id}

### Settings
- GET /api/settings
- PUT /api/settings

### Utilities
- GET /api/dashboard/stats
- GET /api/calendar/slots
- GET /api/reminders/pending
- POST /api/reminders/send/{id}
- POST /api/ai/test
- POST /api/webhook/whatsapp
- POST /api/webhook/instagram

## Prioritized Backlog

### P0 (Completed)
- [x] Core authentication
- [x] Dashboard with stats
- [x] Conversations management
- [x] Appointments CRUD
- [x] Knowledge Base CRUD
- [x] AI integration
- [x] AI test simulator

### P1 (Important - Requires API Keys)
- [ ] Real Twilio WhatsApp integration
- [ ] Real Meta Instagram integration
- [ ] Real Google Calendar OAuth
- [ ] Automated reminder cron job

### P2 (Nice to Have)
- [ ] Analytics dashboard with charts
- [ ] Export conversations to CSV
- [ ] Multi-user admin roles
- [ ] Email notifications for handoffs
- [ ] Customer satisfaction ratings
- [ ] Appointment booking via AI chat

## Test Credentials
- Admin Email: admin@concierge.ai
- Admin Password: admin123
