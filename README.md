# Event Management & Participant Registration Platform

A full-stack MERN event management platform that enables organizations to create and customize event pages, configure ticket tiers and dynamic registration forms, manage participants with atomic seat allocation, export registration data as CSV, and send confirmation emails.

## Key Features

- **Organization Authentication & Profile:** JWT-based organization registration, login, session persistence, and profile/branding settings (/settings).
- **Event Creation & Management:** Create, update, publish/close, or delete events with custom URL slugs, dates, mode (offline, online, hybrid), venue/meeting links, theme colors/fonts, and landing page sections.
- **Dynamic Registration & Ticket Tiers:** Configurable ticket categories with capacity tracking, sales windows, registration deadlines, and dynamic custom form fields on public event pages (/e/:slug).
- **Atomic Seat Reservation & Cancellation:** Uses MongoDB findOneAndUpdate with $expr and arrayFilters to prevent overselling under concurrent registrations and safely release seats upon cancellation.
- **Participant Management & CSV Export:** Search and filter registrations, cancel entries, and download participant records as CSV.
- **Automated Confirmation Emails:** Sends registration confirmation details with a unique Registration ID (REG-YYYY-XXXXXX) via Nodemailer.

## Tech Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, JSON Web Tokens (JWT), bcryptjs, Nodemailer
- **Database:** MongoDB

## Installation & Running Locally

### 1. Start the Backend Server

```bash
cd server
npm install
node server.js
```

### 2. Start the Frontend Dev Server

```bash
cd client
npm install
npm run dev
```

## API Overview

- POST /api/auth/register — Register a new organization
- POST /api/auth/login — Authenticate an organization and receive a JWT
- GET /api/auth/me — Get current authenticated organization profile
- PUT /api/auth/profile — Update organization profile details
- GET /api/events — List events for the authenticated organization
- POST /api/events — Create a new event
- GET /api/events/:id — Fetch event details by ID
- PUT /api/events/:id — Update event details, theme, sections, tickets, or form fields
- DELETE /api/events/:id — Delete an event and its registrations
- GET /api/events/:id/participants — List/filter event participants
- PATCH /api/events/:id/participants/:regId/cancel — Cancel a registration and release seat count
- GET /api/events/:id/participants/export — Export participants as a .csv file
- GET /api/public/events/:slug — Fetch public event data and ticket availability
- POST /api/public/events/:slug/register — Submit a participant registration
- GET /api/public/events/:slug/registration — Look up registration status by Registration ID or email
