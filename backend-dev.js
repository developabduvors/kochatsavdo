#!/usr/bin/env node
/**
 * Development server for the backend
 * Run with: node backend-dev.js or npm run dev:backend
 */

require('dotenv').config({ path: '.env.local' });

// Check if port is already in use
const PORT = process.env.PORT || 5000;

// Start the backend server
const http = require('http');
const { Server } = require('socket.io');

// Import the Express app
const app = require('./src/backend/app').default;

// Create HTTP server with Express app
const server = http.createServer(app);

// Setup Socket.io
const io = new Server(server, {
  cors: {
    origin: [process.env.FRONTEND_URL || 'http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  }
});

// Make io accessible to routes
app.set('io', io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join-queue', (plantId) => {
    socket.join(`queue-${plantId}`);
  });

  socket.on('join-tadbirkor', (tadbirkorId) => {
    socket.join(`tadbirkor-${tadbirkorId}`);
  });

  socket.on('join-chat', (userId) => {
    socket.join(`chat-${userId}`);
  });

  socket.on('join-xaridor', (userId) => {
    socket.join(`xaridor-${userId}`);
  });

  socket.on('send-message', (msg) => {
    io.to(`chat-${msg.receiverId}`).emit('new-message', msg);
    io.to(`chat-${msg.senderId}`).emit('new-message', msg);

    io.to(`chat-${msg.receiverId}`).emit('new-notification', {
      type: 'CHAT',
      title: msg.sender?.name || 'Yangi xabar',
      message: msg.content || (msg.imageData ? '📷 Rasm' : ''),
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`
✅ Backend server is running!
📍 Local:     http://localhost:${PORT}
📍 API:       http://localhost:${PORT}/api
🔌 Socket.io: ws://localhost:${PORT}
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
