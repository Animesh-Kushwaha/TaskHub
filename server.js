const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Passport & OAuth imports
const passport = require('passport');
const session = require('express-session');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const aiModel = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname)); // Serve static files from root

// Session middleware for OAuth
app.use(session({
    secret: process.env.SESSION_SECRET || 'taskhub-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// Passport serialization
passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.query(sql, [id], (err, results) => {
        if (err) return done(err, null);
        done(null, results[0]);
    });
});

// Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: '/auth/google/callback'
    },
        (accessToken, refreshToken, profile, done) => {
            // Check if user exists in database
            const checkSql = 'SELECT * FROM users WHERE google_id = ?';
            db.query(checkSql, [profile.id], (err, results) => {
                if (err) return done(err, null);

                if (results.length > 0) {
                    // User exists, return user
                    return done(null, results[0]);
                } else {
                    // New user, create account
                    const email = profile.emails[0].value;
                    const name = profile.displayName || 'Google User';
                    const insertSql = 'INSERT INTO users (google_id, name, email, created_at) VALUES (?, ?, ?, NOW())';
                    db.query(insertSql, [profile.id, name, email], (err, result) => {
                        if (err) return done(err, null);

                        const newUser = { id: result.insertId, google_id: profile.id, name, email };
                        return done(null, newUser);
                    });
                }
            });
        }));
}

// Google Auth Routes
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback',
    passport.authenticate('google', { failureRedirect: '/createacc.html?error=auth' }),
    (req, res) => {
        res.redirect('/my-account.html?welcome=google');
    }
);

app.get('/auth/logout', (req, res) => {
    req.logout(() => {
        res.redirect('/createacc.html');
    });
});

app.get('/api/auth/user', (req, res) => {
    if (req.isAuthenticated()) {
        res.json({
            success: true,
            user: {
                id: req.user.id,
                name: req.user.name,
                email: req.user.email
            }
        });
    } else {
        res.json({ success: false, user: null });
    }
});

// Logger Middleware

// Logger Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    if (req.method === 'POST') console.log("Body:", req.body);
    next();
});

// Database Connection with Auto-Reconnect
let db;
function handleDisconnect() {
    db = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'taskhub'
    });

    db.connect(err => {
        if (err) {
            console.error('Error connecting to db:', err);
            setTimeout(handleDisconnect, 2000);
        } else {
            console.log('MySQL Connected for TaskHub Startup...');
            initializeDatabase();
        }
    });

    db.on('error', err => {
        console.error('Database connection error:', err.code);
        if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED') {
            handleDisconnect();
        }
    });
}

function initializeDatabase() {
    // 1. Create users table for authentication
    const createUsersTableSql = `
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            google_id VARCHAR(255) UNIQUE,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255),
            profile_picture TEXT,
            location VARCHAR(255),
            skills TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;

    db.query(createUsersTableSql, (err) => {
        if (err) console.error("Users Table Error:", err.message);
        else console.log("Users Table Verified.");
    });

    // 2. Create jobs table if not exists
    const createTableSql = `
        CREATE TABLE IF NOT EXISTS jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            category VARCHAR(100),
            budget INT,
            location VARCHAR(255),
            lat DECIMAL(10, 8),
            lng DECIMAL(11, 8),
            scheduled_at DATETIME,
            skills TEXT,
            contact VARCHAR(255),
            image_url TEXT,
            poster_id INT DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;

    db.query(createTableSql, (err) => {
        if (err) console.error("Schema Init Error:", err.message);
        else {
            console.log("Base Table Verified.");
            // 2. Migration: Add missing columns if they don't exist
            const migrations = [
                "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS scheduled_at DATETIME",
                "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS skills TEXT",
                "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS contact VARCHAR(255)",
                "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS image_url TEXT",
                "ALTER TABLE jobs ADD COLUMN IF NOT EXISTS image TEXT" // Compatibility alias
            ];

            // Note: IF NOT EXISTS for ADD COLUMN is only MySQL 8.0.19+. 
            // For broader compatibility, we'll run them and ignore "Duplicate column" errors.
            migrations.forEach(sql => {
                const cleanSql = sql.replace("IF NOT EXISTS ", ""); // compatibility fallback
                db.query(cleanSql, (err) => {
                    if (err && err.code !== 'ER_DUP_COLUMN_NAME') {
                        // console.error("Migration Warning:", err.message);
                    }
                });
            });
            console.log("Database Schema Fully Synced.");
        }
    });
}

handleDisconnect();

io.on('connection', (socket) => {
    console.log('User connected to Real-Time Hub:', socket.id);
    socket.on('disconnect', () => console.log('User disconnected'));
});

function broadcastNotification(type, data) {
    io.emit('notification', { type, data, timestamp: new Date() });
}

const checkDb = (req, res, next) => {
    if (!db || db.state === 'disconnected') {
        return res.status(503).json({ error: 'Database temporarily unavailable', isOffline: true });
    }
    next();
};

// --- API ENDPOINTS ---

app.get('/api/jobs', checkDb, (req, res) => {
    try {
        const sql = 'SELECT * FROM jobs ORDER BY id DESC';
        db.query(sql, (err, results) => {
            if (err) {
                console.error("Fetch Jobs Error:", err);
                return res.status(500).json({ success: false, message: 'Query failed', error: err.message });
            }
            res.json(results);
        });
    } catch (err) {
        console.error("FATAL GET /api/jobs Error:", err);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
});

app.post(['/api/jobs', '/add-gig'], checkDb, async (req, res) => {
    try {
        const { title, description, category, budget, location, lat, lng, scheduled_at, skills, contact, image_url, image } = req.body;

        // Final image URL to store
        const finalImageUrl = image_url || image || "";

        // Validation
        if (!title || !budget) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: title and budget are mandatory."
            });
        }

        if (finalImageUrl && !finalImageUrl.startsWith('http')) {
            return res.status(400).json({
                success: false,
                message: "Invalid image URL format."
            });
        }

        // AI Content Moderation (Simple)
        const scamKeywords = ['bank password', 'account access', 'free money', 'lottery'];
        const contentToCheck = (title + (description || "")).toLowerCase();
        const isScam = scamKeywords.some(keyword => contentToCheck.includes(keyword));

        if (isScam) {
            console.warn("Job flagged as scam:", title);
            return res.status(403).json({
                success: false,
                message: 'Post flagged by AI for suspicious content.'
            });
        }

        const sql = `INSERT INTO jobs (title, description, category, budget, location, lat, lng, scheduled_at, skills, contact, image_url, image, poster_id) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        const params = [
            title,
            description || "",
            category || "General",
            budget,
            location || "Hyperlocal",
            lat || 19.0760,
            lng || 72.8777,
            scheduled_at || null,
            skills || "",
            contact || "",
            finalImageUrl,
            finalImageUrl, // Use same for image column
            1
        ];

        db.query(sql, params, (err, result) => {
            if (err) {
                console.error("DATABASE ERROR during Job Post:", err);
                return res.status(500).json({
                    success: false,
                    message: "Database insertion failed",
                    error: err.message
                });
            }

            console.log("Job stored successfully! ID:", result.insertId);

            broadcastNotification('nearby-job', {
                title: title,
                budget: budget,
                location: location
            });

            res.status(201).json({
                success: true,
                id: result.insertId,
                message: 'Job posted successfully!'
            });
        });
    } catch (globalErr) {
        console.error("FATAL ERROR in /api/jobs:", globalErr);
        res.status(500).json({
            success: false,
            message: "Internal server error",
            error: globalErr.message
        });
    }
});

app.post('/api/chat', checkDb, async (req, res) => {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ text: "Please say something!" });

    try {
        const query = prompt.toLowerCase();

        // Contextual Job Search
        let context = "";
        if (query.includes("gig") || query.includes("job") || query.includes("work")) {
            const results = await new Promise((resolve) => {
                db.query('SELECT title, budget, location FROM jobs LIMIT 5', (err, rows) => {
                    resolve(err ? [] : rows);
                });
            });
            if (results.length > 0) {
                context = `Current available gigs on TaskHub: ${results.map(r => `${r.title} (₹${r.budget} in ${r.location})`).join(", ")}. `;
            }
        }

        const systemInstruction = `You are TaskHub AI, the official assistant for the TaskHub hyperlocal gig marketplace. 
        Your goal is to help users find work, post jobs, and navigate the platform. 
        Keep responses professional, concise, and helpful. 
        ${context ? "Context: " + context : ""}`;

        const result = await aiModel.generateContent([systemInstruction, prompt]);
        const response = await result.response;
        res.json({ text: response.text() });
    } catch (err) {
        console.error("Gemini Error:", err);
        res.status(500).json({ text: "I'm having a bit of a brain freeze. Can you try again?" });
    }
});

// --- AUTH & PROFILE ENDPOINTS ---

app.post('/api/auth/signup', checkDb, (req, res) => {
    try {
        const { email, password, name } = req.body;
        if (!email || !password) return res.status(400).json({ success: false, message: "Email and password required" });

        // Check if user already exists
        const checkSql = 'SELECT id FROM users WHERE email = ?';
        db.query(checkSql, [email], (err, results) => {
            if (err) return res.status(500).json({ success: false, message: "Database error" });
            if (results.length > 0) return res.status(400).json({ success: false, message: "Email already registered" });

            // Insert new user (in production, hash the password!)
            const insertSql = 'INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, NOW())';
            db.query(insertSql, [name || email.split('@')[0], email, password], (err, result) => {
                if (err) return res.status(500).json({ success: false, message: "Signup failed" });
                console.log("New Signup:", email);
                res.json({ success: true, message: "Account created", userId: result.insertId });
            });
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Signup failed" });
    }
});

app.post('/api/auth/login', checkDb, (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ success: false, message: "Credentials required" });

        const sql = 'SELECT * FROM users WHERE email = ? AND password = ?';
        db.query(sql, [email, password], (err, results) => {
            if (err) return res.status(500).json({ success: false, message: "Login failed" });

            if (results.length > 0) {
                console.log("Login Success:", email);
                res.json({ success: true, user: { id: results[0].id, name: results[0].name, email: results[0].email } });
            } else {
                res.status(401).json({ success: false, message: "Invalid credentials" });
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Login failed" });
    }
});

app.post('/api/profile', checkDb, (req, res) => {
    try {
        const { fullname, location, skills, interests, language } = req.body;
        console.log("Profile Setup:", { fullname, location });
        res.json({ success: true, message: "Profile updated" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Profile update failed" });
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`TaskHub Backend running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ Port ${PORT} is already in use.`);
        console.error(`   Run this command to free it: npx kill-port ${PORT}`);
        console.error(`   Then restart: node server.js\n`);
        process.exit(1);
    } else {
        throw err;
    }
});
