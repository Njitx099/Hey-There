const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

let waitingUser = null; // Stores the ID of a user waiting for a partner

io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    // LOGIC: Matchmaking
    if (waitingUser) {
        // If someone is waiting, pair them up
        const roomName = `room-${waitingUser}-${socket.id}`;
        
        socket.join(roomName);
        io.sockets.sockets.get(waitingUser).join(roomName);

        // Inform both users they are connected
        io.to(roomName).emit('system-message', 'Matched! You can now chat anonymously.');
        
        waitingUser = null; // Clear the queue
    } else {
        // No one waiting? Put this user in the queue
        waitingUser = socket.id;
        socket.emit('system-message', 'Waiting for a partner...');
    }

    // LOGIC: Forwarding Messages
    socket.on('chat-message', (data) => {
        // Find the room this socket is in and broadcast to others in it
        const rooms = Array.from(socket.rooms).filter(r => r !== socket.id);
        if (rooms.length > 0) {
            socket.to(rooms[0]).emit('chat-message', data);
        }
    });

    // LOGIC: Disconnection
    socket.on('disconnect', () => {
        if (waitingUser === socket.id) waitingUser = null;
        console.log('User disconnected');
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`NABAJIT Server running on http://localhost:${PORT}`);
});