
# Multi-Tenant Booking & Scheduling SaaS

High-performance appointment scheduling system for clinics, beauty salons, and online education centers.

## Features

- 🗓️ **Dynamic Calendar Interface** - FullCalendar-based staff scheduling
- 📅 **Booking Flow Widget** - No-registration customer booking
- 👥 **Staff Management Portal** - Personal dashboard for employees
- 🔒 **Time-Slot Overlap Algorithm** - Prevents double-booking
- 🔔 **Notification Engine** - Telegram + SMS reminders
- 🏢 **Multi-Tenant Architecture** - Row-level isolation

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + Tailwind CSS + @fullcalendar |
| Backend | NestJS + Prisma ORM |
| Database | PostgreSQL |
| Cache/Queue | Redis + BullMQ |
| Notifications | Telegram Bot + Twilio SMS |

## Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 14+
- Redis 7+

### Backend Setup

```bash
cd server
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

### Frontend Setup

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### Docker Setup (Recommended)

```bash
docker-compose up -d
```

## Project Structure

```
booking-saas/
├── server/                 # NestJS Backend
│   ├── src/
│   │   ├── modules/
│   │   │   ├── tenant/    # Multi-tenant management
│   │   │   ├── staff/     # Staff schedules
│   │   │   ├── service/   # Service catalog
│   │   │   ├── appointment/# Booking management
│   │   │   └── notification/ # Telegram/SMS
│   │   ├── common/        # Shared utilities
│   │   └── prisma/        # Database client
│   └── prisma/
│       └── schema.prisma  # Database schema
│
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── booking/   # Booking widget
│   │   │   ├── calendar/  # FullCalendar
│   │   │   └── staff/     # Staff portal
│   │   ├── pages/
│   │   └── hooks/
│   └── public/
│
└── docker-compose.yml
```

## API Endpoints

### Public (No Auth Required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/:tenantId/services` | List services |
| GET | `/api/:tenantId/staff` | List staff |
| GET | `/api/:tenantId/availability` | Get available slots |
| POST | `/api/:tenantId/appointments` | Create booking |

### Staff Portal (JWT Required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/staff/me/schedule` | Get own schedule |
| PUT | `/api/staff/me/schedule` | Update schedule |
| GET | `/api/staff/me/appointments` | Get appointments |
| PATCH | `/api/appointments/:id/status` | Update status |

## Database Schema

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Tenant    │────▶│    Staff    │────▶│   Service   │
│  (Company)  │     │  (Employee) │     │  (Offerings)│
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       │                   │                   │
       │                   ▼                   │
       │            ┌─────────────┐            │
       └───────────▶│ Appointment │◀───────────┘
                    │  (Booking)  │
                    └─────────────┘
```

## Environment Variables

### Backend (.env)
```env
DATABASE_URL=postgresql://user:pass@localhost:5432/booking_saas
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
TELEGRAM_BOT_TOKEN=your-telegram-token
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE=+1234567890
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:3000/api
```

## License

MIT
