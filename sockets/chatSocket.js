const jwt = require('jsonwebtoken');
const appEvents = require('../events/appEvents');
const { extractTokenFromHeaders } = require('../middleware/authMiddleware');

/**
 * Registers Socket.IO authentication middleware and real-time chat handlers.
 */
function initChatSocket(io) {
  io.use((socket, next) => {
    const authToken = socket.handshake.auth && socket.handshake.auth.token;
    const token = authToken || extractTokenFromHeaders(socket.handshake.headers);

    if (!token) {
      if (process.env.SOCKET_AUTH_REQUIRED === 'true') {
        return next(new Error('Authentication error: no token provided'));
      }
      return next();
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      return next();
    } catch (err) {
      return next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    if (socket.user) {
      socket.join(`user:${socket.user.id}`);
    }

    socket.on('joinRoom', (payload) => {
      const room =
        typeof payload === 'string'
          ? payload.trim()
          : (payload && payload.room ? String(payload.room).trim() : 'general');

      if (!room) return;

      socket.join(room);
      console.log(`${socket.id} joined room ${room}`);

      const actor = (socket.user && socket.user.username) || socket.id;
      socket.to(room).emit('systemMessage', {
        room,
        message: `${actor} joined room ${room}`,
        timestamp: new Date().toISOString(),
      });
    });

    const handleChatMessage = (payload) => {
      const data = typeof payload === 'string' ? { message: payload } : payload || {};
      const room = (data.room && String(data.room).trim()) || 'general';
      const text = data.message !== undefined ? String(data.message).trim() : '';

      if (!text) return;

      const sender =
        (socket.user && socket.user.username) ||
        (data.username && String(data.username).trim()) ||
        socket.id;

      appEvents.emit('chat:message', {
        room,
        username: sender,
        message: text,
      });

      io.to(room).emit('chatMessage', {
        room,
        username: sender,
        message: text,
        timestamp: new Date().toISOString(),
      });
    };

    socket.on('chatMessage', handleChatMessage);
    socket.on('message', handleChatMessage);

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
}

module.exports = initChatSocket;
