const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const users = new Map();
const rooms = new Map();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-room', (data) => {
        const { username, room } = data;
        
        if (users.has(socket.id)) {
            const previousRoom = users.get(socket.id).room;
            socket.leave(previousRoom);
            
            if (rooms.has(previousRoom)) {
                const roomUsers = rooms.get(previousRoom);
                const updatedUsers = roomUsers.filter(user => user.id !== socket.id);
                if (updatedUsers.length === 0) {
                    rooms.delete(previousRoom);
                } else {
                    rooms.set(previousRoom, updatedUsers);
                }
            }
        }

        socket.join(room);
        
        users.set(socket.id, { username, room, id: socket.id });
        
        if (!rooms.has(room)) {
            rooms.set(room, []);
        }
        rooms.get(room).push({ username, id: socket.id });

        socket.to(room).emit('user-joined', {
            username,
            timestamp: new Date().toISOString(),
            message: `${username} joined the room`
        });

        socket.emit('room-info', {
            room,
            users: rooms.get(room).map(user => user.username)
        });

        console.log(`${username} joined room: ${room}`);
    });

    socket.on('send-message', (data) => {
        const { message, room } = data;
        const user = users.get(socket.id);
        
        if (user) {
            const messageData = {
                id: uuidv4(),
                username: user.username,
                message,
                timestamp: new Date().toISOString(),
                type: 'message'
            };

            io.to(room).emit('new-message', messageData);
            
            console.log(`Message from ${user.username} in ${room}: ${message}`);
        }
    });

    socket.on('typing', (data) => {
        const { room } = data;
        const user = users.get(socket.id);
        
        if (user) {
            socket.to(room).emit('user-typing', {
                username: user.username,
                timestamp: new Date().toISOString()
            });
        }
    });

    socket.on('stop-typing', (data) => {
        const { room } = data;
        const user = users.get(socket.id);
        
        if (user) {
            socket.to(room).emit('user-stop-typing', {
                username: user.username,
                timestamp: new Date().toISOString()
            });
        }
    });

    socket.on('private-message', (data) => {
        const { to, message } = data;
        const user = users.get(socket.id);
        
        if (user) {
            const messageData = {
                id: uuidv4(),
                from: user.username,
                to,
                message,
                timestamp: new Date().toISOString(),
                type: 'private'
            };

            let targetSocket = null;
            for (const [socketId, userData] of users.entries()) {
                if (userData.username === to) {
                    targetSocket = socketId;
                    break;
                }
            }

            if (targetSocket) {
                io.to(targetSocket).emit('private-message', messageData);
                socket.emit('private-message', messageData);
            } else {
                socket.emit('error', { message: 'User not found' });
            }
        }
    });

    socket.on('disconnect', () => {
        const user = users.get(socket.id);
        
        if (user) {
            const { username, room } = user;
            
            if (rooms.has(room)) {
                const roomUsers = rooms.get(room);
                const updatedUsers = roomUsers.filter(u => u.id !== socket.id);
                if (updatedUsers.length === 0) {
                    rooms.delete(room);
                } else {
                    rooms.set(room, updatedUsers);
                }
            }

            socket.to(room).emit('user-left', {
                username,
                timestamp: new Date().toISOString(),
                message: `${username} left the room`
            });

            users.delete(socket.id);
            
            console.log(`${username} disconnected from room: ${room}`);
        }
    });
});

app.get('/api/rooms', (req, res) => {
    const roomList = Array.from(rooms.keys()).map(room => ({
        name: room,
        userCount: rooms.get(room).length
    }));
    res.json(roomList);
});

app.get('/api/users', (req, res) => {
    const userList = Array.from(users.values()).map(user => ({
        username: user.username,
        room: user.room
    }));
    res.json(userList);
});

app.get('/api/room/:roomName', (req, res) => {
    const { roomName } = req.params;
    
    if (rooms.has(roomName)) {
        const roomUsers = rooms.get(roomName).map(user => user.username);
        res.json({
            room: roomName,
            users: roomUsers,
            userCount: roomUsers.length
        });
    } else {
        res.status(404).json({ error: 'Room not found' });
    }
});

const PORT = process.env.PORT || 3005;

server.listen(PORT, () => {
    console.log(`Chat server running on port ${PORT}`);
    console.log(`Visit http://localhost:${PORT} to join the chat`);
});
