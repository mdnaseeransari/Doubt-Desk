const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { getJwtSecret } = require('../utils/auth');

async function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  const match = authorization && authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({
      error: { message: 'Authentication required' }
    });
  }

  try {
    const payload = jwt.verify(match[1], getJwtSecret());
    if (!payload || typeof payload !== 'object'
      || typeof payload.sub !== 'string'
      || !mongoose.isValidObjectId(payload.sub)) {
      return res.status(401).json({
        error: { message: 'Invalid or expired token' }
      });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({
        error: { message: 'Invalid or expired token' }
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: { message: 'Invalid or expired token' }
      });
    }

    return next(error);
  }
}

module.exports = authenticate;
