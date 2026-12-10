const express = require('express');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/profile', verifyToken, authorizeRoles('user', 'admin'), (req, res) => {
  return res.status(200).json({
    message: 'Protected user resource accessed',
    user: req.user,
  });
});

router.get('/admin', verifyToken, authorizeRoles('admin'), (req, res) => {
  return res.status(200).json({
    message: 'Protected admin resource accessed',
    user: req.user,
  });
});

module.exports = router;
