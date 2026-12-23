const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { createToken } = require('../utils/auth');

const dummyPasswordHash = bcrypt.hash('invalid-login-attempt', 12);

function safeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

async function register(req, res, next) {
  try {
    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await User.create({
      name: req.body.name.trim(),
      email: req.body.email.trim().toLowerCase(),
      passwordHash,
      role: 'student'
    });

    return res.status(201).json({
      token: createToken(user),
      user: safeUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: { message: 'Email is already registered' } });
    }
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const user = await User.findOne({
      email: req.body.email.trim().toLowerCase()
    }).select('+passwordHash');

    const passwordHash = user ? user.passwordHash : await dummyPasswordHash;
    const passwordMatches = await bcrypt.compare(req.body.password, passwordHash);
    if (!user || !passwordMatches) {
      return res.status(401).json({ error: { message: 'Invalid email or password' } });
    }

    return res.json({
      token: createToken(user),
      user: safeUser(user)
    });
  } catch (error) {
    return next(error);
  }
}

function getCurrentUser(req, res) {
  return res.json({ user: safeUser(req.user) });
}

module.exports = {
  getCurrentUser,
  login,
  register
};
