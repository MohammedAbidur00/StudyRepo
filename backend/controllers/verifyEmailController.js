const pool = require('../db')
const { sendVerification } = require('../verifyEmail')

const verifyEmail = async (req, res) => {
    const token = String(req.body.token || '');
    if (!/^[a-f0-9]{64}$/.test(token)) {
        return res.status(400).json({ error: 'This link is invalid.' });
    }
    
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { rows } = await client.query(
        'DELETE FROM email_verification_tokens WHERE token_hash = $1 AND expires_at > now() RETURNING user_id',
        [sha256(token)]
        );
        if (!rows[0]) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'This link has expired or was already used.' });
        }
        await client.query(
        'UPDATE users SET email_verified = true, verified_at = now() WHERE id = $1',
        [rows[0].user_id]
        );
        await client.query('COMMIT');
        res.json({ ok: true });
    } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        console.error(err);
        res.status(500).json({ error: 'Something went wrong. Try again.' });
    } finally {
        client.release();
    }
}

const resendVerification = async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { rows } = await pool.query(
    'SELECT id, email, email_verified FROM users WHERE email = $1',
    [email]
    );
    if (rows[0] && !rows[0].email_verified) {
    sendVerification(rows[0]).catch((err) => console.error('Send failed:', err));
    }
    res.json({ ok: true }); // same answer whether or not the account exists
}

module.exports = { verifyEmail, resendVerification }