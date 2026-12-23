const mongoose = require('mongoose');

const STATUSES = ['open', 'answered', 'resolved'];
const DOUBT_FIELDS = {
  title: { min: 5, max: 160 },
  description: { min: 10, max: 5000 },
  subject: { min: 1, max: 80 }
};

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({ error: { message: 'Invalid doubt ID' } });
  }
  return next();
}

function validateDoubtFields(body, fields, requireAll) {
  if (!isPlainObject(body)) {
    return 'Request body must be an object';
  }

  const keys = Object.keys(body);
  if (!keys.length || keys.some((key) => !fields.includes(key))) {
    return 'Request contains missing or unsupported fields';
  }

  for (const field of fields) {
    if (requireAll && !Object.prototype.hasOwnProperty.call(body, field)) {
      return `${field} is required`;
    }

    if (!Object.prototype.hasOwnProperty.call(body, field)) {
      continue;
    }

    const value = body[field];
    const constraints = DOUBT_FIELDS[field];
    if (typeof value !== 'string') {
      return `${field} must be a string`;
    }

    const length = value.trim().length;
    if (length < constraints.min || length > constraints.max) {
      return `${field} must be between ${constraints.min} and ${constraints.max} characters`;
    }
  }

  return null;
}

function validateCreateDoubt(req, res, next) {
  const error = validateDoubtFields(req.body, ['title', 'description', 'subject'], true);
  if (error) {
    return res.status(400).json({ error: { message: error } });
  }
  return next();
}

function validateUpdateDoubt(req, res, next) {
  const error = validateDoubtFields(req.body, ['title', 'description', 'subject'], false);
  if (error) {
    return res.status(400).json({ error: { message: error } });
  }
  return next();
}

function validateAnswer(req, res, next) {
  if (!isPlainObject(req.body)
    || Object.keys(req.body).length !== 1
    || typeof req.body.body !== 'string'
    || req.body.body.trim().length < 1
    || req.body.body.trim().length > 5000) {
    return res.status(400).json({
      error: { message: 'Answer body must be between 1 and 5000 characters' }
    });
  }
  return next();
}

function validateListQuery(req, res, next) {
  const allowed = ['status', 'subject', 'search', 'page', 'limit'];
  const query = req.query;
  if (Object.keys(query).some((key) => !allowed.includes(key))) {
    return res.status(400).json({ error: { message: 'Unsupported query parameter' } });
  }

  if (query.status !== undefined && !STATUSES.includes(query.status)) {
    return res.status(400).json({ error: { message: 'Invalid status filter' } });
  }

  if (query.subject !== undefined
    && (typeof query.subject !== 'string' || !query.subject.trim() || query.subject.trim().length > 80)) {
    return res.status(400).json({ error: { message: 'Subject filter must be 1-80 characters' } });
  }

  if (query.search !== undefined
    && (typeof query.search !== 'string' || !query.search.trim() || query.search.trim().length > 120)) {
    return res.status(400).json({ error: { message: 'Title search must be 1-120 characters' } });
  }

  for (const key of ['page', 'limit']) {
    if (query[key] !== undefined && !/^[1-9]\d*$/.test(query[key])) {
      return res.status(400).json({ error: { message: `${key} must be a positive integer` } });
    }
  }

  if (query.page !== undefined && Number(query.page) > 1000000) {
    return res.status(400).json({ error: { message: 'page is too large' } });
  }

  if (query.limit !== undefined && Number(query.limit) > 50) {
    return res.status(400).json({ error: { message: 'limit cannot exceed 50' } });
  }

  return next();
}

function validateStatsQuery(req, res, next) {
  if (Object.keys(req.query).length) {
    return res.status(400).json({ error: { message: 'Stats endpoint does not accept query parameters' } });
  }
  return next();
}

module.exports = {
  STATUSES,
  validateAnswer,
  validateCreateDoubt,
  validateId,
  validateListQuery,
  validateStatsQuery,
  validateUpdateDoubt
};
