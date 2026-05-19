const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const helmet = require('helmet');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:"],
            upgradeInsecureRequests: [],
        },
    },
}));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    store: new FileStore({
        path: path.join(__dirname, 'data', 'sessions'),
        retries: 0
    }),
    secret: process.env.SESSION_SECRET || 'feedback-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        maxAge: 24 * 60 * 60 * 1000, // 1 day
        httpOnly: true,
        sameSite: 'lax'
    }
}));

// Use routes
app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);

// Public route fallback to serve index.html for all non-api/admin paths
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/admin')) {
        return next();
    }
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Alias for old /submit endpoint to maintain backward compatibility if any
app.post('/submit', (req, res) => {
    // Re-route to API
    res.redirect(307, '/api/submit');
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
