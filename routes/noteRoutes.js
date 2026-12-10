const express = require('express');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');
const {
  createNote,
  getNotes,
  getAllNotesAdmin,
  getNoteById,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');

const router = express.Router();

router.use(verifyToken);

router.get('/admin/all', authorizeRoles('admin'), getAllNotesAdmin);
router.post('/', createNote);
router.get('/', getNotes);
router.get('/:id', getNoteById);
router.put('/:id', updateNote);
router.patch('/:id', updateNote);
router.delete('/:id', deleteNote);

module.exports = router;
