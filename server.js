const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const {
    createSessionToken,
    attachSession,
    requireSession,
    setSessionCookie,
    clearSessionCookie
} = require('./middleware/auth');
const { User } = require('./models/User');
const { Patient } = require('./models/Patient');
const { Prediction } = require('./models/Prediction');

const app = express();
const PORT = process.env.PORT || 3000;
const frontendDir = path.join(__dirname, 'frontend');

const DOCTOR_EMAIL = 'shahbazhaider@gmail.com';
const DOCTOR_PASSWORD = '128';

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '1.5mb' }));
app.use(attachSession);
app.use(express.static(frontendDir));

const users = [];
const patientsByUserId = {};
const predictionsByUserId = {};
const loginLogs = [];
const feedbacks = [];
const loginAttempts = new Map();

const pendingSignupOtp = new Map();
const pendingResetOtp = new Map();

(function seedAdmin() {
    const existing = users.find((u) => u.email === DOCTOR_EMAIL);
    if (!existing) {
        const adminUser = new User({ name: 'Shahbaz Haider', email: DOCTOR_EMAIL });
        adminUser.setPassword(DOCTOR_PASSWORD);
        users.push(adminUser);
        patientsByUserId[adminUser.id] = [];
        predictionsByUserId[adminUser.id] = [];
    }
})();

function isAdminUser(user) {
    return Boolean(user && String(user.email || '').trim().toLowerCase() === DOCTOR_EMAIL);
}

function serializeUserWithRole(userObj) {
    const base = userObj.toPublicJSON();
    return {
        ...base,
        role: isAdminUser(base) ? 'doctor' : 'patient_user'
    };
}

function requireDoctor(req, res, next) {
    if (!req.sessionUser || !req.sessionUser.id) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    const found = users.find((u) => u.id === req.sessionUser.id);
    if (!found || !isAdminUser(found)) {
        return res.status(403).json({ message: 'Administrator access required.' });
    }
    req.doctorAccount = found;
    next();
}

function recordLoginEvent(user, status) {
    loginLogs.unshift({
        id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userName: user ? user.name : 'Unknown',
        email: user ? user.email : 'unknown',
        role: user ? (isAdminUser(user) ? 'admin' : 'user') : 'guest',
        status,
        loggedAt: new Date().toISOString()
    });
    if (loginLogs.length > 200) loginLogs.pop();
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

function generateSixDigitOtp() {
    return String(crypto.randomInt(100000, 999999));
}

async function sendOtpToEmail(toEmail, otp, purposeLabel) {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const port = Number(process.env.SMTP_PORT || 587);

    if (!host || !user || !pass) {
        throw new Error('SMTP is not configured in .env. Add SMTP_HOST, SMTP_USER, and SMTP_PASS.');
    }

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
    });

    await transporter.sendMail({
        from: process.env.SMTP_FROM || user,
        to: toEmail,
        subject: `MedPulse AI - ${purposeLabel} Verification Code`,
        text: `Hello,\n\nYour ${purposeLabel} verification OTP code is: ${otp}\n\nThis code is valid for 10 minutes. If you did not request this, please ignore this email.\n\nMedPulse AI`,
        html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.5;">
                <h3>MedPulse AI Verification</h3>
                <p>Your <strong>${purposeLabel}</strong> OTP code is:</p>
                <p style="font-size: 22px; font-weight: bold; letter-spacing: 3px;">${otp}</p>
                <p>This code expires in 10 minutes.</p>
            </div>
        `
    });
}

app.get('/api/auth/me', (req, res) => {
    if (!req.sessionUser) {
        return res.status(401).json({ authenticated: false, user: null });
    }
    const found = users.find((u) => u.id === req.sessionUser.id);
    if (!found) {
        return res.status(401).json({ authenticated: false, user: null });
    }
    return res.json({ authenticated: true, user: serializeUserWithRole(found) });
});

app.post('/api/auth/signup', async (req, res) => {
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
    if (users.some((u) => u.email === cleanEmail)) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const otp = generateSixDigitOtp();
    pendingSignupOtp.set(cleanEmail, {
        name: cleanName,
        email: cleanEmail,
        password: String(password),
        otp,
        expiresAt: Date.now() + 10 * 60 * 1000
    });

    try {
        await sendOtpToEmail(cleanEmail, otp, 'Signup');
        return res.status(200).json({
            otpRequired: true,
            email: cleanEmail,
            message: 'OTP sent to your Gmail inbox. Check Gmail and enter the 6-digit code.'
        });
    } catch (err) {
        pendingSignupOtp.delete(cleanEmail);
        console.error('Signup OTP error:', err);
        return res.status(500).json({
            message: `Could not send email OTP: ${err.message}`
        });
    }
});

app.post('/api/auth/signup/verify-otp', (req, res) => {
    const { email, otp } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    const pending = pendingSignupOtp.get(cleanEmail);
    if (!pending) {
        return res.status(400).json({ message: 'No pending OTP request found. Please sign up again.' });
    }
    if (Date.now() > pending.expiresAt) {
        pendingSignupOtp.delete(cleanEmail);
        return res.status(400).json({ message: 'OTP expired. Please request a new OTP.' });
    }
    if (pending.otp !== cleanOtp) {
        return res.status(400).json({ message: 'Invalid OTP code.' });
    }

    if (users.some((u) => u.email === cleanEmail)) {
        pendingSignupOtp.delete(cleanEmail);
        return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    pendingSignupOtp.delete(cleanEmail);

    const user = new User({ name: pending.name, email: cleanEmail });
    user.setPassword(pending.password);
    users.push(user);
    patientsByUserId[user.id] = [];
    predictionsByUserId[user.id] = [];

    const safeUser = serializeUserWithRole(user);
    recordLoginEvent(safeUser, 'Verified OTP & Logged In');

    const token = createSessionToken({
        id: safeUser.id,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role
    });
    setSessionCookie(res, token);

    return res.status(201).json({ user: safeUser });
});

// Separate User Login (Rejects Admin account here so user & admin login stay distinct)
app.post('/api/auth/login', (req, res) => {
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

    const user = users.find((u) => u.email === cleanEmail);
    if (!user || !user.checkPassword(password)) {
        return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const safeUser = serializeUserWithRole(user);
    recordLoginEvent(safeUser, 'User Logged In');

    const token = createSessionToken({
        id: safeUser.id,
        email: safeUser.email,
        name: safeUser.name,
        role: safeUser.role
    });
    setSessionCookie(res, token);

    return res.json({ user: safeUser });
});

// Separate Admin Login
app.post('/api/auth/admin-login', (req, res) => {
    const rateKey = `admin:${req.ip || 'local'}:${String(req.body?.email || '').toLowerCase()}`;
    if (!checkRateLimit(rateKey)) {
        return res.status(429).json({ message: 'Too many login attempts. Please try again later.' });
    }

    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (cleanEmail !== DOCTOR_EMAIL || String(password || '') !== DOCTOR_PASSWORD) {
        return res.status(401).json({ message: 'Invalid admin credentials.' });
    }

    const adminUser = users.find((u) => u.email === DOCTOR_EMAIL);
    if (!adminUser) {
        return res.status(404).json({ message: 'Admin account not found.' });
    }

    const safeUser = serializeUserWithRole(adminUser);
    recordLoginEvent(safeUser, 'Admin Logged In');

    const token = createSessionToken({
        id: safeUser.id,
        email: safeUser.email,
        name: safeUser.name,
        role: 'doctor'
    });
    setSessionCookie(res, token);

    return res.json({ user: safeUser });
});

app.post('/api/auth/forgot-password/send-otp', async (req, res) => {
    const { email } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
        return res.status(404).json({ message: 'No account found with this email.' });
    }

    const otp = generateSixDigitOtp();
    pendingResetOtp.set(cleanEmail, {
        email: cleanEmail,
        otp,
        expiresAt: Date.now() + 10 * 60 * 1000
    });

    try {
        await sendOtpToEmail(cleanEmail, otp, 'Password Reset');
        return res.status(200).json({
            otpRequired: true,
            email: cleanEmail,
            message: 'OTP sent to your Gmail inbox. Check Gmail and enter the code.'
        });
    } catch (err) {
        pendingResetOtp.delete(cleanEmail);
        console.error('Reset OTP error:', err);
        return res.status(500).json({
            message: `Could not send email OTP: ${err.message}`
        });
    }
});

app.post('/api/auth/reset-password', (req, res) => {
    const { email, otp, newPassword } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanOtp = String(otp || '').trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!cleanOtp) {
        return res.status(400).json({ message: 'Please enter the OTP sent to your email.' });
    }
    if (!newPassword || String(newPassword).length < 3) {
        return res.status(400).json({ message: 'New password must be at least 3 characters.' });
    }

    const pending = pendingResetOtp.get(cleanEmail);
    if (!pending) {
        return res.status(400).json({ message: 'Please request an OTP first.' });
    }
    if (Date.now() > pending.expiresAt) {
        pendingResetOtp.delete(cleanEmail);
        return res.status(400).json({ message: 'OTP expired. Request a new OTP.' });
    }
    if (pending.otp !== cleanOtp) {
        return res.status(400).json({ message: 'Invalid OTP code.' });
    }

    const user = users.find((u) => u.email === cleanEmail);
    if (!user) {
        pendingResetOtp.delete(cleanEmail);
        return res.status(404).json({ message: 'No account found with this email.' });
    }

    user.setPassword(String(newPassword));
    pendingResetOtp.delete(cleanEmail);

    return res.json({ message: 'OTP verified. Password updated successfully.' });
});

app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(res);
    return res.json({ message: 'Logged out.' });
});

app.get('/api/records', requireSession, (req, res) => {
    const uid = req.sessionUser.id;
    return res.json({
        patients: patientsByUserId[uid] || [],
        reports: predictionsByUserId[uid] || []
    });
});

app.post('/api/predict', requireSession, (req, res) => {
    const uid = req.sessionUser.id;
    const body = req.body || {};

    if (!patientsByUserId[uid]) patientsByUserId[uid] = [];
    if (!predictionsByUserId[uid]) predictionsByUserId[uid] = [];

    const existingList = patientsByUserId[uid];
    const matchedPatient =
        (body.patientId && existingList.find((p) => p.id === body.patientId)) || null;

    const patient = new Patient({
        id: matchedPatient ? matchedPatient.id : undefined,
        userId: uid,
        name: body.patientName,
        age: body.age,
        gender: body.gender,
        pregnancyStatus: body.pregnancyStatus,
        medicalHistory: body.medicalHistory,
        reportFileName: body.reportFileName
    });

    const medicineToTake =
        body.assessment?.medicineToTake ||
        body.assessment?.suggestedMedicine ||
        'Paracetamol 500mg';
    const relatedMedicine =
        body.assessment?.relatedMedicine ||
        body.assessment?.title ||
        'General Relief';

    const filteredPatients = existingList.filter((p) => p.id !== patient.id);
    const updatedPatientObj = {
        ...patient.toJSON(),
        lastCondition: relatedMedicine,
        lastMedicineDraft: medicineToTake,
        visitsCount: matchedPatient ? (matchedPatient.visitsCount || 1) + 1 : 1
    };
    patientsByUserId[uid] = [updatedPatientObj, ...filteredPatients].slice(0, 50);

    const pred = new Prediction({
        patientId: patient.id,
        patientName: patient.name,
        age: patient.age,
        ageCategory: patient.ageCategory,
        gender: patient.gender,
        pregnancyStatus: patient.pregnancyStatus,
        medicalHistory: patient.medicalHistory,
        symptoms: Array.isArray(body.symptoms) ? body.symptoms : [],
        disease: {
            ...(body.assessment || {}),
            medicineToTake,
            relatedMedicine
        }
    });

    const record = {
        ...pred.toJSON(),
        ownerEmail: req.sessionUser.email,
        ownerName: req.sessionUser.name,
        pastHistorySummary: body.pastHistorySummary || ''
    };

    predictionsByUserId[uid] = [record, ...(predictionsByUserId[uid] || [])].slice(0, 100);

    return res.status(201).json({
        patient: updatedPatientObj,
        prediction: record
    });
});

app.delete('/api/records', requireSession, (req, res) => {
    const uid = req.sessionUser.id;
    predictionsByUserId[uid] = [];
    return res.json({ message: 'Reports cleared for your account.' });
});

app.post('/api/feedback', requireSession, (req, res) => {
    const { message, patientName } = req.body || {};
    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) {
        return res.status(400).json({ message: 'Please enter feedback text.' });
    }

    const item = {
        id: `FB-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userName: req.sessionUser.name || 'User',
        userEmail: req.sessionUser.email || '',
        patientName: String(patientName || '').trim(),
        message: cleanMsg,
        createdAt: new Date().toISOString()
    };

    feedbacks.unshift(item);
    if (feedbacks.length > 200) feedbacks.pop();

    return res.status(201).json({ feedback: item });
});

app.get('/api/doctor/overview', requireDoctor, (req, res) => {
    const allReports = [];
    const allPatients = [];

    Object.keys(predictionsByUserId).forEach((uid) => {
        const owner = users.find((u) => u.id === uid);
        (predictionsByUserId[uid] || []).forEach((rep) => {
            allReports.push({
                ...rep,
                _ownerId: uid,
                _ownerEmail: owner ? owner.email : rep.ownerEmail || 'unknown',
                _ownerName: owner ? owner.name : rep.ownerName || 'User'
            });
        });
    });

    Object.keys(patientsByUserId).forEach((uid) => {
        const owner = users.find((u) => u.id === uid);
        (patientsByUserId[uid] || []).forEach((pat) => {
            allPatients.push({
                ...pat,
                _ownerEmail: owner ? owner.email : 'unknown'
            });
        });
    });

    return res.json({
        stats: {
            totalUsers: users.length,
            totalPatients: allPatients.length,
            totalReports: allReports.length,
            totalFeedbacks: feedbacks.length
        },
        loginLogs,
        reports: allReports,
        feedbacks
    });
});

app.delete('/api/doctor/logs', requireDoctor, (req, res) => {
    loginLogs.length = 0;
    return res.json({ message: 'Login logs cleared.' });
});

app.delete('/api/doctor/feedbacks', requireDoctor, (req, res) => {
    feedbacks.length = 0;
    return res.json({ message: 'Feedbacks cleared.' });
});

app.delete('/api/doctor/reports/:id', requireDoctor, (req, res) => {
    const targetId = req.params.id;
    Object.keys(predictionsByUserId).forEach((uid) => {
        predictionsByUserId[uid] = (predictionsByUserId[uid] || []).filter((r) => r.id !== targetId);
    });
    return res.json({ message: 'Checkup record deleted.' });
});

app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});