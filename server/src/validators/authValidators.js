const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validPassword(password) {
  return typeof password === 'string'
    && password.length >= 8
    && password.length <= 128
    && Buffer.byteLength(password, 'utf8') <= 72;
}

function validateRegister(req, res, next) {
  const body = req.body;

  if (!isPlainObject(body)) {
    return res.status(400).json({ error: { message: 'Request body must be an object' } });
  }

  if (Object.prototype.hasOwnProperty.call(body, 'role')) {
    return res.status(400).json({ error: { message: 'Role cannot be set during registration' } });
  }

  const allowedFields = ['name', 'email', 'password'];
  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    return res.status(400).json({ error: { message: 'Request contains unsupported fields' } });
  }

  if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 80) {
    return res.status(400).json({ error: { message: 'Name must be between 2 and 80 characters' } });
  }

  if (typeof body.email !== 'string' || body.email.trim().length > 254 || !EMAIL_PATTERN.test(body.email.trim())) {
    return res.status(400).json({ error: { message: 'A valid email is required' } });
  }

  if (!validPassword(body.password)) {
    return res.status(400).json({ error: { message: 'Password must be 8-128 characters and at most 72 UTF-8 bytes' } });
  }

  return next();
}

function validateLogin(req, res, next) {
  const body = req.body;

  if (!isPlainObject(body)
    || Object.keys(body).some((field) => !['email', 'password'].includes(field))
    || typeof body.email !== 'string'
    || body.email.trim().length > 254
    || !EMAIL_PATTERN.test(body.email.trim())
    || !validPassword(body.password)) {
    return res.status(400).json({ error: { message: 'Valid email and password are required' } });
  }

  return next();
}

module.exports = {
  validateLogin,
  validateRegister
};
