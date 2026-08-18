# African Ideas Support App

Centralized customer support platform and WhatsApp Business management system for **African Ideas**, combining a full-featured REST API backend, real-time WebSocket event layer, and a React + Vite + Tailwind CSS dashboard in **one unified web application**.

---

## Key Features

- **Executive KPI Dashboard**: Live tracking of 128+ conversations, 36 open chats, 24 resolved today, average response time (2m 45s), CSAT score (4.8/5.0), volume area charts, and team workload.
- **3-Column Conversation Inbox**:
  - Filter by status (`New`, `Open`, `Pending`, `Resolved`, `Escalated`) and search.
  - WhatsApp chat message thread with customer bubbles, agent bubbles, internal team notes, image media attachments, delivery checkmarks, and template expansion.
  - Message composer with `/` quick reply auto-complete, WhatsApp template selector, and private internal note toggle.
  - Customer sidebar with profile, tags, assigned agent selector, priority setter, and escalation into support tickets.
- **Support Tickets & SLA Engine**: Issue tracking with automated response/resolution SLA countdowns, priority levels (`Urgent`, `High`, `Medium`, `Low`), and breach alerts.
- **Customer Contacts Directory**: Full CRM with interaction history, company info, and direct WhatsApp chat launch.
- **Quick Reply Templates**: Shortcuts (`/greet`, `/billing_help`, `/tech_escalate`) with dynamic variable substitution (`{{customer_name}}`, `{{agent_name}}`, `{{company_name}}`, `{{ticket_number}}`, `{{date}}`).
- **Broadcast Campaigns**: Bulk template messaging with recipient counts and real-time delivery funnels (Sent, Delivered, Read, Failed).
- **Analytics & SLA Reports**: Resolution time distributions, WhatsApp delivery health metrics, and agent performance leaderboards.
- **Support Team & RBAC**: Real-time status toggling (`Online`, `Away`, `Busy`, `Offline`), role switcher (`Super Admin`, `Support Manager`, `Support Agent`, `Viewer`).
- **System Audit & Activity Log**: Chronological audit trail of all assignments, note creations, escalations, and status updates.
- **WhatsApp Cloud API & Inbound Simulator**:
  - Meta Webhook endpoint (`/api/v1/whatsapp/webhook`) with `hub.verify_token` verification.
  - **Interactive WhatsApp Simulator Sandbox**: Test incoming WhatsApp customer messages and media payloads in real time with live UI pushes.

---

## Quick Start (Single Command)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Unified App (Frontend + Backend concurrently)
```bash
npm run dev
```

- **Frontend Client (Vite)**: [http://localhost:5173](http://localhost:5173)
- **Backend API & WebSockets**: [http://localhost:3001/api/v1](http://localhost:3001/api/v1)
- **WhatsApp Webhook Endpoint**: `http://localhost:3001/api/v1/whatsapp/webhook`

### 3. Production Build & Run
```bash
npm run build
npm start
```
Runs the unified Node.js server on port 3001 serving both the REST API, WebSockets, and the built React frontend application.

---

## Project Structure

```
Support Team app/
├── server/                     # Backend API & Realtime Services
│   ├── index.ts                # Express server + WebSocket initialization
│   ├── config/database.ts      # Persistent data store & African Ideas seeds
│   ├── services/
│   │   ├── assignment.service.ts   # Auto-routing (Least active, Round robin)
│   │   ├── sla.service.ts          # SLA breach calculations & monitor
│   │   ├── audit.service.ts        # Activity logs recording
│   │   └── whatsapp.service.ts     # Meta Cloud API & incoming parser
│   ├── routes/                     # REST API route handlers
│   └── websocket/                  # Socket hub for live updates
├── src/                        # Frontend React Application
│   ├── components/
│   │   ├── layout/             # Sidebar, Topbar, AppLayout
│   │   ├── common/             # Badge, Modal, UI helpers
│   │   └── integrations/       # WhatsApp Inbound Simulator
│   ├── pages/                  # Dashboard, Conversations, Contacts,
│   │                           # Tickets, QuickReplies, Broadcasts,
│   │                           # Analytics, Team, ActivityLog, Integrations, Settings
│   ├── context/                # AuthContext (RBAC), SocketContext, ToastContext
│   ├── services/api.ts         # Typed API client
│   └── types/                  # TypeScript interface definitions
├── package.json
└── vite.config.ts
```
