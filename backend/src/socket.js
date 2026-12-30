const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./config/env');

let ioInstance = null;

function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin.split(',').map((s) => s.trim()),
      credentials: true,
    },
  });

  // Authenticate socket connections via JWT handshake
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      socket.data.userId = payload.userId;
      socket.data.sessionId = payload.sessionId;
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const { userId, sessionId } = socket.data;
    if (sessionId) {
      socket.join(`session:${sessionId}`);
    }
    if (userId) {
      socket.join(`user:${userId}`);
    }
    socket.emit('session:connected', {
      sessionId,
      connectedAt: new Date().toISOString(),
    });
  });

  return ioInstance;
}

/**
 * Notify any browser tab currently holding `oldSessionId` that it has been logged out
 * in real time because a new login happened elsewhere.
 */
function emitSessionRevoked(oldSessionId, details = {}) {
  if (!ioInstance || !oldSessionId) return;
  ioInstance.to(`session:${oldSessionId}`).emit('session:revoked', {
    code: 'SESSION_REVOKED',
    message:
      'You have logged in from another browser or device, so you have been logged out from here.',
    newLoginAt: new Date().toISOString(),
    deviceInfo: details.userAgent || 'Another browser/device',
  });
}

module.exports = {
  initSocket,
  emitSessionRevoked,
};
