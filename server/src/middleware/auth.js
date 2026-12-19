const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Verifies the Bearer token and attaches the user to req.user
module.exports = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new AppError('Please log in to continue', 401);

  const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET); // errors handled in error.js
  const user = await User.findById(payload.id);
  if (!user) throw new AppError('This account no longer exists', 401);

  req.user = user;
  next();
});
