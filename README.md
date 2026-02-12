# IoT Exam System — Documentation

## Table of Contents
- [API Documentation](#api-documentation)
- [MQTT Topic Structure](#mqtt-topic-structure)
- [Database Schema](#database-schema)
- [Deployment Instructions](#deployment-instructions)
- [Environment Variables](#environment-variables)

---

## API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require header: `Authorization: Bearer <jwt_token>`

### Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/auth/register` | Public (first user) | Register new admin |
| POST | `/auth/login` | Public | Login & get JWT token |
| GET | `/auth/me` | Protected | Get current user info |

**POST /auth/register**
```json
{
  "username": "admin",
  "email": "admin@university.edu",
  "password": "securepass123",
  "role": "superadmin"
}
```

**POST /auth/login**
```json
{
  "email": "admin@university.edu",
  "password": "securepass123"
}
```

**Response (both):**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "username": "admin",
    "email": "admin@university.edu",
    "role": "superadmin",
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

---

### Halls

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/halls` | Protected | List all halls |
| GET | `/halls/:id` | Protected | Get single hall |
| POST | `/halls` | Super Admin | Create hall |
| PUT | `/halls/:id` | Super Admin | Update hall |
| DELETE | `/halls/:id` | Super Admin | Delete hall |
| GET | `/halls/:id/logs` | Protected | Get device connection logs |

**POST /halls**
```json
{
  "name": "Hall A",
  "location": "Building 1, Floor 2",
  "capacity": 200,
  "deviceId": "ESP32-001"
}
```

---

### Exams

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/exams` | Protected | List exams (filters: status, hall, from, to) |
| GET | `/exams/stats` | Protected | Dashboard statistics |
| GET | `/exams/:id` | Protected | Get single exam |
| POST | `/exams` | Protected | Create exam |
| PUT | `/exams/:id` | Protected | Update scheduled exam |
| DELETE | `/exams/:id` | Super Admin | Delete exam |
| POST | `/exams/:id/start` | Protected | Start exam → sends MQTT command |
| POST | `/exams/:id/pause` | Protected | Pause running exam |
| POST | `/exams/:id/resume` | Protected | Resume paused exam |
| POST | `/exams/:id/end` | Protected | Force end exam |
| POST | `/exams/broadcast` | Super Admin | Alert all online devices |

**POST /exams**
```json
{
  "courseName": "Introduction to Computing",
  "courseCode": "CSC101",
  "duration": 120,
  "hall": "<hall_objectId>",
  "scheduledStart": "2026-02-15T09:00:00.000Z"
}
```

**POST /exams/broadcast**
```json
{
  "message": "All exams will start in 5 minutes"
}
```

---

### Logs & Reports

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/logs` | Protected | Paginated logs (filters: hall, type, from, to, course, page, limit) |
| GET | `/logs/export` | Protected | Download CSV with same filters |

**Log Types:** `exam_start`, `exam_end`, `exam_pause`, `exam_resume`, `device_online`, `device_offline`, `network_interruption`, `command_sent`, `command_ack`, `alert_broadcast`, `system`

---

## MQTT Topic Structure

| Topic | Direction | QoS | Payload |
|-------|-----------|-----|---------|
| `exam/{device_id}/command` | Server → Device | 1 | `{ "action": "start\|pause\|resume\|end\|alert", "examId": "...", "duration": 120, "courseName": "...", "message": "..." }` |
| `exam/{device_id}/status` | Device → Server | 1 | `{ "status": "running\|paused\|completed", "timeRemaining": 3600, "deviceId": "ESP32-001" }` |
| `device/{device_id}/heartbeat` | Device → Server | 0 | `{ "timestamp": "2026-02-12T12:00:00Z", "batteryLevel": 85 }` |

### Command Actions

| Action | Description | Extra Fields |
|--------|-------------|--------------|
| `start` | Start exam countdown | `examId`, `duration` (min), `courseName` |
| `pause` | Pause countdown | `examId`, `remainingTime` (sec) |
| `resume` | Resume countdown | `examId`, `remainingTime` (sec) |
| `end` | Stop countdown immediately | `examId` |
| `alert` | Display alert message | `message` |

---

## Database Schema

### User
| Field | Type | Description |
|-------|------|-------------|
| username | String | Unique, 3-30 chars |
| email | String | Unique, valid email |
| password | String | Bcrypt hashed (12 rounds) |
| role | Enum | `superadmin` / `halladmin` |
| assignedHalls | [ObjectId] | Ref: Hall |

### Hall
| Field | Type | Description |
|-------|------|-------------|
| name | String | Unique hall name |
| location | String | Physical location |
| capacity | Number | Seating capacity |
| deviceId | String | ESP32 unique ID |
| status | Enum | `online` / `offline` |
| lastHeartbeat | Date | Last device heartbeat |
| connectionLogs | [Object] | Status, message, timestamp |

### Exam
| Field | Type | Description |
|-------|------|-------------|
| courseName | String | Course name |
| courseCode | String | Course code |
| duration | Number | Duration in minutes |
| hall | ObjectId | Ref: Hall |
| scheduledStart | Date | Planned start time |
| status | Enum | `scheduled` / `running` / `paused` / `completed` / `cancelled` |
| actualStart | Date | When exam actually started |
| actualEnd | Date | When exam ended |
| remainingTime | Number | Remaining seconds |
| createdBy | ObjectId | Ref: User |

### Log
| Field | Type | Description |
|-------|------|-------------|
| type | Enum | Event type (see list above) |
| hall | ObjectId | Ref: Hall |
| exam | ObjectId | Ref: Exam |
| message | String | Event description |
| deviceResponse | String | Raw device response |
| user | ObjectId | Ref: User |

---

## Deployment Instructions

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- MQTT Broker (e.g., Mosquitto, HiveMQ, or CloudMQTT)

### 1. Clone & Setup

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, MQTT broker URL
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment
Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/iot-exam-system
JWT_SECRET=your_production_secret_here
JWT_EXPIRE=7d
MQTT_BROKER_URL=mqtt://your-broker:1883
MQTT_USERNAME=your_mqtt_user
MQTT_PASSWORD=your_mqtt_pass
CORS_ORIGIN=http://your-frontend-domain.com
```

### 3. Start Development

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Frontend: http://localhost:5173  
Backend API: http://localhost:5000/api  
WebSocket: ws://localhost:5000/ws

### 4. First Login
1. Open http://localhost:5173
2. Click "Register" tab
3. Create the first account — it automatically becomes **Super Admin**
4. Start adding halls and scheduling exams

### 5. Production Build

```bash
# Build frontend
cd frontend
npm run build
# Serve dist/ with nginx or any static server

# Run backend
cd backend
npm start
```

### 6. ESP32 Device Setup
Each ESP32 device should:
1. Connect to the same MQTT broker
2. Subscribe to `exam/{its_device_id}/command`
3. Publish heartbeats to `device/{its_device_id}/heartbeat` every 30-60 seconds
4. Publish status updates to `exam/{its_device_id}/status`

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| PORT | No | 5000 | Backend server port |
| MONGO_URI | Yes | — | MongoDB connection string |
| JWT_SECRET | Yes | — | Secret key for JWT signing |
| JWT_EXPIRE | No | 7d | JWT token expiration |
| MQTT_BROKER_URL | Yes | — | MQTT broker URL |
| MQTT_USERNAME | No | — | MQTT auth username |
| MQTT_PASSWORD | No | — | MQTT auth password |
| CORS_ORIGIN | No | * | Allowed CORS origin |
