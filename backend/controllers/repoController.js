const pool = require('../db')
const { addXP, calculateSessionXP, updateMissionCompleted, checkDailyMissionCompleted } = require('./xpController')

const getRepo = async (req, res) => {
    const user_id = req.user.id
    const { repoId } = req.params
    const result = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Repo not found' })
    }
    await pool.query('UPDATE userrepos SET last_accessed_at = NOW() WHERE id = $1 AND user_id = $2', [repoId, user_id])
    res.json(result.rows)
}

const getRepos = async (req, res) => {
    const user_id = req.user.id
    const user = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [user_id])
    if (user.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
    }
    const result = await pool.query('SELECT * FROM userrepos WHERE user_id = $1 ORDER BY last_accessed_at DESC', [user_id])
    if (result.rows.length === 0) {
        return res.status(200).json(result.rows)
    }
    res.json(result.rows)
}

const createRepo = async (req, res) => {
    const user_id = req.user.id
    const { reponame, repodescription } = req.body
    const result = await pool.query('INSERT INTO userrepos (user_id, reponame, repodescription) VALUES ($1, $2, $3) RETURNING *',
    [user_id, reponame, repodescription])
    res.status(201).json(result.rows[0])
}

const updateRepo = async (req, res) => {
    const user_id = req.user.id
    const { repoId } = req.params
    const { reponame, repodescription } = req.body
    const result = await pool.query('UPDATE userrepos SET reponame = $1, repodescription = $2 WHERE id = $3 AND user_id = $4 RETURNING *',
    [reponame, repodescription, repoId, user_id])
    if ((result).rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }
    res.json(result.rows[0])
}

const deleteRepo = async (req, res) => {
    const { id } = req.params
    const user_id = req.user.id
    const result = await pool.query('DELETE FROM userrepos WHERE id = $1 AND user_id = $2 RETURNING *', [id, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" });
    }
    
    res.status(200).json({ message: "StudyRepo successfully deleted."});
}

const getRepoFolders = async (req, res) => {
    const user_id = req.user.id
    const { id, parent } = req.params
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [id, user_id])
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }

    if (parent === "0") {
        const folders = await pool.query('SELECT * FROM repofolders WHERE repo_id = $1 AND parent_folder_id IS NULL', [id])
        res.status(200).json(folders.rows)
    } else {
        const folders = await pool.query('SELECT * FROM repofolders WHERE repo_id = $1 AND parent_folder_id = $2', [id, parent])
        res.status(200).json(folders.rows)
    }
}

const getRepoFolder = async (req, res) => {
    const user_id = req.user.id
    const { folderId } = req.params
    const result = await pool.query('SELECT repofolders.* FROM repofolders JOIN userrepos ON repofolders.repo_id = userrepos.id WHERE userrepos.user_id = $1 AND repofolders.id = $2', [user_id, folderId])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "folder not found" })
    }
    res.status(200).json(result.rows[0])
}

const createRepoFolder = async (req, res) => {
    try {
        const { repoId, folderName , folderParent} = req.body
        const user_id = req.user.id

        if (typeof folderName !== 'string' || folderName.trim().length === 0 || folderName.trim().length > 100) {
            return res.status(400).json({ error: 'Invalid folder name' })
        }
        const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
        if (repo.rows.length === 0) {
            return res.status(404).json({ error: "Repo not found" })
        } 
        
        if (folderParent === null) {
            const result = await pool.query('INSERT INTO repofolders (repo_id, foldername) VALUES ($1, $2) RETURNING *', [repoId, folderName])
            res.status(201).json(result.rows[0]);
        } else {
            const parent = await pool.query('SELECT id FROM repofolders WHERE id = $1 AND repo_id = $2', [folderParent, repoId])
            if (parent.rows.length === 0) {
                return res.status(404).json({ error: 'Parent folder not found' });
            }
            const result = await pool.query('INSERT INTO repofolders (repo_id, foldername, parent_folder_id) VALUES ($1, $2, $3) RETURNING *', [repoId, folderName, folderParent])
            res.status(201).json(result.rows[0]);
        }
    } catch (err) {
        console.error(err)
        if (err.code === "23505") {
            return res.status(409).json({ error: 'Folder with selected foldername in the current directory already exists' })
        }
        throw err
    }
}

const deleteRepoFolder = async (req, res) => {
    try {
        const { repoId, folderId } = req.params
        const user_id = req.user.id
        const repo = await pool.query('SELECT * FROM userrepos WHERE user_id = $1 AND id = $2', [user_id, repoId])
        if (repo.rows.length === 0) {
            return res.status(404).json({ error: "Repo not found" })
        }

        const result = await pool.query('DELETE FROM repofolders WHERE id = $1 AND repo_id = $2 RETURNING *', [folderId, repoId])
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Folder not found" })
        }

        res.status(200).json({ message: "Folder successfully deleted."});
    } catch (err) {
        console.error(err)
        if (err.code === "23503") {
            return res.status(409).json({ error: "Folder contains flashcards and cannot be deleted" })
        }
        throw err
    }
}

const getNotes = async (req, res) => {
    const { repoId, parent } = req.params
    const user_id = req.user.id
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id]);
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    } 
    
    if (parent === "0") {
        const notes = await pool.query('SELECT * FROM reponotes WHERE repo_id = $1 AND folder_id IS NULL AND user_id = $2', [repoId, user_id])
        res.status(200).json(notes.rows)
    } else {
        const notes = await pool.query('SELECT * FROM reponotes WHERE repo_id = $1 AND folder_id = $2 AND user_id = $3', [repoId, parent, user_id])
        res.status(200).json(notes.rows)
    }
}

const getAllNotes = async (req, res) => {
    const user_id = req.user.id
    const result = await pool.query('SELECT * FROM reponotes WHERE user_id = $1', [user_id])
    if (result.rows.length === 0) {
        return res.status(200).json(result.rows);
    }
    res.status(200).json(result.rows);
}

const getNote = async (req, res) => {
    const { noteId } = req.params
    const user_id = req.user.id
    const note = await pool.query('SELECT * FROM reponotes WHERE id = $1 AND user_id = $2', [noteId, user_id]);
    if (note.rows.length === 0) {
        return res.status(404).json({ error: "Note not found" })
    }
    res.status(200).json(note.rows[0]);
}

const createNote = async (req, res) => {
    const user_id = req.user.id
    const { repoId, title, folderId, content } = req.body
    const isViewed = true;
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }

    if (folderId !== null && folderId !== undefined) {
        const folder = await pool.query('SELECT id FROM repofolders WHERE id = $1 AND repo_id = $2', [folderId, repoId])
        if (folder.rows.length === 0) {
            return res.status(404).json({ error: 'Folder not found' })
        }
    }

    const result = await pool.query('INSERT INTO reponotes (repo_id, title, folder_id, content, user_id, is_viewed) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [repoId, title, folderId, content, user_id, isViewed])
    res.status(201).json(result.rows[0]);
}

const updateNote = async (req, res) => {
    const { repoId } = req.params
    const user_id = req.user.id
    const { noteId, noteTitle, noteContent } = req.body
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id]);
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }

    const result = await pool.query('UPDATE reponotes SET title = $1, content = $2, last_accessed = NOW() WHERE id = $3 AND repo_id = $4 RETURNING *', [noteTitle, noteContent, noteId, repoId])
    if ((result).rows.length === 0) {
        return res.status(404).json({ error: "Note not found" })
    }
    res.json(result.rows[0])
}

const updateNoteViewed = async (req, res) => {
    const { noteId } = req.params
    const user_id = req.user.id
    const { isViewed, repoId } = req.body
    const result = await pool.query('UPDATE reponotes SET is_viewed = $1, updated_at = NOW() WHERE id = $2 AND repo_id = $3 AND user_id = $4 AND is_viewed = false RETURNING *', [isViewed, noteId, repoId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Note not found" })
    }

    if (isViewed) {
        try {
            await addXP(user_id, "note_reviewed")
            await updateMissionCompleted(user_id, "notes_review")
        } catch (err) {
            console.error(`failed to add XP: ${err}`)
        }
    }
    res.status(200).json(result.rows[0]);
}

const resetNoteViewed = async (req, res) => {
    const user_id = req.user.id
    const isViewed = false
    const result = await pool.query('UPDATE reponotes SET is_viewed = $1 WHERE user_id = $2 RETURNING *', [isViewed, user_id])
    res.status(200).json(result.rows)
}

const deleteRepoNote = async (req, res) => {
    const { repoId, noteId } = req.params
    const user_id = req.user.id
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }

    const result = await pool.query('DELETE FROM reponotes WHERE id = $1 AND repo_id = $2 RETURNING *', [noteId, repoId])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Note not found" })
    }

    res.status(200).json({ message: "Note successfully deleted."});
}

const getFlashcards = async (req, res) => {
    const { repoId, parent } = req.params
    const user_id = req.user.id
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id]);
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    } 
    
    if (parent === "0") {
        const flashcards = await pool.query('SELECT * FROM repoflashcards WHERE repo_id = $1 AND folder_id IS NULL', [repoId])
        res.status(200).json(flashcards.rows)
    } else {
        const flashcards = await pool.query('SELECT * FROM repoflashcards WHERE repo_id = $1 AND folder_id = $2', [repoId, parent])
        res.status(200).json(flashcards.rows)
    }
}

const getAllFlashcards = async (req, res) => {
    const user_id = req.user.id
    const result = await pool.query('SELECT * FROM repoflashcards WHERE user_id = $1', [user_id])
    res.status(200).json(result.rows);
}

const getFlashcard = async (req, res) => {
    const { flashcardId } = req.params
    const user_id = req.user.id
    const flashcard = await pool.query('SELECT * FROM repoflashcards WHERE id = $1 AND user_id = $2 ', [flashcardId, user_id]);
    if (flashcard.rows.length === 0) {
        return res.status(404).json({ error: "Flashcard not found" })
    }
    res.status(200).json(flashcard.rows[0]);
}

const createFlashcard = async (req, res) => {
    const user_id = req.user.id
    const { repoId, folderId, front, back } = req.body
    const isViewed = true;
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id]);
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    } 

    if (folderId !== null && folderId !== undefined) {
        const folder = await pool.query('SELECT id FROM repofolders WHERE id = $1 AND repo_id = $2', [folderId, repoId])
        if (folder.rows.length === 0) {
            return res.status(404).json({ error: 'Folder not found' })
        }
    }
    const result = await pool.query('INSERT INTO repoflashcards (repo_id, folder_id, front, back, user_id, is_viewed) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [repoId, folderId, front, back, user_id, isViewed])
    res.status(201).json(result.rows[0])
}

const deleteFlashcard = async (req, res) => {
    const user_id = req.user.id
    const { flashcardId } = req.params
    const result = await pool.query('DELETE FROM repoflashcards WHERE id = $1 AND user_id = $2 RETURNING *', [flashcardId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Flashcard not found' })
    }
    res.status(200).json(result.rows[0])
}

const updateFlashcardViewed = async (req, res) => {
    const { flashcardId } = req.params
    const user_id = req.user.id
    const { isViewed } = req.body
    const result = await pool.query('UPDATE repoflashcards SET is_viewed = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3 AND is_viewed = false RETURNING *', [isViewed, flashcardId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Flashcard not found" })
    }

    if (isViewed) {
        try {
            await addXP(user_id, "flashcard_reviewed")
            await updateMissionCompleted(user_id, "flashcards_review")
        } catch (err) {
            console.error(`failed to add XP: ${err}`)
        }
    }
    res.status(200).json(result.rows[0]);
}

const resetFlashcardViewed = async (req, res) => {
    const user_id = req.user.id
    const isViewed = false
    const result = await pool.query('UPDATE repoflashcards SET is_viewed = $1 WHERE user_id = $2 RETURNING *', [isViewed, user_id])
    res.status(200).json(result.rows)
}

const startRepoSession = async (req, res) => {
    const user_id = req.user.id
    const { repoId } = req.body
    const repo = await pool.query('SELECT * FROM userrepos WHERE id = $1 AND user_id = $2', [repoId, user_id])
    if (repo.rows.length === 0) {
        return res.status(404).json({ error: 'Repo not found' })
    }
    const result = await pool.query('INSERT INTO useranalytics (user_id, repo_id) VALUES ($1, $2) RETURNING *', [user_id, repoId])
    res.status(201).json(result.rows[0])
}

const BLOCK_SECONDS = 30 * 60
const MAX_SESSION_SECONDS = 4 * 60 * 60

const endRepoSession = async (req, res) => {
    const { sessionId } = req.params
    const user_id = req.user.id
    const { notesReviewed, flashcardsReviewed, documentsReviewed } = req.body

    const counts = [notesReviewed, flashcardsReviewed, documentsReviewed]
    if (!counts.every(n => Number.isInteger(n) && n >= 0)) {
        return res.status(400).json({ error: 'Invalid review counts' })
    }

    try {
        const result = await pool.query(
            `UPDATE useranalytics
             SET notes_reviewed = $1, flashcards_reviewed = $2, documents_reviewed = $3, ended_at = now()
             WHERE id = $4 AND user_id = $5 AND ended_at IS NULL
             RETURNING *`,
            [notesReviewed, flashcardsReviewed, documentsReviewed, sessionId, user_id]
        )
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Session not found' })
        }

        const session = result.rows[0]
        const rawDuration = (new Date(session.ended_at) - new Date(session.started_at)) / 1000
        const durationSeconds = Math.min(rawDuration, MAX_SESSION_SECONDS)

        const priorToday = await pool.query(
            `SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (ended_at - started_at))), 0) AS total
             FROM useranalytics
             WHERE user_id = $1
               AND ended_at IS NOT NULL
               AND id != $2
               AND started_at >= date_trunc('day', now())`,
            [user_id, sessionId]
        )

        const previousTotal = Number(priorToday.rows[0].total)
        const newTotal = previousTotal + durationSeconds
        const xpEarned = calculateSessionXP(previousTotal, newTotal)

        // Award XP (flat amounts based on thresholds)
        try {
            if (xpEarned >= 100) {
                await addXP(user_id, "first_study_time")
            } else if (xpEarned >= 50) {
                await addXP(user_id, "normal_study_time")
            }
        } catch (err) {
            console.error('Failed to award session XP:', err)
        }

        // Mission completion is based on time studied today, not XP
        try {
            if (newTotal >= BLOCK_SECONDS) {
                await pool.query(
                    'UPDATE dailymission SET mission_study_time_completed = true WHERE user_id = $1',
                    [user_id]
                )
                await checkDailyMissionCompleted(user_id)
            }
        } catch (err) {
            console.error('Failed to update study-time mission:', err)
        }

        res.status(200).json({ ...session, xpEarned })
    } catch (err) {
        console.error('Failed to end session:', err)
        res.status(500).json({ error: 'Internal server error' })
    }
}

const starStudyRepo = async (req, res) => {
    const user_id = req.user.id
    const { repoId } = req.params
    const { isStarred } = req.body

    const result = await pool.query('UPDATE userrepos SET is_starred = $1 WHERE id = $2 AND user_id = $3 RETURNING *', [isStarred, repoId, user_id])

    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Repo not found" })
    }
    res.status(200).json(result.rows[0])
}

const pinRepoNote = async (req, res) => {
    const user_id = req.user.id
    const { noteId } = req.params
    const { isPinned } = req.body
    const result = await pool.query('UPDATE reponotes SET is_pinned = $1 WHERE id = $2 AND user_id = $3 RETURNING *', [isPinned, noteId, user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "Note not found" })
    }
    res.status(200).json(result.rows[0])
}

module.exports = { getRepo, getRepos, createRepo, updateRepo, deleteRepo, getRepoFolders, createRepoFolder, getNotes, createNote, updateNote, getNote, getRepoFolder, deleteRepoFolder, deleteRepoNote, startRepoSession, endRepoSession, getFlashcards, createFlashcard, updateNoteViewed, getAllNotes, resetNoteViewed, updateFlashcardViewed, resetFlashcardViewed, getAllFlashcards, getFlashcard, deleteFlashcard, starStudyRepo, pinRepoNote }