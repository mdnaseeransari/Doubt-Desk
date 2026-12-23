const express = require('express');
const authenticate = require('../middleware/authenticate');
const authController = require('../controllers/authController');
const { validateLogin, validateRegister } = require('../validators/authValidators');

const router = express.Router();

router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);
router.get('/me', authenticate, authController.getCurrentUser);

module.exports = router;
