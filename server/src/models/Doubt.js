const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  body: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 5000
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  _id: false
});

const doubtSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 160
  },
  description: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 5000
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 80
  },
  status: {
    type: String,
    enum: ['open', 'answered', 'resolved'],
    default: 'open',
    required: true
  },
  answer: {
    type: answerSchema,
    default: null
  }
}, {
  timestamps: true
});

doubtSchema.index({ student: 1, createdAt: -1 });
doubtSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Doubt', doubtSchema);
