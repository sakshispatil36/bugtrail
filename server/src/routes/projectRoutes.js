const router = require('express').Router();
const protect = require('../middleware/auth');
const validate = require('../middleware/validate');
const { mongoId, projectRules, issueRules, issueListRules } = require('../middleware/validators');
const project = require('../controllers/projectController');
const issue = require('../controllers/issueController');

router.use(protect);

router.route('/').get(project.list).post(projectRules(true), validate, project.create);
router
  .route('/:id')
  .get(mongoId('id'), validate, project.get)
  .patch(mongoId('id'), projectRules(false), validate, project.update)
  .delete(mongoId('id'), validate, project.remove);
router.get('/:id/stats', mongoId('id'), validate, project.stats);

router
  .route('/:projectId/issues')
  .get(mongoId('projectId'), issueListRules, validate, issue.list)
  .post(mongoId('projectId'), issueRules(true), validate, issue.create);

module.exports = router;
