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
- Full authentication system (login/register/logout/refresh)
- Dashboard with real-time stats
- Conversations page with search, message history, admin replies
- Knowledge base editor with categories
- Appointments management with calendar
- Settings page with business info
- AI integration using Claude for auto-responses
- Mock webhook endpoints for WhatsApp/Instagram
- Dark theme with purple accents (per user preference)

## Mock Integrations (To Be Connected)
- WhatsApp via Twilio (webhook ready at /api/webhook/whatsapp)
- Instagram via Meta API (webhook ready at /api/webhook/instagram)
- Google Calendar (mock slots endpoint at /api/calendar/slots)

## Prioritized Backlog
### P0 (Critical)
- [x] Core authentication
- [x] Dashboard
- [x] Conversations
- [x] Appointments
- [x] Knowledge Base

### P1 (Important)
- [ ] Real Twilio WhatsApp integration
- [ ] Real Meta Instagram integration
- [ ] Real Google Calendar integration
- [ ] Automated reminder notifications

### P2 (Nice to Have)
- [ ] Analytics dashboard with charts
- [ ] Export conversations to CSV
- [ ] Multi-user admin roles
- [ ] Email notifications for handoffs
- [ ] Customer satisfaction ratings

## Next Tasks
1. Connect real Twilio API for WhatsApp
2. Connect real Meta API for Instagram
3. Connect Google Calendar OAuth
4. Implement cron job for appointment reminders
5. Add analytics charts to dashboard
