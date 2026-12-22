const pool = require('../db')
const { uploadToR2, deleteFromR2, deleteMultipleFromR2 } = require('../r2')
const { addXP, updateMissionCompleted } = require('../controllers/xpController')

async function saveDocumentToDB(file, url, repoId, userId) {
    const result = await pool.query(
      `INSERT INTO documents (repo_id, filename, url, file_type, file_size, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [repoId, file.originalname, url, file.mimetype, file.size, userId]
    )
    return result.rows[0]
}

async function deleteDocumentFromDB(fileId, userId) {
    const result = await pool.query(
        'DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING *',
        [fileId, userId]
    )
    return result.rows[0]
}

const getFile = async (req, res) => {
    const { fileId } = req.params
    const user_id = req.user.id

    const result = await pool.query('SELECT * FROM documents WHERE id = $1 AND user_id = $2', [fileId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Document not found" })
    }

    res.status(200).json(result.rows[0])
}

const getFiles = async (req, res) => {
    const { repoId } = req.params
    const user_id = req.user.id
    const result = await pool.query('SELECT * FROM documents WHERE repo_id = $1 AND user_id = $2', [repoId, user_id])
    res.status(200).json(result.rows)
}

const getAllFiles = async (req, res) => {
    const user_id = req.user.id
    const result = await pool.query('SELECT * FROM documents WHERE user_id = $1', [user_id])
    res.status(200).json(result.rows)
}

const uploadFiles = async (req, res) => {
    const { repoId } = req.body
    const user_id = req.user.id
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }
    
    const uploaded = await Promise.all(
        req.files.map(async file => {
            const { url } = await uploadToR2(file)
            const doc = await saveDocumentToDB(file, url, repoId, user_id)
            return doc
        })
    )
    res.status(200).json({ files: uploaded })
}

const deleteFile = async (req, res) => {
    const { fileId } = req.params
    const user_id = req.user.id

    const result = await deleteDocumentFromDB(fileId, user_id);
    if (!result) {
        return res.status(404).json({ error: "Document not found" })
    }

    const r2Key = result.url.replace(`${process.env.R2_PUBLIC_URL}/`, '')

    await deleteFromR2(r2Key)

    res.status(200).json({ message: "File Deleted Successfully" })
}

const updateFavourite = async (req, res) => {
    const { fileId, isFavourite } = req.body
    const user_id = req.user.id
    const result = await pool.query('UPDATE documents SET is_favourite = $1 WHERE id = $2 AND user_id = $3 RETURNING *', [isFavourite, fileId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "File not found" })
    }
    res.status(200).json(result.rows[0]);
}

const updateFileViewed = async (req, res) => {
    const user_id = req.user.id
    const { fileId } = req.params
    const { isViewed } = req.body

    const result = await pool.query('UPDATE documents SET is_viewed = $1, updated_at = NOW() WHERE user_id = $2 AND id = $3 AND is_viewed = false RETURNING *', [isViewed, user_id, fileId])

    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found' })
    }

    if (isViewed) {
        try {
            await addXP(user_id, "document_reviewed")
            await updateMissionCompleted(user_id, "documents_review")
        } catch (err) {
            console.error(`failed to add XP: ${err}`)
        }
    }

    res.status(200).json(result.rows[0])
}

const resetFilesViewed = async (req, res) => {
    const user_id = req.user.id
    const isViewed = false
    const result = await pool.query('UPDATE documents SET is_viewed = $1 WHERE user_id = $2 RETURNING *', [isViewed, user_id])
    res.status(200).json(result.rows)
}

module.exports = { getFile, getFiles, uploadFiles, deleteFile, getAllFiles, updateFavourite, updateFileViewed, resetFilesViewed }