const pool = require('../db')
const { syncStudyTimeMission } = require('../controllers/xpController')

async function checkForStreakReset(userId) {
    const result = await pool.query(
        `SELECT
            (last_completed < date_trunc('day', now()) - INTERVAL '1 day') AS missed_day,
            (last_completed < date_trunc('day', now())) AS is_new_day
         FROM userstats WHERE user_id = $1`,
        [userId]
    )
    if (result.rows.length === 0) {
        throw new Error(`userstats not found for user ${userId}`)
    }

    const { missed_day, is_new_day } = result.rows[0]

    if (missed_day) {
        await pool.query('UPDATE userstats SET current_streak = 0 WHERE user_id = $1', [userId])
        console.log("missed day")
    }
    if (is_new_day) {
        await pool.query('UPDATE userstats SET completed_today = false WHERE user_id = $1', [userId])
        await pool.query('UPDATE dailymission SET mission_notes_completed = false, mission_flashcards_completed = false, mission_documents_completed = false, mission_study_time_completed = false, is_all_three = false WHERE user_id = $1', [userId])
        console.log("new day")
    }
}

async function runLastReset(userId) {
  const user_id = userId
  const result = await pool.query(`UPDATE userstats
         SET last_reset_date = CURRENT_DATE
         WHERE user_id = $1
           AND (last_reset_date IS NULL
                OR last_reset_date < CURRENT_DATE)
         RETURNING user_id`, [user_id])

  if (result.rowCount === 0) {
      console.log("Already reset today");
      return;
  }

  await checkForStreakReset(user_id);
}

const getUsers = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const result = await pool.query('SELECT id, username, email FROM users')
  res.json(result.rows)
}

const getUser = async (req, res) => {
  const user_id = req.user.id
  const result = await pool.query('SELECT id, username, email FROM users WHERE id = $1', [user_id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'User not found' })
  }
  res.json(result.rows[0])
}

const updateUser = async (req, res) => {
  try {
    const user_id = req.user.id
    const { username, email } = req.body
    if (typeof username !== 'string' || username.trim().length === 0 || typeof email !== 'string' || email.trim().length === 0) {
      return res.status(400).json({ error: 'Invalid username or email' })
    }
    const result = await pool.query(
      'UPDATE users SET username = $1, email = $2 WHERE id = $3 RETURNING id, username, email',
      [username, email, user_id]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    res.json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Username already taken' })
    }
    throw err
  }
}

const deleteUser = async (req, res) => {
  const user_id = req.user.id
  const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [user_id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'User not found' })
  }
  res.json({ message: 'User deleted' })
}

const getUserStats = async (req, res) => {
    const user_id = req.user.id
    const { timeframe = "daily", start, end } = req.query

    await runLastReset(user_id);

    try {
      await syncStudyTimeMission(user_id)
    } catch (err) {
      console.error('Failed to sync study-time mission:', err)
    }

    let periodStart, periodEnd;
    const now = new Date();

    switch (timeframe) {
      case 'daily': {
        periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        periodEnd = new Date(periodStart);
        periodEnd.setDate(periodEnd.getDate() + 1);
        break;
      }
      case 'weekly': {
        const day = now.getDay(); // 0 = Sunday
        const diffToMonday = (day === 0 ? -6 : 1) - day;
        periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
        periodEnd = new Date(periodStart);
        periodEnd.setDate(periodEnd.getDate() + 7);
        break;
      }
      case 'monthly': {
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        break;
      }
      case 'yearly': {
        periodStart = new Date(now.getFullYear(), 0, 1);
        periodEnd = new Date(now.getFullYear() + 1, 0, 1);
        break;
      }
      case 'custom': {
        if (!start || !end) {
          return res.status(400).json({ error: 'custom timeframe requires start and end query params' });
        }
        periodStart = new Date(start);
        periodEnd = new Date(end);
        if (isNaN(periodStart.getTime()) || isNaN(periodEnd.getTime())) {
          return res.status(400).json({ error: 'Invalid start or end date' });
        }
        break;
      }
      default:
        return res.status(400).json({ error: 'Invalid timeframe. Use daily, weekly, monthly, yearly, or custom' });
    }

    const isCustom = timeframe === 'custom';

    const result = await pool.query(
      `SELECT
        COALESCE(SUM(EXTRACT(EPOCH FROM (ended_at - started_at))), 0) AS total_seconds,
        COALESCE(SUM(notes_reviewed), 0) AS total_notes,
        COALESCE(SUM(flashcards_reviewed), 0) AS total_flashcards,
        COALESCE(SUM(documents_reviewed), 0) AS total_documents,

        COALESCE(SUM(EXTRACT(EPOCH FROM (ended_at - started_at)))
          FILTER (WHERE started_at >= $2 AND started_at < $3), 0) AS period_seconds,
        COALESCE(SUM(notes_reviewed)
          FILTER (WHERE started_at >= $2 AND started_at < $3), 0) AS period_notes,
        COALESCE(SUM(flashcards_reviewed)
          FILTER (WHERE started_at >= $2 AND started_at < $3), 0) AS period_flashcards,
        COALESCE(SUM(documents_reviewed)
          FILTER (WHERE started_at >= $2 AND started_at < $3), 0) AS period_documents,

        COALESCE(SUM(EXTRACT(EPOCH FROM (ended_at - started_at)))
          FILTER (WHERE DATE(started_at) = CURRENT_DATE), 0) AS seconds_today,
        COALESCE(SUM(notes_reviewed)
          FILTER (WHERE DATE(started_at) = CURRENT_DATE), 0) AS notes_today,
        COALESCE(SUM(flashcards_reviewed)
          FILTER (WHERE DATE(started_at) = CURRENT_DATE), 0) AS flashcards_today,
        COALESCE(SUM(documents_reviewed)
          FILTER (WHERE DATE(started_at) = CURRENT_DATE), 0) AS documents_today

      FROM useranalytics
      WHERE user_id = $1
        AND ended_at IS NOT NULL`,
      [user_id, periodStart, periodEnd]
    );

    const stats = await pool.query('SELECT * FROM userstats WHERE user_id = $1', [user_id]);
    if (stats.rows.length === 0) {
      return res.status(404).json({ error: 'Stats not found' });
    }

    res.status(200).json({
      timeframe,
      ...(isCustom && { range: { start, end } }),
      main: result.rows[0],
      other: stats.rows[0]
    });
};

const getLastReset = async (req, res) => {
    const user_id = req.user.id
    const result = await pool.query('SELECT last_reset_date FROM userstats WHERE user_id = $1', [user_id])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Stats not found" })
    }
    res.status(200).json(result.rows[0])
}

const getUserAnalytics = async (req, res) => {
    const { sessionId } = req.params
    const user_id = req.user.id
    if (sessionId === "-1") {
      const result = await pool.query("SELECT DATE(started_at) AS day, SUM(EXTRACT(EPOCH FROM (ended_at - started_at)) / 3600) AS hours FROM useranalytics WHERE user_id = $1 AND ended_at IS NOT NULL AND started_at >= date_trunc('week', now()) GROUP BY DATE(started_at) ORDER BY day", [user_id])

      res.status(200).json(result.rows)
    } else {
      const result = await pool.query('SELECT started_at, ended_at FROM useranalytics WHERE user_id = $1 AND id = $2', [user_id, sessionId])
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Session not found" })
      }

      res.status(200).json(result.rows[0])
    }
}

const updateUserAnalytics = async (req, res) => {
    const { sessionId } = req.params
    const user_id = req.user.id
    const { numNotes, numFlashcards, numDocuments } = req.body
    const result = await pool.query('UPDATE useranalytics SET notes_reviewed = $1, flashcards_reviewed = $2, documents_reviewed = $3 WHERE id = $4 AND user_id = $5 RETURNING *', [numNotes, numFlashcards, numDocuments, sessionId, user_id])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Session not found" })
    }

    res.status(200).json(result.rows[0])
}

const getGoals = async (req, res) => {
    const user_id = req.user.id
    const inHistory = false
    const result = await pool.query('SELECT * FROM usergoals_with_status WHERE user_id = $1 AND in_history = $2', [user_id, inHistory])
    res.status(200).json(result.rows)
}

const getGoal = async (req, res) => {
    const { goalId } = req.params
    const user_id = req.user.id
    const result = await pool.query('SELECT * FROM usergoals_with_status WHERE id = $1 AND user_id = $2', [goalId, user_id])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Goal not found" })
    }
    res.status(200).json(result.rows[0])
}

const createGoal = async (req, res) => {
    const user_id = req.user.id
    const { goalTimeframe, goalType, endTime, goalLength, goalRestart, startTime } = req.body

    const validTimeframes = ['daily', 'weekly', 'monthly', 'yearly'] // adjust to your actual values
    const validTypes = ['notes_to_review', 'flashcards_to_review', 'study_time'] // adjust to your actual values

    if (!validTimeframes.includes(goalTimeframe) || !validTypes.includes(goalType)) {
      return res.status(400).json({ error: "Invalid goal timeframe or type" })
    }
    if (typeof goalLength !== 'number' || goalLength <= 0) {
      return res.status(400).json({ error: "Invalid goal length" })
    }

    const result = await pool.query(
      'INSERT INTO usergoals (user_id, goal_timeframe, goal_type, end_time, goal_length, goal_restart, start_time) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [user_id, goalTimeframe, goalType, endTime, goalLength, goalRestart, startTime]
    )
    res.status(201).json(result.rows[0])
}

const updateGoalCompletion = async (req, res) => {
    const { goalId } = req.params
    const user_id = req.user.id
    const { isCompleted } = req.body
    const result = await pool.query('UPDATE usergoals SET completed = $1 WHERE id = $2 AND user_id = $3 RETURNING *', [isCompleted, goalId, user_id])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Goal not found" })
    }
    res.status(200).json(result.rows[0])
}

const getEventTypes = async (req, res) => {
  const user_id = req.user.id
  const result = await pool.query('SELECT * FROM eventtypes WHERE user_id = $1', [user_id])
  res.status(200).json(result.rows)
}

const createEventType = async (req, res) => {
  const user_id = req.user.id
  const { typeName } = req.body 
  const owner = await pool.query('SELECT id FROM users WHERE id = $1', [user_id])
  if (owner.rows.length === 0) {
    return res.status(404).json({ error: 'User not found' })
  }
  const result = await pool.query('INSERT INTO eventtypes (type, user_id) VALUES ($1, $2) RETURNING *', [typeName, user_id])
  res.status(201).json(result.rows[0])
}

const updateEventType = async (req, res) => {
  const user_id = req.user.id
  const { typeId } = req.params
  const { typeName } = req.body
  const result = await pool.query('UPDATE eventtypes SET type = $1 WHERE id = $2 AND user_id = $3 RETURNING *', [typeName, typeId, user_id])
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Event type not found' })
  }
  res.status(200).json(result.rows[0]);
}

const deleteEventType = async (req, res) => {
  const user_id = req.user.id
  const { typeId } = req.params
  const result = await pool.query('DELETE FROM eventtypes WHERE id = $1 AND user_id = $2 RETURNING *', [typeId, user_id]);
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Event type not found' })
  }
  res.status(200).json(result.rows[0])
}

const getEvents = async (req, res) => {
  const user_id = req.user.id
  const result = await pool.query('SELECT * FROM userschedule_with_status WHERE user_id = $1 ORDER BY start_time ASC', [user_id])

  const events = result.rows.map(row => ({
    id: row.id,
    title: row.title,
    start: row.start_time,
    end: row.end_time,
    color: row.colour || "#ff0000",
    extendedProps: row.extended_props || {},
    inHistory: row.in_history
  }))
  res.status(200).json(events)
}

const getEvent = async (req, res) => {
  const user_id = req.user.id
  const { eventId } = req.params
  const result = await pool.query('SELECT * FROM userschedule_with_status WHERE id = $1 AND user_id = $2', [eventId, user_id])

  const event = result.rows.map(row => ({
    id: row.id,
    title: row.title,
    start: row.start_time,
    end: row.end_time,
    color: row.colour || "#ff0000",
    extendedProps: row.extended_props || {}
  }))
  res.status(200).json(event[0])

}

const createEvent = async (req, res) => {
  const user_id = req.user.id
  const { title, startTime, endTime, colour, extendedProps } = req.body
  const result = await pool.query('INSERT INTO userschedule (title, user_id, start_time, end_time, colour, extended_props) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [title, user_id, startTime, endTime, colour, extendedProps])

  res.status(201).json(result.rows[0])
}

const updateEvent = async (req, res) => {
  const user_id = req.user.id
  const { eventId } = req.params
  const { title, start, end, colour, extendedProps } = req.body
  const result = await pool.query(
    'UPDATE userschedule SET title = $1, start_time = $2, end_time = $3, colour = $4, extended_props = $5 WHERE id = $6 AND user_id = $7 RETURNING *',
    [title, start, end, colour, extendedProps, eventId, user_id]
  )
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Event not found' })
  }

  const event = result.rows.map(row => ({
    id: row.id,
    title: row.title,
    start: row.start_time,
    end: row.end_time,
    color: row.colour || "#ff0000",
    extendedProps: row.extended_props || {}
  }))
  res.status(200).json(event[0])
}

const deleteEvent = async (req, res) => {
  const user_id = req.user.id
  const { eventId } = req.params

  const result = await pool.query('DELETE FROM userschedule WHERE id = $1 AND user_id = $2 RETURNING *', [eventId, user_id])

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Event not found' })
  }
  res.status(200).json(result.rows[0]);
}

module.exports = { getUsers, getUser, updateUser, deleteUser, getUserStats, getUserAnalytics, getGoals, getGoal, createGoal, updateGoalCompletion, getLastReset, updateUserAnalytics, getEventTypes, createEventType, updateEventType, deleteEventType, getEvents, createEvent, updateEvent, getEvent, deleteEvent }