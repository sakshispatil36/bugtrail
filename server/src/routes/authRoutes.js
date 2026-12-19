const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { registerRules, loginRules } = require('../middleware/validators');

// Slow down brute-force attempts (disabled in tests)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many attempts. Try again in a few minutes' },
});

router.post('/register', limiter, registerRules, validate, c.register);
router.post('/login', limiter, loginRules, validate, c.login);
router.get('/me', protect, c.me);

module.exports = router;
