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

## Output Screenshots
1. Signup & Login
<img width="1539" height="983" alt="Screenshot 2026-12-11 005217" src="https://github.com/user-attachments/assets/05a03912-619f-4a74-a737-7af09d298301" />
<img width="1480" height="970" alt="Screenshot 2026-12-11 004811" src="https://github.com/user-attachments/assets/9836fc10-492a-407e-9d98-92da80920012" />
<img width="1534" height="979" alt="Screenshot 2026-12-11 004704" src="https://github.com/user-attachments/assets/c9c80193-f336-4cf3-8afc-b5c445bc41c5" />
<img width="1467" height="942" alt="Screenshot 2026-12-11 004137" src="https://github.com/user-attachments/assets/dd2a5d97-f042-41c1-be3a-7c3357dc6b01" />
<img width="1481" height="984" alt="Screenshot 2026-12-11 004039" src="https://github.com/user-attachments/assets/9048fe21-aff9-4386-ba8d-e6e93b5dc2eb" />
2. Protected Notes API
<img width="1492" height="981" alt="Screenshot 2026-12-11 010356" src="https://github.com/user-attachments/assets/af1c2ad9-fa0f-4c70-8845-981125066608" />
<img width="1535" height="988" alt="Screenshot 2026-12-11 005807" src="https://github.com/user-attachments/assets/1b1ea706-6baf-48a7-938a-90013d750477" />
<img width="1502" height="942" alt="Screenshot 2026-12-11 005717" src="https://github.com/user-attachments/assets/e3dd4fb2-39ab-4e00-ba0d-1ee3b7aa3d76" />
<img width="1494" height="955" alt="Screenshot 2026-12-11 005631" src="https://github.com/user-attachments/assets/6ef3c327-6245-40b2-b74a-eb51cfd06f7a" />
3. Real-Time Chat (Socket.IO)
<img width="1908" height="1013" alt="Screenshot 2026-12-11 010610" src="https://github.com/user-attachments/assets/edfed474-7a2a-4cf7-ba34-d1e519bdf666" />
 
   

