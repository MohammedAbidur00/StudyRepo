const errorHandler = (err, req, res, next) => {
    console.error(err)

    if (err.code === '23505') {
        return res.status(409).json({ error: 'Duplicate entry' })
    }
    if (err.code === '23503') {
        return res.status(409).json({ error: 'Referenced record does not exist or cannot be removed' })
    }

    res.status(500).json({ error: 'Something went wrong' })
}

module.exports = errorHandler