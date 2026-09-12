const express = require('express')
const router = express.Router()
const asyncHandler = require('../utils/asyncHandler')
const { register, login, getMe, logout } = require('../controllers/authController')
const protect = require('../middleware/auth')
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiters')

router.post('/register', registerLimiter, register)
router.post('/login', loginLimiter, login)
router.get('/me', protect, asyncHandler(getMe))
router.post('/logout', asyncHandler(logout))

module.exports = router