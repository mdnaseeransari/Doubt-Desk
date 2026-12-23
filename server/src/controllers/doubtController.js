const Doubt = require('../models/Doubt');
const { STATUSES } = require('../validators/doubtValidators');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function listFilter(req) {
  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.subject) {
    filter.subject = req.query.subject.trim();
  }
  if (req.query.search) {
    filter.title = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
  }
  return filter;
}

async function listDoubts(req, res, next) {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const filter = listFilter(req);
    const [items, total] = await Promise.all([
      Doubt.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('student', 'name')
        .populate('answer.teacher', 'name'),
      Doubt.countDocuments(filter)
    ]);

    return res.json({
      doubts: items,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const match = req.user.role === 'student' ? { student: req.user._id } : {};
    const grouped = await Doubt.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
    for (const item of grouped) {
      counts[item._id] = item.count;
    }
    return res.json({ counts });
  } catch (error) {
    return next(error);
  }
}

async function createDoubt(req, res, next) {
  try {
    const doubt = await Doubt.create({
      student: req.user._id,
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      subject: req.body.subject.trim(),
      status: 'open'
    });
    return res.status(201).json({ doubt });
  } catch (error) {
    return next(error);
  }
}

async function getDoubt(req, res, next) {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === 'student') {
      filter.student = req.user._id;
    }
    const doubt = await Doubt.findOne(filter)
      .populate('student', 'name')
      .populate('answer.teacher', 'name');
    if (!doubt) {
      return res.status(404).json({ error: { message: 'Doubt not found' } });
    }
    return res.json({ doubt });
  } catch (error) {
    return next(error);
  }
}

async function updateOpenDoubt(req, res, next) {
  try {
    const updates = {};
    for (const field of ['title', 'description', 'subject']) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field].trim();
      }
    }
    const doubt = await Doubt.findOneAndUpdate({
      _id: req.params.id,
      student: req.user._id,
      status: 'open'
    }, { $set: updates }, {
      returnDocument: 'after',
      runValidators: true
    });

    if (!doubt) {
      const ownedDoubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id }).select('status');
      if (!ownedDoubt) {
        return res.status(404).json({ error: { message: 'Doubt not found' } });
      }
      return res.status(409).json({ error: { message: 'Only open doubts can be edited' } });
    }
    return res.json({ doubt });
  } catch (error) {
    return next(error);
  }
}

async function deleteOpenDoubt(req, res, next) {
  try {
    const doubt = await Doubt.findOneAndDelete({
      _id: req.params.id,
      student: req.user._id,
      status: 'open'
    });
    if (!doubt) {
      const ownedDoubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id }).select('status');
      if (!ownedDoubt) {
        return res.status(404).json({ error: { message: 'Doubt not found' } });
      }
      return res.status(409).json({ error: { message: 'Only open doubts can be deleted' } });
    }
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

async function answerOpenDoubt(req, res, next) {
  try {
    const doubt = await Doubt.findOneAndUpdate({
      _id: req.params.id,
      status: 'open'
    }, {
      $set: {
        answer: { teacher: req.user._id, body: req.body.body.trim() },
        status: 'answered'
      }
    }, {
      returnDocument: 'after',
      runValidators: true
    }).populate('student', 'name').populate('answer.teacher', 'name');

    if (!doubt) {
      const existing = await Doubt.findById(req.params.id).select('_id');
      if (!existing) {
        return res.status(404).json({ error: { message: 'Doubt not found' } });
      }
      return res.status(409).json({ error: { message: 'Only open doubts can be answered' } });
    }
    return res.json({ doubt });
  } catch (error) {
    return next(error);
  }
}

async function resolveAnsweredDoubt(req, res, next) {
  try {
    const doubt = await Doubt.findOneAndUpdate({
      _id: req.params.id,
      student: req.user._id,
      status: 'answered'
    }, {
      $set: { status: 'resolved' }
    }, {
      returnDocument: 'after',
      runValidators: true
    }).populate('student', 'name').populate('answer.teacher', 'name');

    if (!doubt) {
      const ownedDoubt = await Doubt.findOne({ _id: req.params.id, student: req.user._id }).select('status');
      if (!ownedDoubt) {
        return res.status(404).json({ error: { message: 'Doubt not found' } });
      }
      return res.status(409).json({ error: { message: 'Only answered doubts can be resolved' } });
    }
    return res.json({ doubt });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  answerOpenDoubt,
  createDoubt,
  deleteOpenDoubt,
  getDoubt,
  getStats,
  listDoubts,
  resolveAnsweredDoubt,
  updateOpenDoubt
};
