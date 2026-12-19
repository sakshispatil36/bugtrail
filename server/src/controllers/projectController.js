const mongoose = require('mongoose');
const Project = require('../models/Project');
const Issue = require('../models/Issue');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Shared helper: loads a project only if it belongs to the logged-in user
async function getOwnedProject(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, owner: userId });
  if (!project) throw new AppError('Project not found', 404);
  return project;
}

exports.getOwnedProject = getOwnedProject;

exports.list = asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.user._id }).sort('-createdAt').lean();

  // One aggregation gives issue totals for every project (avoids N+1 queries)
  const counts = await Issue.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
      },
    },
  ]);
  const byProject = Object.fromEntries(counts.map((c) => [String(c._id), c]));

  res.json({
    projects: projects.map((p) => ({
      ...p,
      totalIssues: byProject[String(p._id)]?.total || 0,
      doneIssues: byProject[String(p._id)]?.done || 0,
    })),
  });
});

exports.create = asyncHandler(async (req, res) => {
  const { name, key, description } = req.body;
  const project = await Project.create({ name, key, description, owner: req.user._id });
  res.status(201).json({ project });
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ project: await getOwnedProject(req.params.id, req.user._id) });
});

exports.update = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req.params.id, req.user._id);
  ['name', 'key', 'description'].forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  });
  await project.save();
  res.json({ project });
});

exports.remove = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req.params.id, req.user._id);
  await Issue.deleteMany({ project: project._id }); // cascade delete
  await project.deleteOne();
  res.status(204).end();
});

// Dashboard numbers for the board header
exports.stats = asyncHandler(async (req, res) => {
  const project = await getOwnedProject(req.params.id, req.user._id);
  const now = new Date();

  const [result] = await Issue.aggregate([
    { $match: { project: new mongoose.Types.ObjectId(project.id) } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
        byType: [{ $group: { _id: '$type', count: { $sum: 1 } } }],
        overdue: [
          { $match: { dueDate: { $lt: now }, status: { $ne: 'done' } } },
          { $count: 'count' },
        ],
      },
    },
  ]);

  const toMap = (arr) => Object.fromEntries(arr.map((x) => [x._id, x.count]));
  const byStatus = toMap(result.byStatus);
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  res.json({
    total,
    open: total - (byStatus.done || 0),
    overdue: result.overdue[0]?.count || 0,
    byStatus,
    byPriority: toMap(result.byPriority),
    byType: toMap(result.byType),
  });
});
