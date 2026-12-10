const mongoose = require('mongoose');
const Note = require('../models/Note');
const appEvents = require('../events/appEvents');

function canAccessNote(note, user) {
  return note.owner.toString() === user.id || user.role === 'admin';
}

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Creates a new note owned by the authenticated user.
 */
async function createNote(req, res, next) {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const note = await Note.create({
      title: title.trim(),
      content,
      owner: req.user.id,
    });

    appEvents.emit('note:created', {
      noteId: note._id.toString(),
      title: note.title,
      ownerId: req.user.id,
    });

    return res.status(201).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Lists all notes owned by the authenticated user.
 */
async function getNotes(req, res, next) {
  try {
    const notes = await Note.find({ owner: req.user.id }).sort({ createdAt: 1 });
    return res.status(200).json(notes);
  } catch (err) {
    return next(err);
  }
}

/**
 * Admin-only endpoint to inspect all notes across users.
 */
async function getAllNotesAdmin(req, res, next) {
  try {
    const notes = await Note.find()
      .populate('owner', 'username email role')
      .sort({ createdAt: -1 });
    return res.status(200).json(notes);
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieves a single note if owned by the requester or an admin.
 */
async function getNoteById(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Updates an existing note if owned by the requester or an admin.
 */
async function updateNote(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const { title, content } = req.body;
    if (title === undefined && content === undefined) {
      return res.status(400).json({ message: 'Provide title or content to update' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    if (title !== undefined) note.title = title.trim();
    if (content !== undefined) note.content = content;
    await note.save();

    appEvents.emit('note:updated', {
      noteId: note._id.toString(),
      title: note.title,
      actorId: req.user.id,
    });

    return res.status(200).json(note);
  } catch (err) {
    return next(err);
  }
}

/**
 * Deletes a note if owned by the requester or an admin.
 */
async function deleteNote(req, res, next) {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid note ID' });
    }

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (!canAccessNote(note, req.user)) {
      return res.status(403).json({ message: 'Access denied: you do not own this note' });
    }

    await note.deleteOne();

    appEvents.emit('note:deleted', {
      noteId: note._id.toString(),
      actorId: req.user.id,
    });

    return res.status(200).json({ message: 'Note deleted' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createNote,
  getNotes,
  getAllNotesAdmin,
  getNoteById,
  updateNote,
  deleteNote,
};
