const jwt = require('jsonwebtoken');

function getJwtSecret() {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes');
  }

  return process.env.JWT_SECRET;
}

function createToken(user) {
  return jwt.sign(
    { role: user.role },
    getJwtSecret(),
    {
      subject: user.id,
      expiresIn: process.env.JWT_EXPIRES_IN || '1d'
    }
  );
}

module.exports = {
  createToken,
  getJwtSecret
};
