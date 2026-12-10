const EventEmitter = require('events');

/**
 * Application-wide event bus built on Node.js EventEmitter.
 * Decouples auth, notes, and chat actions from logging and side effects.
 */
class AppEventEmitter extends EventEmitter {
  constructor() {
    super();
    this.io = null;
    this.registerListeners();
  }

  /**
   * Attaches the Socket.IO server instance for real-time event broadcasts.
   */
  attachIO(io) {
    this.io = io;
  }

  registerListeners() {
    this.on('user:registered', ({ id, username, email, role }) => {
      console.log(`[event] user:registered -> ${username} (${email}, role=${role}, id=${id})`);
    });

    this.on('user:loggedIn', ({ id, username, role }) => {
      console.log(`[event] user:loggedIn -> ${username} (role=${role}, id=${id})`);
    });

    this.on('note:created', ({ noteId, title, ownerId }) => {
      console.log(`[event] note:created -> "${title}" (id=${noteId}, owner=${ownerId})`);
      if (this.io) {
        this.io.to(`user:${ownerId}`).emit('notification', {
          type: 'note:created',
          message: `Note "${title}" created`,
          noteId,
        });
      }
    });

    this.on('note:updated', ({ noteId, title, actorId }) => {
      console.log(`[event] note:updated -> "${title}" (id=${noteId}, by=${actorId})`);
    });

    this.on('note:deleted', ({ noteId, actorId }) => {
      console.log(`[event] note:deleted -> id=${noteId} (by=${actorId})`);
    });

    this.on('chat:message', ({ room, username, message }) => {
      console.log(`[${room}] ${username}: ${message}`);
    });
  }
}

module.exports = new AppEventEmitter();
