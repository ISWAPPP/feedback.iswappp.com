const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Admin Auth Middleware
const requireAuth = (req, res, next) => {
    if (!req.session.authenticated) {
        return res.redirect('/admin/login');
    }
    next();
};

router.get('/login', (req, res) => {
    if (req.session.authenticated) return res.redirect('/admin');
    res.render('admin_login', { error: null });
});

router.post('/login', (req, res) => {
    const { password } = req.body;
    const adminPassRow = db.prepare("SELECT value FROM settings WHERE key = 'admin_password'").get();
    const currentAdminPassword = adminPassRow ? adminPassRow.value : 'adminfeedback';
    
    if (password === currentAdminPassword) {
        req.session.authenticated = true;
        res.redirect('/admin');
    } else {
        setTimeout(() => {
            res.render('admin_login', { error: 'Invalid password.' });
        }, 2000);
    }
});

router.get('/logout', (req, res) => {
    req.session.authenticated = false;
    res.redirect('/admin/login');
});

router.get('/', requireAuth, (req, res) => {
    const search = req.query.search || '';
    const page = parseInt(req.query.page || '1');
    const perPage = 20;
    const offset = (page - 1) * perPage;

    let feedbacks, totalCount;
    if (search) {
        const like = `%${search}%`;
        feedbacks = db.prepare("SELECT * FROM feedbacks WHERE name LIKE ? OR email LIKE ? OR comment LIKE ? ORDER BY created_at DESC LIMIT ? OFFSET ?")
                      .all(like, like, like, perPage, offset);
        totalCount = db.prepare("SELECT COUNT(*) as count FROM feedbacks WHERE name LIKE ? OR email LIKE ? OR comment LIKE ?")
                       .get(like, like, like).count;
    } else {
        feedbacks = db.prepare("SELECT * FROM feedbacks ORDER BY created_at DESC LIMIT ? OFFSET ?")
                      .all(perPage, offset);
        totalCount = db.prepare("SELECT COUNT(*) as count FROM feedbacks").get().count;
    }

    const todayCount = db.prepare("SELECT COUNT(*) as count FROM feedbacks WHERE created_at >= date('now')").get().count;
    const totalPages = Math.max(1, Math.ceil(totalCount / perPage));

    const productStats = db.prepare("SELECT product, COUNT(*) as count FROM feedbacks GROUP BY product").all();
    const blacklistedIPs = db.prepare("SELECT ip FROM ip_blacklist ORDER BY created_at DESC").all().map(r => r.ip);

    res.render('admin', {
        feedbacks,
        totalCount,
        todayCount,
        productStats,
        blacklistedIPs,
        search,
        page,
        totalPages,
        siteName: 'Feedback'
    });
});

router.post('/blacklist/add', requireAuth, (req, res) => {
    const { ip } = req.body;
    if (ip) {
        try { db.prepare("INSERT OR IGNORE INTO ip_blacklist (ip) VALUES (?)").run(ip.trim()); } catch (e) {}
    }
    res.redirect('/admin');
});

router.post('/blacklist/remove', requireAuth, (req, res) => {
    const { ip } = req.body;
    if (ip) {
        db.prepare("DELETE FROM ip_blacklist WHERE ip = ?").run(ip.trim());
    }
    res.redirect('/admin');
});

router.post('/feedback/delete', requireAuth, (req, res) => {
    const { id } = req.body;
    if (id) {
        db.prepare("DELETE FROM feedbacks WHERE id = ?").run(id);
    }
    res.redirect('/admin');
});

router.post('/settings/password', requireAuth, (req, res) => {
    const { new_password } = req.body;
    if (new_password && new_password.trim().length > 0) {
        db.prepare("UPDATE settings SET value = ? WHERE key = 'admin_password'").run(new_password.trim());
    }
    res.redirect('/admin');
});

module.exports = router;
