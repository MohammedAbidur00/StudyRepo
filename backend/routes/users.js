const express = require('express')
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler.js')
const { getUsers, getUser, updateUser, deleteUser, getUserStats, getUserAnalytics, getGoals, getGoal, createGoal, updateGoalCompletion, getLastReset, updateUserAnalytics, getEventTypes, createEventType, updateEventType, deleteEventType, getEvents, createEvent, updateEvent, getEvent, deleteEvent } = require('../controllers/userController.js')
const protect = require('../middleware/auth')

router.get('/admin/allUsers', protect, asyncHandler(getUsers))
router.get('/', protect, asyncHandler(getUser))
router.get('/stats', protect, asyncHandler(getUserStats))
router.get('/goals', protect, asyncHandler(getGoals))
router.get('/lastReset', protect, asyncHandler(getLastReset))
router.get('/events/getTypes', protect, asyncHandler(getEventTypes))
router.get('/events/getEvents', protect, asyncHandler(getEvents))
router.post('/goals', protect, asyncHandler(createGoal))
router.post('/events/createType', protect, asyncHandler(createEventType))
router.post('/events/createEvent', protect, asyncHandler(createEvent))
router.put('/update', protect, asyncHandler(updateUser))
router.delete('/delete', protect, asyncHandler(deleteUser))

router.get('/:eventId/events/getEvent', protect, asyncHandler(getEvent))
router.get('/:sessionId/analytics', protect, asyncHandler(getUserAnalytics))
router.post('/:sessionId/sessionUpdate', protect, asyncHandler(updateUserAnalytics))
router.put('/:goalId/completion', protect, asyncHandler(updateGoalCompletion))
router.put('/:typeId/events/renameType', protect, asyncHandler(updateEventType))
router.put('/:eventId/events/updateEvent', protect, asyncHandler(updateEvent))
router.delete('/:typeId/events/deleteType', protect, asyncHandler(deleteEventType))
router.delete('/:eventId/events/deleteEvent', protect, asyncHandler(deleteEvent))

module.exports = router