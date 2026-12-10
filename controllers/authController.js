const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const appEvents = require('../events/appEvents');

const SALT_ROUNDS = 10;
const ALLOWED_ROLES = ['user', 'admin'];

/**
 * Registers a new user with a bcrypt-hashed password.
 */
async function signup(req, res, next) {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const assignedRole = ALLOWED_ROLES.includes(role) ? role : 'user';
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: trimmedUsername }],
    });

    if (existingUser) {
      return res.status(409).json({ message: 'User with this email or username already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      username: trimmedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role: assignedRole,
    });

    appEvents.emit('user:registered', {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    });

    return res.status(201).json({
      message: 'User registered',
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Authenticates a user, sets an HTTP-only JWT cookie, and returns the token.
 */
async function login(req, res, next) {
  try {
    const { email, username, password } = req.body;

    if (!password || (!email && !username)) {
      return res.status(400).json({ message: 'Email (or username) and password are required' });
    }

    const query = email
      ? { email: email.trim().toLowerCase() }
      : { username: username.trim() };

    const user = await User.findOne(query);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const payload = {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    appEvents.emit('user:loggedIn', payload);

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Clears the authentication cookie.
 */
function logout(req, res) {
  res.clearCookie('token');
  return res.status(200).json({ message: 'Logged out successfully' });
}

/**
 * Returns the authenticated user's profile without the password hash.
 */
async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json(user);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
  logout,
  getProfile,
};
