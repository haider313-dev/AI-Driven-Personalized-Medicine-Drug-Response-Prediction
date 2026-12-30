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

app.set('trust proxy', 1);
mongoose.set('bufferCommands', false);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1.5mb' }));
app.use(attachSession);
app.use(express.static(frontendDir));

const localStore = {
    users: [],
    patients: [],
    predictions: [],
    loginLogs: [],
    feedbacks: [],
    appointments: []
};

function isDbReady() {
    return mongoose.connection.readyState === 1;
}

async function connectMongoDB() {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI || process.env.MONGO_URL;
    if (!uri) {
        console.warn('MONGO_URI is not set; skipping MongoDB connection (running in local memory mode).');
        return;
    }
    try {
        await mongoose.connect(uri);
        console.log('MongoDB connected successfully');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
    }
}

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
    allergies: { type: String, default: '' },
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
    allergies: { type: String, default: '' },
    pastCheckups: { type: Array, default: [] },
    suggestedTests: { type: [String], default: [] },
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

const appointmentSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    userEmail: { type: String, default: '' },
    patientName: { type: String, required: true },
    age: { type: mongoose.Schema.Types.Mixed, default: '' },
    gender: { type: String, default: '' },
    pregnancyStatus: { type: String, default: '' },
    allergies: { type: String, default: '' },
    symptoms: { type: [String], default: [] },
    doctorName: { type: String, required: true },
    specialty: { type: String, default: '' },
    location: { type: String, default: '' },
    timing: { type: String, default: '' },
    smsMessage: { type: String, required: true },
    status: { type: String, default: 'Pending' },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
const PatientModel = mongoose.models.Patient || mongoose.model('Patient', patientRecordSchema);
const PredictionModel = mongoose.models.Prediction || mongoose.model('Prediction', predictionRecordSchema);
const LoginLogModel = mongoose.models.LoginLog || mongoose.model('LoginLog', loginLogSchema);
const FeedbackModel = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);
const AppointmentModel = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);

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

function ensureLocalAdminSeeded() {
    const existing = localStore.users.find((u) => u.email === DOCTOR_EMAIL);
    if (!existing) {
        localStore.users.push({
            id: `USR-${Date.now()}-ADMIN`,
            name: 'Shahbaz Haider',
            email: DOCTOR_EMAIL,
            passwordHash: hashPassword(DOCTOR_PASSWORD),
            createdAt: new Date().toISOString()
        });
    }
}

async function ensureAdminSeeded() {
    ensureLocalAdminSeeded();
    if (!isDbReady()) return;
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

async function findUserById(userId) {
    if (isDbReady()) return await UserModel.findOne({ id: userId });
    return localStore.users.find((u) => u.id === userId) || null;
}

async function findUserByEmail(email) {
    if (isDbReady()) return await UserModel.findOne({ email });
    return localStore.users.find((u) => u.email === email) || null;
}

async function createUserRecord(doc) {
    if (isDbReady()) return await UserModel.create(doc);
    localStore.users.push(doc);
    return doc;
}

async function requireDoctor(req, res, next) {
    try {
        if (!req.sessionUser || !req.sessionUser.id) {
            return res.status(401).json({ message: 'Authentication required.' });
        }
        const found = await findUserById(req.sessionUser.id);
        if (found && !isAdminUser(found)) {
            return res.status(403).json({ message: 'Administrator access required.' });
        }
        if (!found && req.sessionUser.role !== 'doctor') {
            return res.status(403).json({ message: 'Administrator access required.' });
        }
        req.doctorAccount = found || req.sessionUser;
        next();
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
}

async function recordLoginEvent(user, status) {
    const logDoc = {
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userName: user ? user.name : 'Unknown',
        email: user ? user.email : 'unknown',
        role: user ? (isAdminUser(user) ? 'admin' : 'user') : 'guest',
        status,
        loggedAt: new Date().toISOString()
    };
    try {
        if (isDbReady()) await LoginLogModel.create(logDoc);
        else localStore.loginLogs.unshift(logDoc);
    } catch (err) {
        console.error('Login log save error:', err.message);
        localStore.loginLogs.unshift(logDoc);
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

app.get('/api/auth/me', async (req, res) => {
    try {
        if (!req.sessionUser) return res.status(401).json({ authenticated: false, user: null });
        const found = await findUserById(req.sessionUser.id);
        if (found) return res.json({ authenticated: true, user: toPublicUser(found) });
        return res.json({
            authenticated: true,
            user: {
                id: req.sessionUser.id,
                name: req.sessionUser.name || 'User',
                email: String(req.sessionUser.email || '').toLowerCase(),
                role: req.sessionUser.role || (isAdminUser(req.sessionUser) ? 'doctor' : 'patient_user')
            }
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// Direct signup (NO OTP)
app.post('/api/auth/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (!name || String(name).trim().length < 2) return res.status(400).json({ message: 'Valid name is required.' });
        if (!email || !String(email).includes('@')) return res.status(400).json({ message: 'Valid email is required.' });
        if (!password || String(password).length < 3) return res.status(400).json({ message: 'Password must be at least 3 characters.' });

        const cleanName = String(name).trim();
        const cleanEmail = String(email).trim().toLowerCase();

        if (cleanEmail === DOCTOR_EMAIL) {
            return res.status(409).json({ message: 'This email address is reserved for Admin login.' });
        }

        const existing = await findUserByEmail(cleanEmail);
        if (existing) return res.status(409).json({ message: 'An account with this email already exists.' });

        const created = await createUserRecord({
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
        setSessionCookie(res, token, req);
        return res.status(201).json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// Direct password reset (NO OTP)
app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const newPassword = String(req.body?.newPassword || req.body?.password || '');
        if (!email || !email.includes('@')) return res.status(400).json({ message: 'Valid email is required.' });
        if (newPassword.length < 3) return res.status(400).json({ message: 'Password must be at least 3 characters.' });
        if (email === DOCTOR_EMAIL) return res.status(403).json({ message: 'Admin password cannot be reset here.' });

        const newHash = hashPassword(newPassword);
        if (isDbReady()) {
            const updated = await UserModel.findOneAndUpdate({ email }, { $set: { passwordHash: newHash } }, { new: true });
            if (!updated) return res.status(404).json({ message: 'Account not found.' });
        } else {
            const u = localStore.users.find((x) => x.email === email);
            if (!u) return res.status(404).json({ message: 'Account not found.' });
            u.passwordHash = newHash;
        }
        return res.json({ message: 'Password updated successfully.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const rateKey = `${req.ip || 'local'}:${String(req.body?.email || '').toLowerCase()}`;
        if (!checkRateLimit(rateKey)) return res.status(429).json({ message: 'Too many login attempts.' });

        const { email, password } = req.body || {};
        if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });

        const cleanEmail = String(email).trim().toLowerCase();
        if (cleanEmail === DOCTOR_EMAIL) {
            return res.status(403).json({ message: 'Please use the Admin Login page for administrator access.' });
        }

        const user = await findUserByEmail(cleanEmail);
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
        setSessionCookie(res, token, req);
        return res.json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/admin-login', async (req, res) => {
    try {
        const rateKey = `admin:${req.ip || 'local'}:${String(req.body?.email || '').toLowerCase()}`;
        if (!checkRateLimit(rateKey)) return res.status(429).json({ message: 'Too many login attempts.' });

        const { email, password } = req.body || {};
        const cleanEmail = String(email || '').trim().toLowerCase();
        if (cleanEmail !== DOCTOR_EMAIL || String(password || '') !== DOCTOR_PASSWORD) {
            return res.status(401).json({ message: 'Invalid admin credentials.' });
        }

        let adminUser = await findUserByEmail(DOCTOR_EMAIL);
        if (!adminUser) {
            await ensureAdminSeeded();
            adminUser = await findUserByEmail(DOCTOR_EMAIL);
        }
        if (!adminUser) return res.status(404).json({ message: 'Admin account not found.' });

        const safeUser = toPublicUser(adminUser);
        await recordLoginEvent(safeUser, 'Admin Logged In');

        const token = createSessionToken({
            id: safeUser.id,
            email: safeUser.email,
            name: safeUser.name,
            role: 'doctor'
        });
        setSessionCookie(res, token, req);
        return res.json({ user: safeUser });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res, req);
    return res.json({ message: 'Logged out.' });
});

app.get('/api/records', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        if (isDbReady()) {
            const [patients, reports, appointments] = await Promise.all([
                PatientModel.find({ userId: uid }).sort({ _id: -1 }).limit(50).lean(),
                PredictionModel.find({ userId: uid }).sort({ _id: -1 }).limit(100).lean(),
                AppointmentModel.find({ userId: uid }).sort({ _id: -1 }).limit(50).lean()
            ]);
            return res.json({ patients, reports, appointments });
        }
        return res.json({
            patients: localStore.patients.filter((p) => p.userId === uid).slice(0, 50),
            reports: localStore.predictions.filter((r) => r.userId === uid).slice(0, 100),
            appointments: localStore.appointments.filter((a) => a.userId === uid).slice(0, 50)
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/predict', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        const body = req.body || {};

        let matchedPatient = null;
        if (body.patientId) {
            if (isDbReady()) {
                matchedPatient = await PatientModel.findOne({ userId: uid, id: body.patientId }).lean();
            } else {
                matchedPatient = localStore.patients.find((p) => p.userId === uid && p.id === body.patientId) || null;
            }
        }

        const patientId = matchedPatient ? matchedPatient.id : `PAT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const medicineToTake = body.assessment?.medicineToTake || body.assessment?.suggestedMedicine || 'No Direct Medicine (Doctor Review Required)';
        const relatedMedicine = body.assessment?.relatedMedicine || body.assessment?.title || 'Symptom Evaluation';

        const numericAge = Number(body.age);
        const ageCategory =
            body.ageCategory ||
            (!Number.isNaN(numericAge) && numericAge >= 0
                ? numericAge < 13 ? 'Child' : numericAge < 60 ? 'Adult' : 'Older Adult'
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
            allergies: body.allergies || '',
            reportFileName: body.reportFileName || '',
            lastCondition: relatedMedicine,
            lastMedicineDraft: medicineToTake,
            visitsCount: matchedPatient ? (matchedPatient.visitsCount || 1) + 1 : 1,
            updatedAt: new Date().toISOString()
        };

        if (isDbReady()) {
            await PatientModel.findOneAndUpdate(
                { userId: uid, id: patientId },
                { $set: patientPayload },
                { upsert: true, new: true }
            );
        } else {
            const idx = localStore.patients.findIndex((p) => p.userId === uid && p.id === patientId);
            if (idx >= 0) localStore.patients[idx] = patientPayload;
            else localStore.patients.unshift(patientPayload);
        }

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
            allergies: patientPayload.allergies,
            pastCheckups: Array.isArray(body.pastCheckups) ? body.pastCheckups : [],
            suggestedTests: Array.isArray(body.suggestedTests) ? body.suggestedTests : [],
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

        if (isDbReady()) {
            const savedPrediction = await PredictionModel.create(predictionPayload);
            return res.status(201).json({ patient: patientPayload, prediction: savedPrediction.toObject() });
        }

        localStore.predictions.unshift(predictionPayload);
        return res.status(201).json({ patient: patientPayload, prediction: predictionPayload });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// Appointment booking -> MongoDB
app.post('/api/appointments', requireSession, async (req, res) => {
    try {
        const body = req.body || {};
        const doctorName = String(body.doctorName || '').trim();
        const patientName = String(body.patientName || req.sessionUser.name || 'Patient').trim();
        if (!doctorName) return res.status(400).json({ message: 'Doctor selection is required.' });

        const smsMessage =
            String(body.smsMessage || '').trim() ||
            `Appointment SMS: Patient ${patientName} (${body.age || '-'} yrs, ${body.gender || '-'}) requested appointment with ${doctorName} (${body.location || ''}, ${body.timing || ''}). Symptoms: ${(body.symptoms || []).join(', ')}. Allergies: ${body.allergies || 'None'}.`;

        const appt = {
            id: `APT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: req.sessionUser.id,
            userEmail: req.sessionUser.email || '',
            patientName,
            age: body.age ?? '',
            gender: body.gender || '',
            pregnancyStatus: body.pregnancyStatus || '',
            allergies: body.allergies || '',
            symptoms: Array.isArray(body.symptoms) ? body.symptoms : [],
            doctorName,
            specialty: String(body.specialty || '').trim(),
            location: String(body.location || '').trim(),
            timing: String(body.timing || '').trim(),
            smsMessage,
            status: 'Booked',
            createdAt: new Date().toISOString()
        };

        if (isDbReady()) {
            const saved = await AppointmentModel.create(appt);
            return res.status(201).json({ appointment: saved.toObject() });
        }

        localStore.appointments.unshift(appt);
        return res.status(201).json({ appointment: appt });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.get('/api/appointments', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        if (isDbReady()) {
            const rows = await AppointmentModel.find({ userId: uid }).sort({ _id: -1 }).lean();
            return res.json({ appointments: rows });
        }
        return res.json({ appointments: localStore.appointments.filter((a) => a.userId === uid) });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/records', requireSession, async (req, res) => {
    try {
        const uid = req.sessionUser.id;
        if (isDbReady()) await PredictionModel.deleteMany({ userId: uid });
        else localStore.predictions = localStore.predictions.filter((r) => r.userId !== uid);
        return res.json({ message: 'Reports cleared for your account.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.post('/api/feedback', requireSession, async (req, res) => {
    try {
        const { message, patientName } = req.body || {};
        const cleanMsg = String(message || '').trim();
        if (!cleanMsg) return res.status(400).json({ message: 'Please enter feedback text.' });

        const item = {
            id: `FB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userName: req.sessionUser.name || 'User',
            userEmail: req.sessionUser.email || '',
            patientName: String(patientName || '').trim(),
            message: cleanMsg,
            createdAt: new Date().toISOString()
        };

        if (isDbReady()) {
            const created = await FeedbackModel.create(item);
            return res.status(201).json({ feedback: created.toObject() });
        }
        localStore.feedbacks.unshift(item);
        return res.status(201).json({ feedback: item });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.get('/api/doctor/overview', requireDoctor, async (req, res) => {
    try {
        if (isDbReady()) {
            const [usersList, patientsList, reportsList, logsList, feedbacksList, appointmentsList] = await Promise.all([
                UserModel.find().lean(),
                PatientModel.find().lean(),
                PredictionModel.find().sort({ _id: -1 }).lean(),
                LoginLogModel.find().sort({ _id: -1 }).limit(200).lean(),
                FeedbackModel.find().sort({ _id: -1 }).limit(200).lean(),
                AppointmentModel.find().sort({ _id: -1 }).limit(200).lean()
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
                    totalFeedbacks: feedbacksList.length,
                    totalAppointments: appointmentsList.length
                },
                loginLogs: logsList,
                reports: allReports,
                feedbacks: feedbacksList,
                appointments: appointmentsList
            });
        }

        const userMap = new Map(localStore.users.map((u) => [u.id, u]));
        const allReports = localStore.predictions.map((rep) => {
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
                totalUsers: localStore.users.length,
                totalPatients: localStore.patients.length,
                totalReports: allReports.length,
                totalFeedbacks: localStore.feedbacks.length,
                totalAppointments: localStore.appointments.length
            },
            loginLogs: localStore.loginLogs.slice(0, 200),
            reports: allReports,
            feedbacks: localStore.feedbacks.slice(0, 200),
            appointments: localStore.appointments.slice(0, 200)
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/logs', requireDoctor, async (req, res) => {
    try {
        if (isDbReady()) await LoginLogModel.deleteMany({});
        else localStore.loginLogs = [];
        return res.json({ message: 'Login logs cleared.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/feedbacks', requireDoctor, async (req, res) => {
    try {
        if (isDbReady()) await FeedbackModel.deleteMany({});
        else localStore.feedbacks = [];
        return res.json({ message: 'Feedbacks cleared.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/reports/:id', requireDoctor, async (req, res) => {
    try {
        if (isDbReady()) await PredictionModel.deleteOne({ id: req.params.id });
        else localStore.predictions = localStore.predictions.filter((r) => r.id !== req.params.id);
        return res.json({ message: 'Checkup record deleted.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.delete('/api/doctor/appointments/:id', requireDoctor, async (req, res) => {
    try {
        if (isDbReady()) await AppointmentModel.deleteOne({ id: req.params.id });
        else localStore.appointments = localStore.appointments.filter((a) => a.id !== req.params.id);
        return res.json({ message: 'Appointment deleted.' });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
});

async function startServer() {
    ensureLocalAdminSeeded();
    await connectMongoDB();
    if (isDbReady()) await ensureAdminSeeded();
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer();
