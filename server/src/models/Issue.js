const mongoose = require('mongoose');

const STATUSES = ['todo', 'in_progress', 'in_review', 'done'];
const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const TYPES = ['bug', 'feature', 'task'];

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const issueSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    assignee: { type: String, trim: true, maxlength: 50, default: '' },
    status: { type: String, enum: STATUSES, default: 'todo' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    type: { type: String, enum: TYPES, default: 'task' },
    labels: { type: [String], default: [] },
    dueDate: { type: Date, default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true }
);

issueSchema.index({ project: 1, number: 1 }, { unique: true });

module.exports = mongoose.model('Issue', issueSchema);
module.exports.STATUSES = STATUSES;
module.exports.PRIORITIES = PRIORITIES;
module.exports.TYPES = TYPES;
