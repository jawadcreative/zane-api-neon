# Zane Shop API

REST API for the [Zane Shop](https://github.com/jawadcreative/zane-shop) storefront. It handles product and category browsing, customer authentication, orders, and admin-only product and order management.

## Tech stack

- Node.js + Express 5
- PostgreSQL (Neon) + Prisma 7
- JWT in HTTP-only cookies, bcrypt for passwords
- Zod validation, rate limiting, Helmet, CORS

## Prerequisites

- Node.js 22.12.0 or newer
- npm
- A PostgreSQL database on [Neon](https://neon.tech) (the app uses the Neon adapter)

## Setup

1. Clone the repo and install dependencies:

   ```bash
   git clone https://github.com/jawadcreative/zane-api-neon.git
   cd zane-api-neon
   npm install
   ```

2. Create your `.env` from the example file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell: `Copy-Item .env.example .env`

3. Open `.env` and replace the placeholder values (see the table below).

4. Create the database tables:

   ```bash
   npx prisma migrate deploy
   ```

5. Start the server:

   ```bash
   npm run dev
   ```

The API is now running at `http://localhost:3000/api`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Connection string used by the running app |
| `DIRECT_URL` | Yes | Direct connection string used by Prisma for migrations |
| `JWT_SECRET` | Yes | Long random string used to sign and verify tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime. Default: `7d` |
| `PORT` | No | Server port. Default: `3000` |
| `NODE_ENV` | No | `development` or `production` |
| `FRONTEND_URL` | No | An extra origin allowed by CORS. `http://localhost:3001` and `https://zane-shop.vercel.app` are always allowed |
| `ADMIN_EMAIL` | For admin seed | Email of the admin account |
| `ADMIN_PASSWORD` | For admin seed | Password of the admin account, at least 8 characters |

Never commit your `.env` file or put real values in this README.

## Seeding

### Admin user

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run:

```bash
npm run seed:admin
```

This creates the admin account, or promotes an existing account with that email to `ADMIN` and resets its password.

### Products

The product seed copies products from **another running Zane API that already has data**. It won't work against your own local server while your database is empty.

```bash
API_URL="https://<deployed-zane-api>/api" npx prisma db seed
```

On Windows PowerShell:

```powershell
$env:API_URL="https://<deployed-zane-api>/api"
npx prisma db seed
```

> **Warning:** this deletes the existing products in your database before inserting the new ones. Do not run it against production.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm start` | Start with Node.js |
| `npm run seed:admin` | Create or update the admin user |
| `npm run vercel-build` | Generate the Prisma client for a Vercel build |

## Project structure

```text
index.js          # App entry point
db.js             # Prisma client + Neon adapter
routes/           # Route definitions
controller/       # Request handlers and business logic
middleware/       # Auth, admin check, validation, rate limiting, errors
schemas/          # Zod schemas
prisma/           # Schema, migrations, seed scripts
docs/API.md       # Endpoint reference
postman/          # Postman collection
```

## API documentation

See [docs/API.md](./docs/API.md) for endpoints, authentication requirements, and request/response examples.