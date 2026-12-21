const { body, param, query } = require('express-validator');
const { STATUSES, PRIORITIES, TYPES } = require('../models/Issue');

const mongoId = (name) => param(name).isMongoId().withMessage('Invalid id');

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  body('password')
    .isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number'),
];

const loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('Enter a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

const projectRules = (isCreate) => {
  const opt = (chain) => (isCreate ? chain : chain.optional());
  return [
    opt(body('name')).trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
    isCreate
      ? body('key').trim().toUpperCase().matches(/^[A-Z]{2,5}$/).withMessage('Key must be 2-5 letters')
      : body('key').optional().trim().toUpperCase().matches(/^[A-Z]{2,5}$/).withMessage('Key must be 2-5 letters'),
    body('description').optional().trim().isLength({ max: 300 }).withMessage('Description is limited to 300 characters'),
  ];
};

const issueRules = (isCreate) => {
  const opt = (chain) => (isCreate ? chain : chain.optional());
  return [
    opt(body('title')).trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
    body('description').optional().trim().isLength({ max: 2000 }).withMessage('Description is limited to 2000 characters'),
    body('assignee').optional().trim().isLength({ max: 50 }).withMessage('Assignee must be at most 50 characters'),
    body('status').optional().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(', ')}`),
    body('priority').optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
    body('type').optional().isIn(TYPES).withMessage(`Type must be one of: ${TYPES.join(', ')}`),
    body('labels').optional().isArray({ max: 5 }).withMessage('Use up to 5 labels'),
    body('labels.*').trim().isLength({ min: 1, max: 20 }).withMessage('Each label must be 1-20 characters'),
    body('dueDate').optional({ values: 'falsy' }).isISO8601().withMessage('Due date must be a valid date'),
  ];
};

const commentRules = [
  body('text').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters'),
];

const issueListRules = [
  query('status').optional().isIn(STATUSES).withMessage('Invalid status filter'),
  query('priority').optional().isIn(PRIORITIES).withMessage('Invalid priority filter'),
  query('type').optional().isIn(TYPES).withMessage('Invalid type filter'),
];

module.exports = { mongoId, registerRules, loginRules, projectRules, issueRules, commentRules, issueListRules };
