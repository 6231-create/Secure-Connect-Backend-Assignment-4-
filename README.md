# Lab 4: Secure Connect and Communication Platform

Backend application built with **Node.js**, **Express**, **MongoDB (Mongoose)**, **JWT**, **bcrypt**, **dotenv**, **EventEmitter**, and **Socket.IO**.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` (already created from `.env.example`):
   - `PORT=5000`
   - `MONGO_URI=mongodb://127.0.0.1:27017/secure_connect_lab4`
   - `JWT_SECRET=...`
   - `JWT_EXPIRES_IN=1d`
3. Make sure MongoDB is running, then start the server:
   ```bash
   node server.js
   ```

## API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/signup` — Register user (`username`, `email`, `password`, optional `role`: `user` | `admin`)
- `POST /api/auth/login` — Authenticate user, set `token` HTTP-only cookie, return JWT
- `POST /api/auth/logout` — Clear `token` cookie
- `GET /api/auth/me` — Protected profile route

### Protected & RBAC (`/api/protected`)
- `GET /api/protected/profile` — Accessible to authenticated `user` and `admin`
- `GET /api/protected/admin` — Restricted to `admin` role only

### Notes API (`/api/notes`, JWT required via `Cookie: token=...` or `Authorization: Bearer ...`)
- `POST /api/notes` — Create a note (`title`, `content`)
- `GET /api/notes` — List notes owned by the authenticated user
- `GET /api/notes/:id` — Get a single note (owner or `admin`)
- `PUT /api/notes/:id` / `PATCH /api/notes/:id` — Update a note (owner or `admin`)
- `DELETE /api/notes/:id` — Delete a note (owner or `admin`)
- `GET /api/notes/admin/all` — List all notes across users (`admin` only)

## Real-Time Chat (Socket.IO)
- Open `http://localhost:5000` in two browser tabs, or connect via a Socket.IO client.
- Events: `joinRoom` (`"general"`), `chatMessage` (`{ room, username, message }`).
