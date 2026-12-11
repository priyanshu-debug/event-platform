# Event Management & Participant Registration Platform

A full-stack MERN event management platform that enables organizations to create and customize event pages, configure ticket tiers and dynamic registration forms, manage participants with atomic seat allocation, export registration data as CSV, and send confirmation emails.

## Key Features

- **Organization Authentication & Profile:** JWT-based organization registration, login, session persistence, and profile/branding settings (`/settings`).
- **Event Creation & Management:** Create, update, publish/close, or delete events with custom URL slugs, dates, mode (`offline`, `online`, `hybrid`), venue/meeting links, theme colors/fonts, and landing page sections.
- **Dynamic Registration & Ticket Tiers:** Configurable ticket categories with capacity tracking, sales windows, registration deadlines, and dynamic custom form fields on public event pages (`/e/:slug`).
- **Atomic Seat Reservation & Cancellation:** Uses MongoDB `findOneAndUpdate` with `$expr` and `arrayFilters` to prevent overselling under concurrent registrations and safely release seats upon cancellation.
- **Participant Management & CSV Export:** Search and filter registrations, cancel entries, and download participant records as CSV.
- **Automated Confirmation Emails:** Sends registration confirmation details with a unique Registration ID (`REG-YYYY-XXXXXX`) via Nodemailer.

## Tech Stack

- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, JSON Web Tokens (JWT), bcryptjs, Nodemailer
- **Database:** MongoDB

## Project Structure

```text
event-platform/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── server.js
└── README.md