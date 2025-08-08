# Chat Application (Socket.io + Express)

A real-time chat app with rooms, online user list, private messaging, and typing indicators.

## Features

- Create/join rooms and chat in real time
- Online users list per room
- Private (direct) messages
- Typing indicators
- REST endpoints for rooms and users
- Responsive, modern UI

## Tech Stack
- Backend: Node.js, Express, Socket.io
- Frontend: HTML, CSS, Vanilla JS

## Getting Started

### Prerequisites
- Node.js 16+

### Install & Run
```bash
cd chat-app
npm install
npm run dev
# Server: http://localhost:3005
```
Open the URL in multiple tabs to simulate multiple users.

## Project Structure
```
chat-app/
├── public/
│   ├── index.html   # UI
│   ├── styles.css   # Styles
│   └── script.js    # Client logic
├── server.js        # Express + Socket.io server
├── package.json     # Scripts & deps
└── README.md
```

## API (REST)
- `GET /api/rooms` → list active rooms
- `GET /api/users` → list connected users
- `GET /api/room/:roomName` → room detail with users

## Socket Events (Quick Reference)
- Client → Server: `join-room`, `send-message`, `typing`, `stop-typing`, `private-message`
- Server → Client: `room-info`, `user-joined`, `user-left`, `new-message`, `private-message`, `user-typing`, `user-stop-typing`

## Deployment
- Run behind a reverse proxy (NGINX) if needed
- Enable CORS restrictions for production

## License
MIT
