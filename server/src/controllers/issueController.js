const Project = require('../models/Project');
const Issue = require('../models/Issue');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getOwnedProject } = require('./projectController');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EDITABLE = ['title', 'description', 'status', 'priority', 'type', 'labels', 'dueDate', 'assignee'];

// Loads an issue and makes sure its project belongs to the current user
async function getOwnedIssue(issueId, userId) {
  const issue = await Issue.findById(issueId);
  if (!issue) throw new AppError('Issue not found', 404);
  const project = await Project.findOne({ _id: issue.project, owner: userId });
  if (!project) throw new AppError('Issue not found', 404);
  return { issue, project };
}

exports.list = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req.params.projectId, req.user._id);
  const { status, priority, type, q } = req.query;

  const filter = { project: project._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (type) filter.type = type;
  if (q && q.trim()) filter.title = { $regex: escapeRegex(q.trim()), $options: 'i' };

  const issues = await Issue.find(filter).sort('-createdAt').lean();
  res.json({ issues: issues.map((i) => ({ ...i, key: `${project.key}-${i.number}` })) });
});

exports.create = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req.params.projectId, req.user._id);

  // Atomic increment so two simultaneous requests never get the same number
  const { issueCounter } = await Project.findByIdAndUpdate(
    project._id,
    { $inc: { issueCounter: 1 } },
    { new: true }
  );

  const data = { project: project._id, number: issueCounter, reporter: req.user._id };
  EDITABLE.forEach((f) => {
    if (req.body[f] !== undefined && req.body[f] !== '') data[f] = req.body[f];
  });

  const issue = await Issue.create(data);
  res.status(201).json({ issue: { ...issue.toObject(), key: `${project.key}-${issue.number}` } });
});

exports.get = asyncHandler(async (req, res) => {
  const { issue, project } = await getOwnedIssue(req.params.id, req.user._id);
  res.json({ issue: { ...issue.toObject(), key: `${project.key}-${issue.number}` } });
});

exports.update = asyncHandler(async (req, res) => {
  const { issue, project } = await getOwnedIssue(req.params.id, req.user._id);
  EDITABLE.forEach((f) => {
    if (req.body[f] !== undefined) issue[f] = req.body[f] === '' && f === 'dueDate' ? null : req.body[f];
  });
  await issue.save();
  res.json({ issue: { ...issue.toObject(), key: `${project.key}-${issue.number}` } });
});

exports.remove = asyncHandler(async (req, res) => {
  const { issue } = await getOwnedIssue(req.params.id, req.user._id);
  await issue.deleteOne();
  res.status(204).end();
});

exports.addComment = asyncHandler(async (req, res) => {
  const { issue, project } = await getOwnedIssue(req.params.id, req.user._id);
  issue.comments.push({ author: req.user._id, authorName: req.user.name, text: req.body.text });
  await issue.save();
  res.status(201).json({ issue: { ...issue.toObject(), key: `${project.key}-${issue.number}` } });
});

exports.removeComment = asyncHandler(async (req, res) => {
  const { issue, project } = await getOwnedIssue(req.params.id, req.user._id);
  const comment = issue.comments.id(req.params.commentId);
  if (!comment) throw new AppError('Comment not found', 404);
  if (String(comment.author) !== String(req.user._id)) throw new AppError('You can only delete your own comments', 403);
  comment.deleteOne();
  await issue.save();
  res.json({ issue: { ...issue.toObject(), key: `${project.key}-${issue.number}` } });
});
