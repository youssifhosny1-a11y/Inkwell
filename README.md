# Inkwell

A simple class blog with user accounts, posts, image uploads, comments, and likes. The backend uses Express 5, PostgreSQL, and Drizzle ORM; the browser pages are served from `pages/`.

## Requirements

- Node.js 20 or newer
- PostgreSQL

## Setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a local `.env` file based on `.env.example` and set `DATABASE_URL`.
3. Apply the database migrations:

   ```sh
   npm run db:migrate
   ```

4. Start the server:

   ```sh
   npm run dev
   ```

Open `http://localhost:3000`.

## Useful commands

- `npm start` — run the server
- `npm run dev` — run the server for local development
- `npm run db:generate` — generate a migration after changing `db/schema.js`
- `npm run db:migrate` — apply pending migrations

Uploaded images are stored in `uploads/`. The `.env` file and uploaded files are excluded from Git.

See [ROUTES.md](./ROUTES.md) for the API reference.
