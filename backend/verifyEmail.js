const crypto = require("crypto")
const express = require("express")
const nodemailer = require("nodemailer")
const pool = require('./db')

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      })
    : null

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

async function sendEmail(to, token) {
    const link = `${CLIENT_URL}/verify-email?token=${token}`;

    if (!transporter) {
        console.log(`\n[dev] Verification link for: ${to}:\n${link}\n`);
        return;
    }

    await transporter.sendMail({
        from: process.env.MAIL_FROM,
        to,
        subject: "Confirm your email address",
        text: `Confirm your email by opening this link (valid for 24 hours):\n\n${link}\n\nIf you didn't create this account, ignore this email.`,
        html: `<p>Confirm your email by clicking the button below. The link is only valid for 24 hours</p>
        <p><a href="${link} style="display:inline-block;padding:10px;background-color:white;border:black 1.5px solid";border-radius:10px;font-family:monospace;font-size:15px;text-decoration:none>Confirm email</a></p>
        <p>If you didn't create this account, you can ignore this email</p>`,
    });
}

async function sendVerification(user) {
  const { rows } = await pool.query(
    'SELECT created_at FROM email_verification_tokens WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1',
    [user.id]
  );
  if (rows[0] && Date.now() - new Date(rows[0].created_at).getTime() < RESEND_COOLDOWN_MS) return;
 
  const token = crypto.randomBytes(32).toString('hex');
  await pool.query('DELETE FROM email_verification_tokens WHERE user_id = $1', [user.id]);
  await pool.query(
    'INSERT INTO email_verification_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, sha256(token), new Date(Date.now() + TOKEN_TTL_MS)]
  );
  await sendEmail(user.email, token);
}

module.exports = { sendVerification }