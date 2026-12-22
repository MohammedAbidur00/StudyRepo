const express = require('express')
const router = express.Router()
const { verifyEmailLimiter } = require('../middleware/rateLimiters')
const { verifyEmail, resendVerification } = require('../controllers/verifyEmailController')
const asyncHandler = require('../utils/asyncHandler')

router.post('/verifyEmail', verifyEmailLimiter, asyncHandler(verifyEmail))
router.post('/resendVerification', verifyEmailLimiter, asyncHandler(resendVerification))

module.exports = router