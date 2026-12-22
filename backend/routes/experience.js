const express = require('express')
const router = express.Router()
const asyncHandler = require('../utils/asyncHandler')
const protect = require('../middleware/auth')
const { getMissionsStatus, getUserExperienceAndLevel } = require('../controllers/xpController')

router.get('/missions/getStatus', protect, asyncHandler(getMissionsStatus))
router.get('/XP/getXPAndLevel', protect, asyncHandler(getUserExperienceAndLevel))

module.exports = router