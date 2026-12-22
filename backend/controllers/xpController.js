const pool = require('../db')

const VALID_XP_REASONS = {
    note_reviewed: 5,
    flashcard_reviewed: 5,
    document_reviewed: 15,
    first_study_time: 100,
    normal_study_time: 50,
    daily_mission: 200,
    all_three: 50,
}

const MISSIONS = {
    study_time: 'study',
    notes_review: 'notes',
    flashcards_review: 'flashcards',
    documents_review: 'documents'
}

const BLOCK_SECONDS = 30 * 60
const MAX_SESSION_SECONDS = 4 * 60 * 60

// Sets mission_study_time_completed if the user has studied 30+ minutes today.
// Returns true if it had to correct the flag.
async function syncStudyTimeMission(userId) {
    const total = await pool.query(
        `SELECT COALESCE(SUM(LEAST(EXTRACT(EPOCH FROM (ended_at - started_at)), $2)), 0) AS total
         FROM useranalytics
         WHERE user_id = $1
           AND ended_at IS NOT NULL
           AND started_at >= date_trunc('day', now())`,
        [userId, MAX_SESSION_SECONDS]
    )

    if (Number(total.rows[0].total) < BLOCK_SECONDS) return false

    const updated = await pool.query(
        `UPDATE dailymission
         SET mission_study_time_completed = true
         WHERE user_id = $1 AND mission_study_time_completed = false
         RETURNING user_id`,
        [userId]
    )
    if (updated.rowCount === 0) return false   // already true, or no dailymission row

    await checkDailyMissionCompleted(userId)   // study time may have been the last mission needed
    return true
}

//function to add xp to the users account
async function addXP(user_id, reason) {
    const XPAmount = VALID_XP_REASONS[reason];
    if (!XPAmount) {
        throw new Error(`Invalid XP reason: ${reason}`)
    }

    await pool.query('UPDATE userstats SET userxpsum = userxpsum + $1 WHERE user_id = $2', [XPAmount, user_id])    
}

function xpForTotal(totalSeconds) {
    const BLOCK_SECONDS = 30 * 60
    const FIRST_BLOCK_XP = VALID_XP_REASONS["first_study_time"]
    const SUBSEQUENT_BLOCK_XP = VALID_XP_REASONS["normal_study_time"]

    if (totalSeconds <= 0) return 0
    const fullBlocks = Math.floor(totalSeconds / BLOCK_SECONDS)
    const remainderSeconds = totalSeconds % BLOCK_SECONDS

    let xp = 0
    for (let i = 0; i < fullBlocks; i++) {
        xp += i === 0 ? FIRST_BLOCK_XP : SUBSEQUENT_BLOCK_XP
    }
    if (remainderSeconds > 0) {
        const rate = fullBlocks === 0 ? FIRST_BLOCK_XP : SUBSEQUENT_BLOCK_XP
        xp += Math.floor((remainderSeconds / BLOCK_SECONDS) * rate)
    }
    return xp
}

function calculateSessionXP(prev, next) {
    return Math.max(0, xpForTotal(next) - xpForTotal(prev))
}

async function checkDailyMissionCompleted(userId) {
    const mission = await pool.query('SELECT * FROM dailymission WHERE user_id = $1', [userId])
    const stats = await pool.query('SELECT * FROM userstats WHERE user_id = $1', [userId])

    if (mission.rows.length === 0 || stats.rows.length === 0) {
        throw new Error('User not found')
    }

    const missions = mission.rows[0];
    const columns = stats.rows[0];
    let count = 0;

    const arr = [missions.mission_notes_completed, missions.mission_flashcards_completed, missions.mission_documents_completed]

    arr.forEach(mission => {
        if (mission) {
            count++
        }
    })

    console.log("kjnbvjkgb")
    if (missions.mission_study_time_completed && count >= 2) {
        console.log("kjnbvjkgb")
        if (columns.completed_today === false) { 
            await pool.query('UPDATE userstats SET completed_today = true, current_streak = current_streak + 1, last_completed = now() WHERE user_id = $1', [userId])
            await addXP(userId, "daily_mission")
        }
    }

    if (missions.mission_study_time_completed && count === 3) {
        if (missions.is_all_three === false) {
            await pool.query('UPDATE dailymission SET is_all_three = true WHERE user_id = $1', [userId])
            await addXP(userId, "all_three")
        }
    }
}

async function updateMissionCompleted (userId, mission) {
    const user_id = userId
    const missionType = MISSIONS[mission]

    let table, column
    if (missionType === "notes") {
        table = 'reponotes'; column = 'mission_notes_completed'
    } else if (missionType === "flashcards") {
        table = 'repoflashcards'; column = 'mission_flashcards_completed'
    } else if (missionType === "documents") {
        table = 'documents'; column = 'mission_documents_completed'
    } else {
        throw new Error('Invalid mission')
    }

    const count = await pool.query(
        `SELECT COUNT(*) FROM ${table} WHERE is_viewed = true AND user_id = $1`,
        [user_id]
    )

    let numberReq = 5;

    if (missionType === "documents") {
        numberReq = 2;
    }

    const completed = Number(count.rows[0].count) >= numberReq
    if (completed) {
        await pool.query(`UPDATE dailymission SET ${column} = true WHERE user_id = $1`, [user_id])

        await checkDailyMissionCompleted(user_id)
    }
}

function workOutUserLevelFromXP(totalXP) {
    return Math.floor(Math.sqrt(totalXP/100) + 1);
}

const getMissionsStatus = async (req, res) => {
    const user_id = req.user.id

    const result = await pool.query('SELECT * FROM dailymission WHERE user_id = $1', [user_id])

    if (result.rows.length == 0) {
        return res.status(404).json({ error: "User not found" })
    }

    res.status(200).json(result.rows[0])
}

const getUserExperienceAndLevel = async (req, res) => {
    const user_id = req.user.id
    const result = await pool.query('SELECT userxpsum FROM userstats WHERE user_id = $1', [user_id])
    if (result.rows.length === 0) {
        return res.status(404).json({ error: "User not found" })
    }

    const value = Number(result.rows[0].userxpsum)
    
    res.status(200).json({ XP: value, LEVEL: workOutUserLevelFromXP(value)})
}

module.exports = { addXP, calculateSessionXP, updateMissionCompleted, getMissionsStatus, syncStudyTimeMission, checkDailyMissionCompleted, getUserExperienceAndLevel }