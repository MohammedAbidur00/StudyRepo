const express = require('express')
const router = express.Router()
const upload = require('../middleware/upload')
const asyncHandler = require('../utils/asyncHandler')
const { getFile, getFiles, uploadFiles, deleteFile, getAllFiles, updateFavourite, updateFileViewed, resetFilesViewed } = require('../controllers/fileController')
const protect = require('../middleware/auth')

router.get('/files', protect, asyncHandler(getAllFiles))
router.post('/upload', protect, upload.array('files'), asyncHandler(uploadFiles))
router.put('/favourite', protect, asyncHandler(updateFavourite))
router.put('/resetDocumentsView', protect, asyncHandler(resetFilesViewed))

router.get('/:repoId', protect, asyncHandler(getFiles))
router.get('/:fileId/file', protect, asyncHandler(getFile))
router.delete('/:fileId/delete', protect, asyncHandler(deleteFile))
router.put('/:fileId/documentsView', protect, asyncHandler(updateFileViewed))

module.exports = router