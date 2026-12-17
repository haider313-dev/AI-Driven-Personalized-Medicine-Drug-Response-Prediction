const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
require('dotenv').config();

const {
    createSessionToken,
    attachSession,
    requireSession,
    setSessionCookie,
    clearSessionCookie
} = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;
const frontendDir = path.join(__dirname, 'frontend');

const DOCTOR_EMAIL = 'shahbazhaider@gmail.com';
const DOCTOR_PASSWORD = '128';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1.5mb' }));
app.use(attachSession);
app.use(express.static(frontendDir));

// ---------------- MONGODB CONNECTION ----------------
async function connectMongoDB() {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI || process.env.MONGO_URL;
    if (!uri) {
        console.warn('MONGO_URI is not set; skipping MongoDB connection.');
        return;
    }
    try {
        await mongoose.connect(uri);
        console.log('MongoDB connected successfully');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
    }
}

// ---------------- MONGOOSE SCHEMAS & MODELS ----------------
function hashPassword(plainPassword, salt) {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(String(plainPassword), actualSalt, 64).toString('hex');
    return `${actualSalt}:${hash}`;
}

function verifyPassword(plainPassword, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, originalHash] = storedHash.split(':');
    const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(originalHash, 'hex'), Buffer.from(derived, 'hex'));
}

const userSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

const patientRecordSchema = new mongoose.Schema({
    id: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, default: '' },
    age: { type: mongoose.Schema.Types.Mixed, default: '' },
    ageCategory: { type: String, default: '' },
    gender: { type: String, default: '' },
    pregnancyStatus: { type: String, default: '' },
    medicalHistory: { type: String, default: '' },
    reportFileName: { type: String, default: '' },
    lastCondition: { type: String, default: '' },
    lastMedicineDraft: { type: String, default: '' },
    visitsCount: { type: Number, default: 1 },
    updatedAt: { type: String, default: () => new Date().toISOString() }
});

const predictionRecordSchema = new mongoose.Schema({
    id: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    patientId: { type: String, default: '' },
    patientName: { type: String, default: '' },
    age: { type: mongoose.Schema.Types.Mixed, default: '' },
    ageCategory: { type: String, default: '' },
    gender: { type: String, default: '' },
    pregnancyStatus: { type: String, default: '' },
    medicalHistory: { type: String, default: '' },
    symptoms: { type: [String], default: [] },
    disease: { type: mongoose.Schema.Types.Mixed, default: {} },
    ownerEmail: { type: String, default: '' },
    ownerName: { type: String, default: '' },
    pastHistorySummary: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

const loginLogSchema = new mongoose.Schema({
    id: { type: String, required: true },
    userName: { type: String, default: 'Unknown' },
    email: { type: String, default: 'unknown' },
    role: { type: String, default: 'user' },
    status: { type: String, default: '' },
    loggedAt: { type: String, default: () => new Date().toISOString() }
});

const feedbackSchema = new mongoose.Schema({
    id: { type: String, required: true },
    userName: { type: String, default: 'User' },
    userEmail: { type: String, default: '' },
    patientName: { type: String, default: '' },
    message: { type: String, required: true },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const PatientModel = mongoose.models.Patient || mongoose.model('Patient', patientRecordSchema);
const PredictionModel = mongoose.models.Prediction || mongoose.model('Prediction', predictionRecordSchema);
const LoginLogModel = mongoose.models.LoginLog || mongoose.model('LoginLog', loginLogSchema);
const FeedbackModel = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);

const loginAttempts = new Map();

function isAdminUser(user) {
    return Boolean(user && String(user.email || '').trim().toLowerCase() === DOCTOR_EMAIL);
}

function toPublicUser(userDoc) {
    const email = String(userDoc.email || '').trim().toLowerCase();
    return {
        id: userDoc.id,
        name: userDoc.name,
        email,
        createdAt: userDoc.createdAt,
        role: isAdminUser({ email }) ? 'doctor' : 'patient_user'
    };
}

async function ensureAdminSeeded() {
    const existing = await UserModel.findOne({ email: DOCTOR_EMAIL });
    if (!existing) {
        await UserModel.create({
            id: `USR-${Date.now()}-ADMIN`,
            name: 'Shahbaz Haider',
            email: DOCTOR_EMAIL,
            passwordHash: hashPassword(DOCTOR_PASSWORD),
            createdAt: new Date().toISOString()
        });
    }
}

async function requireDoctor(req, res, next) {
    try {
        if (!req.sessionUser || !req.sessionUser.id) {
            return res.status(401).json({ message: 'Authentication required.' });
        }
        const found = await UserModel.findOne({ id: req.sessionUser.id });
        if (!found || !isAdminUser(found)) {
            return res.status(403).json({ message: 'Administrator access required.' });
        }
        req.doctorAccount = found;
        next();
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

async function recordLoginEvent(user, status) {
    try {
        await LoginLogModel.create({
            id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userName: user ? user.name : 'Unknown',
            email: user ? user.email : 'unknown',
            role: user ? (isAdminUser(user) ? 'admin' : 'user') : 'guest',
            status,
            loggedAt: new Date().toISOString()
        });
    } catch (err) {
        console.error('Login log save error:', err.message);
    }
}

function checkRateLimit(ipKey) {
    const now = Date.now();
    const windowMs = 15 * 60 * 1000;
    const maxAttempts = 25;
    const entry = loginAttempts.get(ipKey) || { count: 0, resetAt: now + windowMs };
    if (now > entry.resetAt) {
        entry.count = 0;
        entry.resetAt = now + windowMs;
    }
    entry.count += 1;
    loginAttempts.set(ipKey, entry);
    return entry.count <= maxAttempts;
}

// ---------------- AUTH ROUTES ----------------
app.get('/api/auth/me', async (req, res) => {
    try {
        if (!req.sessionUser) {
            return res.status(401).json({ authenticated: false, user: null });
        }
        const found = await UserModel.findOne({ id: req.sessionUser.id });
        if (!found) {
            return res.status(401).json({ authenticated: false, user: null });
        }
        return res.json({ authenticated: true, user: toPublicUser(found) });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (!name || String(name).trim().length < 2) {
            return res.status(400).json({ message: 'Valid name is required.' });
        }
        if (!email || !String(email).includes('@')) {
            return res.status(400).json({ message: 'Valid email is required.' });
        }
        if (!password || String(password).length < 3) {
            return res.status(400).json({ message: 'Password must be at least 3 characters.' });
        }

        const cleanName = String(name).trim();
        const cleanEmail = String(email).trim().toLowerCase();

        if (cleanEmail === DOCTOR_EMAIL) {
            return res.status(409).json({ message: 'This email address is reserved for Admin login.' });
        }

        const existing = await UserModel.findOne({ email: cleanEmail });
        if (existing) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
        }

        const created = await UserModel.create({
            id: `USR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            name: cleanName,
            email: cleanEmail,
            passwordHash: hashPassword(String(password)),
            createdAt: new Date().toISOString()
        });

        const safeUser = toPublicUser(created);
        await recordLoginEvent(safeUser, 'Signed Up & Logged In');

        const token = createSessionToken({
            id: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: safeUser.role
        });
        setSessionCookie(res, token);

        return res.status(201).json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const rateKey = `${req.ip || 'local'}:${String(req.body?.email || '').toLowerCase()}`;
        if (!checkRateLimit(rateKey)) {
            return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
        }

        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const cleanEmail = String(email).trim().toLowerCase();
        if (cleanEmail === DOCTOR_EMAIL) {
            return res.status(403).json({ message: 'Please use the Admin Login page for administrator access.' });
        }

        const user = await UserModel.findOne({ email: cleanEmail });
        if (!user || !verifyPassword(password, user.passwordHash)) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const safeUser = toPublicUser(user);
        await recordLoginEvent(safeUser, 'User Logged In');

        const token = createSessionToken({
            id: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: safeUser.role
        });
        setSessionCookie(res, token);

        return res.json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/admin-login', async (req, res) => {
    try {
        const rateKey = `admin:${req.ip || 'local'}:${String(req.body?.email || '').toLowerCase()}`;
        if (!checkRateLimit(rateKey)) {
            return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
        }

        const { email, password } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();

        if (cleanEmail !== DOCTOR_EMAIL || String(password || '') !== DOCTOR_PASSWORD) {
            return res.status(401).json({ message: 'Invalid admin credentials.' });
        }

        const adminUser = await UserModel.findOne({ email: DOCTOR_EMAIL });
        if (!adminUser) {
            return res.status(404).json({ message: 'Admin account not found.' });
        }

        const safeUser = toPublicUser(adminUser);
        await recordLoginEvent(safeUser, 'Admin Logged In');

        const token = createSessionToken({
            id: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: 'doctor'
        });
        setSessionCookie(res, token);

        return res.json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res);
    return res.json({ message: 'Logged out.' });
});

// ---------------- RECORDS & PREDICTIONS ----------------
app.get('/api/records', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        const patients = await PatientModel.find({ userId: uid }).sort({ _id: -1 }).limit(50).lean();
        const reports = await PredictionModel.find({ userId: uid }).sort({ _id: -1 }).limit(100).lean();
        return res.json({ patients, reports });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/predict', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        const body = req.body || {};

        const matchedPatient = body.patientId
            ? await PatientModel.findOne({ userId: uid, id: body.patientId }).lean()
            : null;

        const patientId = matchedPatient
            ? matchedPatient.id
            : `PAT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

        const medicineToTake =
            body.assessment?.medicineToTake ||
            body.assessment?.suggestedMedicine ||
            'Paracetamol 500mg';
        const relatedMedicine =
            body.assessment?.relatedMedicine ||
            body.assessment?.title ||
            'General Relief';

        const numericAge = Number(body.age);
        const ageCategory =
            body.ageCategory ||
            (!Number.isNaN(numericAge) && numericAge > 0
                ? numericAge < 13
                    ? 'Child'
                    : numericAge < 60
                    ? 'Adult'
                    : 'Senior'
                : 'General');

        const patientPayload = {
            id: patientId,
            userId: uid,
            name: body.patientName || 'Patient',
            age: body.age ?? '',
            ageCategory,
            gender: body.gender || '',
            pregnancyStatus: body.pregnancyStatus || '',
            medicalHistory: body.medicalHistory || '',
            reportFileName: body.reportFileName || '',
            lastCondition: relatedMedicine,
            lastMedicineDraft: medicineToTake,
            visitsCount: matchedPatient ? (matchedPatient.visitsCount || 1) + 1 : 1,
            updatedAt: new Date().toISOString()
        };

        await PatientModel.findOneAndUpdate(
            { userId: uid, id: patientId },
            { $set: patientPayload },
            { upsert: true, new: true }
        );

        const predictionPayload = {
            id: `PRD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: uid,
            patientId,
            patientName: patientPayload.name,
            age: patientPayload.age,
            ageCategory: patientPayload.ageCategory,
            gender: patientPayload.gender,
            pregnancyStatus: patientPayload.pregnancyStatus,
            medicalHistory: patientPayload.medicalHistory,
            symptoms: Array.isArray(body.symptoms) ? body.symptoms : [],
            disease: {
                ...(body.assessment || {}),
                medicineToTake,
                relatedMedicine
            },
            ownerEmail: req.sessionUser.email,
            ownerName: req.sessionUser.name,
            pastHistorySummary: body.pastHistorySummary || '',
            createdAt: new Date().toISOString()
        };

        const savedPrediction = await PredictionModel.create(predictionPayload);

        return res.status(201).json({
            patient: patientPayload,
            prediction: savedPrediction.toObject()
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/records', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        await PredictionModel.deleteMany({ userId: uid });
        return res.json({ message: 'Reports cleared for your account.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// ---------------- FEEDBACK ----------------
app.post('/api/feedback', requireSession, async (req, res) => {
    try {
        const { message, patientName } = req.body || {};
        const cleanMsg = String(message || '').trim();
        if (!cleanMsg) {
            return res.status(400).json({ message: 'Please enter feedback text.' });
        }

        const item = await FeedbackModel.create({
            id: `FB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userName: req.sessionUser.name || 'User',
            userEmail: req.sessionUser.email || '',
            patientName: String(patientName || '').trim(),
            message: cleanMsg,
            createdAt: new Date().toISOString()
        });

        return res.status(201).json({ feedback: item.toObject() });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// ---------------- DOCTOR / ADMIN ROUTES ----------------
app.get('/api/doctor/overview', requireDoctor, async (req, res) => {
    try {
        const [usersList, patientsList, reportsList, logsList, feedbacksList] = await Promise.all([
            UserModel.find().lean(),
            PatientModel.find().lean(),
            PredictionModel.find().sort({ _id: -1 }).lean(),
            LoginLogModel.find().sort({ _id: -1 }).limit(200).lean(),
            FeedbackModel.find().sort({ _id: -1 }).limit(200).lean()
        ]);

        const userMap = new Map(usersList.map((u) => [u.id, u]));

        const allReports = reportsList.map((rep) => {
            const owner = userMap.get(rep.userId);
            return {
                ...rep,
                _ownerId: rep.userId,
                _ownerEmail: owner ? owner.email : rep.ownerEmail || 'unknown',
                _ownerName: owner ? owner.name : rep.ownerName || 'User'
            };
        });

        return res.json({
            stats: {
                totalUsers: usersList.length,
                totalPatients: patientsList.length,
                totalReports: allReports.length,
                totalFeedbacks: feedbacksList.length
            },
            loginLogs: logsList,
            reports: allReports,
            feedbacks: feedbacksList
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/logs', requireDoctor, async (req, res) => {
    try {
        await LoginLogModel.deleteMany({});
        return res.json({ message: 'Login logs cleared.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/feedbacks', requireDoctor, async (req, res) => {
    try {
        await FeedbackModel.deleteMany({});
        return res.json({ message: 'Feedbacks cleared.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/reports/:id', requireDoctor, async (req, res) => {
    try {
        await PredictionModel.deleteOne({ id: req.params.id });
        return res.json({ message: 'Checkup record deleted.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// ---------------- SPA FALLBACK & START ----------------
app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
});

async function startServer() {
    await connectMongoDB();
    if (mongoose.connection.readyState === 1) {
        await ensureAdminSeeded();
    }
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer();
