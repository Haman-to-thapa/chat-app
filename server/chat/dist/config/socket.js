import { Server, Socket } from 'socket.io';
import http from 'http';
import express from 'express';
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ['GET', 'POST']
    }
});
const userSocketMap = {};
// getReciverScoket text will fetch if i send because it was not updated directly fixed here
export const getReciverScoketId = (recieverId) => {
    return userSocketMap[recieverId];
};
io.on('connection', (socket) => {
    const userId = socket.handshake.query.userId;
    if (userId && userId !== 'undefined' && userId !== 'null') {
        userSocketMap[userId] = socket.id;
        // Log current online users
        console.log('👥 Current online users:', Object.keys(userSocketMap));
        // Emit to all clients
        io.emit('getOnlineUser', Object.keys(userSocketMap));
        console.log('📤 Emitted getOnlineUser event');
        //typing effect shoiwng if user was type
        if (userId) {
            socket.join(userId);
        }
        socket.on('typing', (data) => {
            console.log(`User ${data.userId} is typing in chat ${data.chatId}`);
            // add form frontend
            socket.to(data.chatId).emit('userTyping', {
                chatId: data.chatId,
                userId: data.userId
            });
        });
        socket.on('stopTyping', (data) => {
            console.log(`User ${data.userId} stopped typing in chat ${data.chatId}`);
            socket.to(data.chatId).emit('userStoppedTyping', {
                chatId: data.chatId,
                userId: data.userId,
            });
        });
        socket.on('joinChat', (chatId) => {
            socket.join(chatId);
            console.log(`User ${userId} joined chat room ${chatId}`);
        });
        socket.on('leaveChat', (chatId) => {
            socket.leave(chatId);
            console.log(`User ${userId} left chat room ${chatId} `);
        });
    }
    else {
        console.log(' Invalid userId:', userId);
    }
    socket.on('disconnect', () => {
        console.log('🔌 User Disconnected, socket ID:', socket.id);
        if (userId && userId !== 'undefined' && userId !== 'null') {
            delete userSocketMap[userId];
            console.log(`🗑️ User ${userId} removed from online users`);
            io.emit('getOnlineUser', Object.keys(userSocketMap));
        }
    });
});
export { app, server, io };
//# sourceMappingURL=socket.js.map