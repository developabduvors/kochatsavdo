import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { initTelegramBot, setIO } from './services/telegramBot';

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [process.env.FRONTEND_URL || 'http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  }
});

// Make io accessible to routes
app.set('io', io);

// Socket.io connection
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join-queue', (plantId: string) => {
    socket.join(`queue-${plantId}`);
  });

  socket.on('join-tadbirkor', (tadbirkorId: string) => {
    socket.join(`tadbirkor-${tadbirkorId}`);
  });

  socket.on('join-chat', (userId: string) => {
    socket.join(`chat-${userId}`);
  });

  socket.on('join-xaridor', (userId: string) => {
    socket.join(`xaridor-${userId}`);
  });

  socket.on('send-message', (msg: { senderId: string; receiverId: string; content?: string; imageData?: string; id: string; createdAt: string; sender: any }) => {
    io.to(`chat-${msg.receiverId}`).emit('new-message', msg);
    io.to(`chat-${msg.senderId}`).emit('new-message', msg);

    // Send notification to receiver
    io.to(`chat-${msg.receiverId}`).emit('new-notification', {
      type: 'CHAT',
      title: msg.sender?.name || 'Yangi xabar',
      message: msg.content || (msg.imageData ? '📷 Rasm' : ''),
      timestamp: new Date()
    });
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Initialize Telegram bot
setIO(io);
initTelegramBot();

const PORT = process.env.PORT || 5000;

// Only start the server if we're not running in a serverless environment (implicitly)
// Vercel won't call this file as the entry point for API routes anyway if we point to app.ts
// But for local dev and standard servers, this is used.
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  
  // Render.com serverini uxlamasligi uchun har 14 daqiqada o'zini ping qilish (Self-Ping)
  const PING_INTERVAL = 14 * 60 * 1000; // 14 daqiqa
  const renderUrl = process.env.RENDER_EXTERNAL_URL || "https://kochatdokon.onrender.com"; // Render URL
  
  setInterval(() => {
    console.log('⏰ Self-pinging to keep server awake...');
    fetch(`${renderUrl}/api/health`)
      .then(res => res.json())
      .then(() => console.log('✅ Self-ping successful'))
      .catch(err => console.error('❌ Self-ping failed:', err.message));
  }, PING_INTERVAL);
});

export { io };
export default app;

