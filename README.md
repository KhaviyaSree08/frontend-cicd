# Campus Ride Sharing Platform

A production-structured full-stack final-year project built with Next.js App Router, TypeScript, PostgreSQL, Prisma, Apollo GraphQL, Tailwind CSS, JWT authentication, and bcrypt password hashing.

## Setup

1. Copy `.env.example` to `.env` and set `DATABASE_URL` and `JWT_SECRET`.
2. Install dependencies:

```bash
npm install
```

3. Create database tables:

```bash
npx prisma migrate dev
```

4. Optional admin account:

```bash
npx prisma db seed
```

Default admin credentials are `admin@campus.edu` / `Admin@12345`. Override them with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

5. Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Features

- Student registration, login, logout, protected dashboard routes, and JWT cookie sessions.
- bcrypt password hashing and GraphQL context authentication.
- Ride creation, search, edit, cancellation, completion, and passenger request approval.
- Booking lifecycle with pending, approved, rejected, and completed states.
- Reviews restricted to passengers with completed rides, with dynamic driver ratings.
- Admin analytics, user blocking, and ride removal.
- Responsive Tailwind UI with navbar/sidebar, cards, tables, forms, loading states, errors, and empty states.

## Notes

- A student can act as a driver by creating rides.
- Set `COLLEGE_EMAIL_DOMAIN` in `.env` to enforce college email registration.
- PostgreSQL is the only persistence layer; no mock data is used.
