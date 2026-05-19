const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { getClientIP, containsSpam } = require('../utils/helpers');
const xss = require('xss');

const RATE_LIMIT_PER_HOUR = parseInt(process.env.RATE_LIMIT_PER_HOUR || '3');
const MIN_FILL_TIME = parseInt(process.env.MIN_FILL_TIME || '4');

router.get('/products', (req, res) => {
    try {
        const products = db.prepare("SELECT name, slug FROM products ORDER BY id ASC").all();
        res.json({ ok: true, products });
    } catch (e) {
        res.status(500).json({ ok: false, message: 'Database error.' });
    }
});

const insertFeedback = db.transaction((data) => {
    db.prepare("INSERT INTO feedbacks (name, email, comment, ip, user_agent, product) VALUES (?, ?, ?, ?, ?, ?)")
      .run(data.name, data.email, data.comment, data.ip, data.ua, data.product);
    db.prepare("INSERT INTO rate_limits (ip) VALUES (?)").run(data.ip);
});

router.post('/submit', (req, res) => {
    const { name, email, comment, website, form_time, product } = req.body;
    const ip = getClientIP(req);

    // 1. Honeypot
    if (website) {
        return res.json({ ok: true });
    }

    // 2. Time-based check
    const now = Math.floor(Date.now() / 1000);
    const elapsed = now - parseInt(form_time || '0');
    if (elapsed < MIN_FILL_TIME) {
        return res.json({ ok: false, message: 'Form submitted too quickly. Please try again.' });
    }

    // 3. Blacklist & Rate limiting
    const isBlacklisted = db.prepare("SELECT 1 FROM ip_blacklist WHERE ip = ?").get(ip);
    if (isBlacklisted) {
        return res.json({ ok: false, message: 'Your IP has been blocked.' });
    }

    const count = db.prepare("SELECT COUNT(*) as count FROM rate_limits WHERE ip = ?").get(ip).count;
    if (count >= RATE_LIMIT_PER_HOUR) {
        return res.json({ ok: false, message: 'You are sending too many messages. Please wait a bit.' });
    }

    // 4. Validation
    if (!name || name.trim().length < 2 || name.trim().length > 100) {
        return res.json({ ok: false, message: 'Name must be between 2 and 100 characters.' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        return res.json({ ok: false, message: 'Please enter a valid email address.' });
    }
    if (!comment || comment.trim().length < 10 || comment.trim().length > 5000) {
        return res.json({ ok: false, message: 'Comment must be between 10 and 5000 characters.' });
    }

    // 5. Spam check
    if (containsSpam(comment) || containsSpam(name)) {
        return res.json({ ok: false, message: 'Your message was flagged as spam.' });
    }

    // 6. Save
    try {
        insertFeedback({
            name: xss(name.trim()),
            email: xss(email.trim()),
            comment: xss(comment.trim()),
            ip: ip,
            ua: req.headers['user-agent'] || '',
            product: product || 'general'
        });
        
        res.json({ ok: true, message: 'Thank you for your feedback!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ ok: false, message: 'Database error.' });
    }
});

// Background cleanup for rate limits every 15 minutes
setInterval(() => {
    try {
        db.prepare("DELETE FROM rate_limits WHERE created_at < datetime('now', '-1 hour')").run();
    } catch (e) {
        console.error('Failed to clean up rate limits:', e);
    }
}, 15 * 60 * 1000);

module.exports = router;
