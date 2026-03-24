# 🍽️ QR Dine — Multi-Restaurant Ordering Platform

A QR-based restaurant ordering and payment platform built with React, Node.js, Express, and MongoDB.

## Quick Start

### Prerequisites
- **Node.js** 18+
- **MongoDB** (local or Atlas)
- **npm**

### Setup (One Command)

```bash
chmod +x setup.sh && ./setup.sh
```

This will install all dependencies, seed sample data, and show you starter credentials.

### Manual Start

**Terminal 1 — Server:**
```bash
cd server
npm install
node seed.js    # Seed sample data
npm run dev     # Starts on port 5000
```

**Terminal 2 — Client:**
```bash
cd client
npm install
npm run dev     # Starts on port 5173
```

### Access the App

| Page | URL | Credentials |
|------|-----|-------------|
| Super Admin | http://localhost:5173/admin/login | admin@platform.com / Admin@123456 |
| Restaurant Owner | http://localhost:5173/restaurant/login | brewhouse@test.com / Restaurant@123 |
| Customer Menu | http://localhost:5173/menu/{slug}?table=1 | No login needed |

## Architecture

```
├── client/          # React + Vite + Tailwind CSS
│   └── src/
│       ├── pages/       # Admin, Restaurant, Customer pages
│       ├── components/  # Shared and domain-specific components
│       ├── context/     # Cart state management
│       ├── hooks/       # Socket.io, orders hooks
│       ├── api/         # Centralized API calls
│       └── utils/       # Formatting utilities
│
├── server/          # Node.js + Express + MongoDB
│   ├── models/      # Mongoose schemas
│   ├── routes/      # API endpoints
│   ├── middleware/   # Auth, guards, rate limiting
│   ├── services/    # Email, payment, cloudinary, socket
│   └── webhooks/    # Stripe webhook handler
│
└── setup.sh         # One-click setup script
```

## Features

- **Super Admin Panel** — Manage restaurants, view analytics, platform settings
- **Restaurant Dashboard** — Menu management, table/QR management, live orders, analytics
- **Customer Menu** — Mobile-first QR landing page with cart, checkout, and payment
- **Real-time Orders** — Socket.io for instant order notifications
- **QR Code System** — Per-table QR with preview and PDF download
- **Payment Integration** — Stripe Connect ready (mock mode for development)
- **Email Receipts** — Branded HTML receipts via SendGrid (dev logging mode)

## Environment Variables

Copy `server/.env` and update with your actual keys for production:
- `MONGODB_URI` — MongoDB connection string
- `STRIPE_SECRET_KEY` — Stripe API key
- `CLOUDINARY_*` — Image storage credentials
- `SENDGRID_API_KEY` — Email delivery

## Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS v4, Framer Motion, Socket.io Client, Recharts, QRCode.react, jsPDF

**Backend:** Express, Mongoose, JWT, Socket.io, Stripe, Nodemailer, Cloudinary, Multer, Helmet, CORS
