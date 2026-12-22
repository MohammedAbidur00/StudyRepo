require('dotenv').config()
const express = require('express')
const app = express()
const pool = require('./db')
const userRouter = require('./routes/users')
const authRouter = require('./routes/auth')
const repoRouter = require('./routes/repos')
const filesRouter = require('./routes/files')
const experienceRouter = require('./routes/experience')
const errorHandler = require('./middleware/errorHandler')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const { types } = require('pg');
types.setTypeParser(1082, val => val);

app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5500',
    credentials: true
}))
app.use(express.json())
app.use(cookieParser())
app.use('/api/users', userRouter)
app.use('/api/auth', authRouter)
app.use('/api/repos', repoRouter)
app.use('/api/files', filesRouter)
app.use('/api/experience', experienceRouter)

app.use((req, res) => {
    res.status(404).json({ message: 'route not found'});
})

app.use(errorHandler)

pool.query('SELECT 1')
  .then(() => {
    console.log('Database connected')
    const PORT = process.env.PORT || 3000
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Database connection failed:', err)
    process.exit(1)
})