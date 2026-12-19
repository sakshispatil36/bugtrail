const router = require('express').Router();
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { mongoId, issueRules, commentRules } = require('../middleware/validators');
const c = require('../controllers/issueController');

router.use(protect);

router
  .route('/:id')
  .get(mongoId('id'), validate, c.get)
  .patch(mongoId('id'), issueRules(false), validate, c.update)
  .delete(mongoId('id'), validate, c.remove);

router.post('/:id/comments', mongoId('id'), commentRules, validate, c.addComment);
router.delete('/:id/comments/:commentId', mongoId('id'), mongoId('commentId'), validate, c.removeComment);

module.exports = router;
