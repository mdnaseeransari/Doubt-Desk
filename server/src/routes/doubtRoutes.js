const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const doubtController = require('../controllers/doubtController');
const {
  validateAnswer,
  validateCreateDoubt,
  validateId,
  validateListQuery,
  validateStatsQuery,
  validateUpdateDoubt
} = require('../validators/doubtValidators');

const router = express.Router();

router.use(authenticate);

router.get('/stats', authorize('student', 'teacher'), validateStatsQuery, doubtController.getStats);
router.get('/', authorize('student', 'teacher'), validateListQuery, doubtController.listDoubts);
router.post('/', authorize('student'), validateCreateDoubt, doubtController.createDoubt);
router.get('/:id', authorize('student', 'teacher'), validateId, doubtController.getDoubt);
router.patch('/:id', authorize('student'), validateId, validateUpdateDoubt, doubtController.updateOpenDoubt);
router.delete('/:id', authorize('student'), validateId, doubtController.deleteOpenDoubt);
router.post('/:id/answer', authorize('teacher'), validateId, validateAnswer, doubtController.answerOpenDoubt);
router.patch('/:id/resolve', authorize('student'), validateId, doubtController.resolveAnsweredDoubt);

module.exports = router;
