/* =========================================================
   MedPulse AI — Complete frontend/app.js
   - Auto-routes /api/* to Railway backend on Vercel production
   - Connected to /uploads/ Datasets (Disease + Medicine + Lab)
   - Dynamic Dataset-Driven Medicine Matching (No Repetitive Fallback)
   - Report Upload Removed (Symptoms + Dataset Matching)
   - Direct Forgot Password (Email + New Password, No OTP)
   - User Feedback Box + Full Admin Panel (Stats, Logs, Feedbacks)
   ========================================================= */

const API_BASE_URL = window.location.hostname.includes('vercel.app')
    ? 'https://ai-driven-personalized-medicine-drug-response-pr-production.up.railway.app'
    : '';

const UPLOADS_BASE_PATH = 'uploads';
const UPLOAD_DATASET_FILES = {
    diseases: `${UPLOADS_BASE_PATH}/Disease_symptom_and_patient_profile_dataset.csv`,
    medicines: `${UPLOADS_BASE_PATH}/medicine_dataset.csv`,
    heart: `${UPLOADS_BASE_PATH}/heart.csv`,
    hepatitis: `${UPLOADS_BASE_PATH}/HepatitisCdata.csv`,
    insights: `${UPLOADS_BASE_PATH}/kantesti_global_health_insights_2025_2026.csv`,
    compounds: `${UPLOADS_BASE_PATH}/Compounds-annotation.csv`,
    gdsc: `${UPLOADS_BASE_PATH}/GDSC_DATASET.csv`,
    gdsc2: `${UPLOADS_BASE_PATH}/GDSC2-dataset.csv`,
    cellLines: `${UPLOADS_BASE_PATH}/Cell_Lines_Details.xlsx`
};

const SYMPTOM_OPTIONS = [
    'High Fever',
    'Low-Grade Fever / Chills',
    'Dry Cough',
    'Wet Cough / Phlegm',
    'Sore Throat',
    'Runny / Stuffy Nose',
    'Mild Headache',
    'Severe Headache',
    'Chest Pain / Tightness',
    'Shortness of Breath',
    'Palpitations / Fast Heartbeat',
    'Stomach Pain / Acidity',
    'Bloating / Indigestion',
    'Nausea / Vomiting',
    'Loose Motions / Diarrhea',
    'Constipation',
    'Body Aches / Fatigue',
    'Joint / Muscle Pain',
    'Dizziness / High BP',
    'Lightheadedness / Fainting Feel',
    'Frequent Urination / Thirst',
    'Burning / Painful Urination',
    'Skin Rash / Itching',
    'Yellowish Eyes / Liver Discomfort'
];

const URGENT_TEST_SYMPTOMS = new Set([
    'Chest Pain / Tightness',
    'Shortness of Breath',
    'Yellowish Eyes / Liver Discomfort',
    'Frequent Urination / Thirst',
    'Burning / Painful Urination'
]);

const MEDICINE_PROFILES = [
    {
        id: 'fever-headache-med',
        title: 'Fever / Headache / Body Ache',
        medicineToTake: 'Paracetamol 500mg',
        duration: '2-3 Days',
        schedule: '1 tablet when needed (max 3-4/day in adults)',
        warningSigns: '⚠️ Take only recommended dose and rest with fluids.',
        triggers: ['Mild Headache', 'Body Aches / Fatigue', 'Joint / Muscle Pain', 'Low-Grade Fever / Chills', 'High Fever'],
        requiresInvestigation: false
    },
    {
        id: 'cough-cold-med',
        title: 'Cough / Cold / Sore Throat',
        medicineToTake: 'Augmentin 625 Duo + Cetirizine 10mg',
        duration: '3-5 Days',
        schedule: 'As advised + Cetirizine once daily',
        warningSigns: '⚠️ Stay hydrated and avoid cold triggers.',
        triggers: ['Dry Cough', 'Wet Cough / Phlegm', 'Sore Throat', 'Runny / Stuffy Nose'],
        requiresInvestigation: false
    },
    {
        id: 'stomach-motion-med',
        title: 'Stomach / Acidity / Motion',
        medicineToTake: 'Omeprazole 20mg + ORS',
        duration: '3-5 Days',
        schedule: 'Omeprazole before breakfast + ORS after each loose motion',
        warningSigns: '⚠️ Keep taking ORS regularly to prevent dehydration.',
        triggers: ['Stomach Pain / Acidity', 'Bloating / Indigestion', 'Nausea / Vomiting', 'Loose Motions / Diarrhea', 'Constipation'],
        requiresInvestigation: false
    },
    {
        id: 'allergy-rash-med',
        title: 'Skin Rash / Allergy',
        medicineToTake: 'Cetirizine 10mg',
        duration: '3-5 Days',
        schedule: 'Once daily (preferably in the evening)',
        warningSigns: '⚠️ Avoid known irritants or allergens.',
        triggers: ['Skin Rash / Itching'],
        requiresInvestigation: false
    },
    {
        id: 'urgent-chest-test',
        title: 'Chest / Breathing Evaluation Needed',
        medicineToTake: 'ECG & Chest Evaluation + Doctor Review',
        duration: 'Immediate',
        schedule: 'Get ECG / chest checkup and consult a physician immediately',
        warningSigns: '🚨 Do not self-medicate for chest pain or shortness of breath.',
        triggers: ['Chest Pain / Tightness', 'Shortness of Breath', 'Palpitations / Fast Heartbeat', 'Lightheadedness / Fainting Feel', 'Severe Headache'],
        requiresInvestigation: true
    },
    {
        id: 'urinary-test',
        title: 'Urinary / Metabolic Checkup Needed',
        medicineToTake: 'Urine Routine / Blood Sugar Test + Hydration',
        duration: '2-3 Days',
        schedule: 'Complete lab checkup and drink adequate water',
        warningSigns: '⚠️ Consult a doctor with test results.',
        triggers: ['Frequent Urination / Thirst', 'Burning / Painful Urination', 'Dizziness / High BP'],
        requiresInvestigation: true
    },
    {
        id: 'liver-test',
        title: 'Liver Function Test Needed',
        medicineToTake: 'LFTs / HepatitisC Panel + Doctor Review',
        duration: 'Immediate',
        schedule: 'Get LFTs done promptly and avoid unprescribed drugs',
        warningSigns: '🚨 Prompt medical checkup is advised for yellowish eyes.',
        triggers: ['Yellowish Eyes / Liver Discomfort'],
        requiresInvestigation: true
    }
];

let currentUser = null;
let serverPatients = [];
let serverReports = [];
let activeSymptoms = new Set();
let chosenProfileId = MEDICINE_PROFILES[0].id;
let datasetCatalog = { diseases: [], medicines: [], loaded: false };

let adminCachedData = {
    stats: { totalUsers: 0, totalPatients: 0, totalReports: 0, totalFeedbacks: 0 },
    reports: [],
    loginLogs: [],
    feedbacks: []
};

function escapeHtml(val) {
    return String(val || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAgeCategory(age) {
    const n = Number(age);
    if (Number.isNaN(n) || n < 0) return 'Adult';
    if (n < 13) return 'Child';
    if (n < 18) return 'Adolescent';
    if (n >= 60) return 'Older Adult';
    return 'Adult';
}

function applySavedTheme() {
    const saved = localStorage.getItem('medpulseTheme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    updateThemeToggleLabels(saved);
}

function updateThemeToggleLabels(theme) {
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
        btn.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    });
}

function injectThemeControlOnly() {
    const navRight = document.querySelector('.nav-right');
    if (navRight && !document.getElementById('global-theme-toggle')) {
        const themeBtn = document.createElement('button');
        themeBtn.type = 'button';
        themeBtn.id = 'global-theme-toggle';
        themeBtn.className = 'theme-toggle-btn';
        themeBtn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') || 'dark';
            const next = current === 'dark' ? 'light' : 'dark';
            localStorage.setItem('medpulseTheme', next);
            document.documentElement.setAttribute('data-theme', next);
            updateThemeToggleLabels(next);
        });
        navRight.insertBefore(themeBtn, navRight.firstChild);
        updateThemeToggleLabels(document.documentElement.getAttribute('data-theme') || 'dark');
    }
}

function decorateStaticNavEmojis() {
    const emojiMap = {
        'index.html': '🏠 Home',
        'dashboard.html': '📊 Dashboard',
        'symptoms.html': '🩺 Checkup',
        'results.html': '💊 Slip',
        'reports.html': '📋 Reports',
        'patient.html': '👤 Patients'
    };
    document.querySelectorAll('.nav-links a').forEach((a) => {
        const href = (a.getAttribute('href') || '').split('/').pop();
        if (emojiMap[href]) a.textContent = emojiMap[href];
    });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
    const finalUrl = typeof url === 'string' && url.startsWith('/api/')
        ? `${API_BASE_URL}${url}`
        : url;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(finalUrl, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') { cur += '"'; i += 1; }
            else inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
            out.push(cur.trim());
            cur = '';
        } else {
            cur += ch;
        }
    }
    out.push(cur.trim());
    return out;
}

async function loadUploadDatasets() {
    if (datasetCatalog.loaded) return datasetCatalog;
    try {
        const [dRes, mRes] = await Promise.all([
            fetchWithTimeout(`/${UPLOAD_DATASET_FILES.diseases}`, { cache: 'no-store' }, 6000).catch(() => null),
            fetchWithTimeout(`/${UPLOAD_DATASET_FILES.medicines}`, { cache: 'no-store' }, 6000).catch(() => null)
        ]);

        if (dRes && dRes.ok) {
            const text = await dRes.text();
            const lines = text.split(/\r?\n/).filter(Boolean);
            const headers = parseCsvLine(lines[0] || '');
            const idxDisease = headers.indexOf('Disease');
            const idxFever = headers.indexOf('Fever');
            const idxCough = headers.indexOf('Cough');
            const idxFatigue = headers.indexOf('Fatigue');
            const idxBreath = headers.indexOf('Difficulty Breathing');
            datasetCatalog.diseases = lines.slice(1, 250).map((ln) => {
                const cols = parseCsvLine(ln);
                return {
                    disease: cols[idxDisease] || '',
                    fever: (cols[idxFever] || '').toLowerCase() === 'yes',
                    cough: (cols[idxCough] || '').toLowerCase() === 'yes',
                    fatigue: (cols[idxFatigue] || '').toLowerCase() === 'yes',
                    breathing: (cols[idxBreath] || '').toLowerCase() === 'yes'
                };
            }).filter((r) => r.disease);
        }

        if (mRes && mRes.ok) {
            const text = await mRes.text();
            const lines = text.split(/\r?\n/).filter(Boolean);
            const headers = parseCsvLine(lines[0] || '');
            const idxName = headers.indexOf('name');
            const idxSub0 = headers.indexOf('substitute0');
            const idxUse0 = headers.indexOf('use0');
            const idxTher = headers.indexOf('Therapeutic Class');
            datasetCatalog.medicines = lines.slice(1, 250).map((ln) => {
                const cols = parseCsvLine(ln);
                return {
                    name: cols[idxName] || '',
                    substitute0: cols[idxSub0] || '',
                    use0: cols[idxUse0] || '',
                    therapeuticClass: cols[idxTher] || ''
                };
            }).filter((r) => r.name);
        }
    } catch {}
    datasetCatalog.loaded = true;
    return datasetCatalog;
}

async function fetchCurrentSession() {
    try {
        const res = await fetchWithTimeout('/api/auth/me', { credentials: 'include', cache: 'no-store' }, 8000);
        if (res.status === 401 || res.status === 403) { currentUser = null; return null; }
        if (!res.ok) return currentUser;
        const data = await res.json();
        currentUser = data.user || null;
        return currentUser;
    } catch {
        return currentUser;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    applySavedTheme();
    injectThemeControlOnly();
    decorateStaticNavEmojis();
    loadUploadDatasets();

    const path = window.location.pathname.split('/').pop() || 'index.html';
    const protectedPages = ['dashboard.html', 'symptoms.html', 'results.html', 'reports.html', 'patient.html'];

    const sessionCheck = await fetchCurrentSession();
    const isUnauthorized = sessionCheck === null && currentUser === null;

    if (currentUser && currentUser.role === 'doctor' && path !== 'doctor.html') {
        window.location.replace('doctor.html');
        return;
    }

    renderNavbarUserMenu();

    if (path === 'doctor.html') { handleDoctorPageAccess(); return; }
    if (protectedPages.includes(path) && isUnauthorized) { window.location.replace('login.html'); return; }

    if (document.getElementById('signup-form')) setupSignup();
    if (document.getElementById('login-form')) setupLogin();
    if (document.getElementById('dashboard-view')) setupDashboard();
    if (document.getElementById('symptoms-view')) setupDiagnosisFlow();
    if (document.getElementById('prescription-output')) setupPrescriptionPage();
    if (document.getElementById('reports-tbody')) setupReportsPage();
    if (document.getElementById('patients-grid')) setupPatientsPage();
});

function renderNavbarUserMenu() {
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    const slot = document.getElementById('nav-auth-slot');

    if (currentUser && currentUser.role === 'doctor') {
        const navList = document.querySelector('.nav-links');
        if (navList) navList.innerHTML = `<li><a href="doctor.html" class="active">🛡️ Admin Panel</a></li>`;
        if (slot) {
            slot.innerHTML = `<button type="button" class="btn btn-primary btn-sm" id="nav-admin-logout-btn">🚪 Admin Logout</button>`;
            const adminLogout = document.getElementById('nav-admin-logout-btn');
            if (adminLogout) {
                adminLogout.addEventListener('click', async () => {
                    try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
                    currentUser = null;
                    window.location.replace('doctor.html');
                });
            }
        }
        return;
    }

    document.querySelectorAll('.nav-links a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === currentFile));
    if (!slot) return;
    const adminActiveClass = currentFile === 'doctor.html' ? 'btn-primary' : 'btn-outline';

    if (!currentUser) {
        slot.innerHTML = `<a href="doctor.html" class="btn ${adminActiveClass} btn-sm">🛡️ Admin</a><a href="login.html" class="btn btn-primary btn-sm">🔑 Login</a>`;
        return;
    }

    const initial = (currentUser.name || currentUser.email || 'U').trim().charAt(0).toUpperCase();
    slot.innerHTML = `
        <a href="doctor.html" class="btn ${adminActiveClass} btn-sm">🛡️ Admin</a>
        <div class="profile-menu-wrap">
            <button type="button" class="avatar-circle" id="avatar-toggle-btn" title="Profile">${escapeHtml(initial)}</button>
            <div class="profile-popover" id="profile-popover">
                <div class="profile-popover-name">👤 ${escapeHtml(currentUser.name)}</div>
                <div class="profile-popover-meta">📧 ${escapeHtml(currentUser.email)}</div>
                <a href="dashboard.html" class="btn btn-outline btn-sm" style="width:100%; margin-bottom:0.45rem;">📊 Dashboard</a>
                <button type="button" class="btn btn-outline btn-sm" id="popover-feedback-btn" style="width:100%; margin-bottom:0.45rem;">💬 Feedback</button>
                <button type="button" class="btn btn-primary btn-sm" id="popover-logout-btn" style="width:100%;">🚪 Logout</button>
            </div>
        </div>
    `;

    const toggleBtn = document.getElementById('avatar-toggle-btn');
    const popover = document.getElementById('profile-popover');
    const feedbackBtn = document.getElementById('popover-feedback-btn');
    const logoutBtn = document.getElementById('popover-logout-btn');

    if (toggleBtn && popover) {
        toggleBtn.addEventListener('click', (e) => { e.stopPropagation(); popover.classList.toggle('open'); });
        document.addEventListener('click', (e) => { if (!popover.contains(e.target) && e.target !== toggleBtn) popover.classList.remove('open'); });
    }
    if (feedbackBtn) {
        feedbackBtn.addEventListener('click', () => {
            if (popover) popover.classList.remove('open');
            openFeedbackModalOrScroll();
        });
    }
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
            currentUser = null;
            window.location.replace('login.html');
        });
    }
}

function openFeedbackModalOrScroll() {
    const existingBox = document.getElementById('user-feedback-card');
    if (existingBox) {
        existingBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const ta = document.getElementById('user-feedback-message');
        if (ta) ta.focus();
        return;
    }

    const modal = document.createElement('div');
    modal.id = 'medpulse-feedback-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;z-index:9999;padding:1rem;';
    modal.innerHTML = `
        <div class="card" style="width:100%;max-width:460px;position:relative;">
            <h3 style="margin-bottom:0.5rem;">💬 Send Feedback</h3>
            <p class="text-muted" style="margin-bottom:0.75rem;">Apna feedback likhein, direct Admin Panel mein save hoga.</p>
            <textarea id="modal-feedback-msg" class="form-control" rows="4" placeholder="Write your feedback..."></textarea>
            <div id="modal-feedback-status" style="margin-top:0.6rem;"></div>
            <div style="display:flex;gap:0.6rem;justify-content:flex-end;margin-top:0.9rem;">
                <button type="button" class="btn btn-outline btn-sm" id="modal-feedback-close">Close</button>
                <button type="button" class="btn btn-primary btn-sm" id="modal-feedback-submit">📨 Submit Feedback</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('modal-feedback-close').addEventListener('click', () => modal.remove());
    document.getElementById('modal-feedback-submit').addEventListener('click', async () => {
        const msg = document.getElementById('modal-feedback-msg').value.trim();
        const statusEl = document.getElementById('modal-feedback-status');
        if (!msg) {
            statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Please enter feedback message.</div>`;
            return;
        }
        const ok = await submitUserFeedback(msg, statusEl);
        if (ok) {
            setTimeout(() => modal.remove(), 900);
        }
    });
}

async function submitUserFeedback(message, statusEl) {
    const payload = {
        message,
        feedback: message,
        userName: currentUser?.name || 'User',
        userEmail: currentUser?.email || ''
    };
    const endpoints = ['/api/feedback', '/api/doctor/feedbacks', '/api/records/feedback'];
    for (const url of endpoints) {
        try {
            const res = await fetchWithTimeout(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            }, 10000);
            if (res.ok) {
                if (statusEl) statusEl.innerHTML = `<div class="alert alert-safe">✅ Feedback submit ho gaya.</div>`;
                return true;
            }
        } catch {}
    }
    if (statusEl) statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Feedback save nahi ho saka.</div>`;
    return false;
}

function mountDashboardFeedbackCard() {
    const view = document.getElementById('dashboard-view');
    if (!view || document.getElementById('user-feedback-card')) return;

    const card = document.createElement('div');
    card.className = 'card';
    card.id = 'user-feedback-card';
    card.style.marginTop = '1.5rem';
    card.innerHTML = `
        <h3 style="margin-bottom:0.4rem;">💬 User Feedback</h3>
        <p class="text-muted" style="margin-bottom:0.75rem;">App ya medicine recommendations ke baray mein apna feedback bhejein.</p>
        <div class="form-group">
            <textarea id="user-feedback-message" class="form-control" rows="3" placeholder="Apna feedback yahan likhein..."></textarea>
        </div>
        <div id="user-feedback-status"></div>
        <button type="button" class="btn btn-primary btn-sm" id="user-feedback-submit-btn">📨 Send Feedback</button>
    `;
    view.appendChild(card);

    const btn = document.getElementById('user-feedback-submit-btn');
    btn.addEventListener('click', async () => {
        const ta = document.getElementById('user-feedback-message');
        const statusEl = document.getElementById('user-feedback-status');
        const msg = (ta?.value || '').trim();
        if (!msg) {
            statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Pehle feedback likhein.</div>`;
            return;
        }
        btn.disabled = true;
        btn.textContent = '⏳ Sending...';
        const ok = await submitUserFeedback(msg, statusEl);
        if (ok && ta) ta.value = '';
        btn.disabled = false;
        btn.textContent = '📨 Send Feedback';
    });
}

function handleDoctorPageAccess() {
    const gateEl = document.getElementById('doctor-login-gate');
    const viewEl = document.getElementById('doctor-view');
    if (currentUser && currentUser.role === 'doctor') {
        if (gateEl) gateEl.style.display = 'none';
        if (viewEl) viewEl.style.display = 'block';
        setupDoctorPanel();
        return;
    }
    if (viewEl) viewEl.style.display = 'none';
    if (gateEl) gateEl.style.display = 'block';
    const docForm = document.getElementById('doctor-panel-login-form');
    const feedback = document.getElementById('doctor-login-feedback');
    const submitBtn = document.getElementById('doc-login-submit-btn');
    if (docForm && !docForm.dataset.bound) {
        docForm.dataset.bound = '1';
        docForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('doc-login-email').value.trim().toLowerCase();
            const password = document.getElementById('doc-login-password').value;
            submitBtn.disabled = true; submitBtn.textContent = '⏳ Signing in...'; feedback.innerHTML = '';
            try {
                const res = await fetchWithTimeout('/api/auth/admin-login', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                    body: JSON.stringify({ email, password })
                }, 10000);
                const data = await res.json();
                if (!res.ok) {
                    feedback.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Invalid admin credentials.')}</div>`;
                    submitBtn.disabled = false; submitBtn.textContent = '🔓 Sign In to Admin Panel'; return;
                }
                currentUser = data.user; renderNavbarUserMenu();
                if (gateEl) gateEl.style.display = 'none'; if (viewEl) viewEl.style.display = 'block';
                await setupDoctorPanel();
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
                submitBtn.disabled = false; submitBtn.textContent = '🔓 Sign In to Admin Panel';
            }
        });
    }
}

function setupSignup() {
    const form = document.getElementById('signup-form');
    const feedback = document.getElementById('auth-feedback');
    const submitBtn = document.getElementById('signup-submit-btn');
    const toggleBtn = document.getElementById('toggle-signup-pass');
    const passInput = document.getElementById('signup-password');
    const otpBox = document.getElementById('signup-otp-box');
    const otpInput = document.getElementById('signup-otp-input');
    const verifyOtpBtn = document.getElementById('verify-signup-otp-btn');
    let pendingSignupEmail = '';

    if (toggleBtn && passInput) toggleBtn.addEventListener('click', () => {
        const isPwd = passInput.type === 'password';
        passInput.type = isPwd ? 'text' : 'password';
        toggleBtn.textContent = isPwd ? '🙈 Hide' : '👁️ Show';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim().toLowerCase();
        const password = passInput.value;
        const confirm = document.getElementById('signup-confirm').value;
        if (!name || !email || !email.includes('@') || password.length < 3 || password !== confirm) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please check name, email, and password match.</div>`;
            return;
        }
        submitBtn.disabled = true; submitBtn.textContent = '⏳ Creating account...'; feedback.innerHTML = '';
        try {
            const res = await fetchWithTimeout('/api/auth/signup', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ name, email, password })
            }, 12000);
            const data = await res.json();
            if (!res.ok) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Signup failed.')}</div>`;
                submitBtn.disabled = false; submitBtn.textContent = '📩 Send OTP'; return;
            }
            if (data.requiresOtp) {
                pendingSignupEmail = email;
                if (otpBox) otpBox.style.display = 'block';
                if (otpInput) otpInput.value = '';
                feedback.innerHTML = `<div class="alert alert-safe">✅ ${escapeHtml(data.message || 'OTP sent.')}</div>`;
                submitBtn.disabled = false; submitBtn.textContent = '🔁 Resend OTP';
                return;
            }
            window.location.href = 'dashboard.html';
        } catch {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server unavailable.</div>`;
            submitBtn.disabled = false; submitBtn.textContent = '📩 Send OTP';
        }
    });

    if (verifyOtpBtn) verifyOtpBtn.addEventListener('click', async () => {
        const otp = (otpInput ? otpInput.value : '').trim();
        if (!pendingSignupEmail || !otp) return;
        verifyOtpBtn.disabled = true; verifyOtpBtn.textContent = '⏳ Verifying...';
        try {
            const res = await fetchWithTimeout('/api/auth/signup/verify-otp', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ email: pendingSignupEmail, otp })
            }, 12000);
            const data = await res.json();
            if (!res.ok) {
                feedback.innerHTML = `<div class="alert alert-warn">❌ ${escapeHtml(data.message || 'OTP failed.')}</div>`;
                verifyOtpBtn.disabled = false; verifyOtpBtn.textContent = '✅ Verify OTP & Create Account'; return;
            }
            window.location.href = 'dashboard.html';
        } catch {
            verifyOtpBtn.disabled = false; verifyOtpBtn.textContent = '✅ Verify OTP & Create Account';
        }
    });
}

function setupLogin() {
    const form = document.getElementById('login-form');
    const feedback = document.getElementById('auth-feedback');
    const submitBtn = document.getElementById('login-submit-btn');
    const toggleBtn = document.getElementById('toggle-login-pass');
    const passInput = document.getElementById('login-password');
    const forgotBtn = document.getElementById('forgot-password-btn');
    const resetBox = document.getElementById('reset-password-box');
    const sendResetOtpBtn = document.getElementById('send-reset-otp-btn');
    const resetOtpFields = document.getElementById('reset-otp-fields');
    const resetOtpInput = document.getElementById('reset-otp-input');
    const confirmResetBtn = document.getElementById('confirm-reset-btn');

    // Direct Forgot Password: OTP fields hide/remove, Email + New Password direct show
    if (resetOtpInput) resetOtpInput.closest('.form-group')?.remove();
    if (sendResetOtpBtn) sendResetOtpBtn.style.display = 'none';
    if (resetOtpFields) resetOtpFields.style.display = 'block';
    if (confirmResetBtn) confirmResetBtn.textContent = '🔐 Update Password';

    if (toggleBtn && passInput) toggleBtn.addEventListener('click', () => {
        const isPwd = passInput.type === 'password';
        passInput.type = isPwd ? 'text' : 'password';
        toggleBtn.textContent = isPwd ? '🙈 Hide' : '👁️ Show';
    });

    if (forgotBtn && resetBox) forgotBtn.addEventListener('click', () => {
        const nextOpen = resetBox.style.display === 'none';
        resetBox.style.display = nextOpen ? 'block' : 'none';
        if (nextOpen && resetOtpFields) resetOtpFields.style.display = 'block';
    });

    if (confirmResetBtn) confirmResetBtn.addEventListener('click', async () => {
        const email = (document.getElementById('reset-email')?.value || '').trim().toLowerCase();
        const newPassword = (document.getElementById('reset-new-password')?.value || '');
        if (!email || !email.includes('@')) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Registered Gmail likhein.</div>`;
            return;
        }
        if (!newPassword || newPassword.length < 3) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Naya password kam az kam 3 characters ka ho.</div>`;
            return;
        }

        confirmResetBtn.disabled = true;
        confirmResetBtn.textContent = '⏳ Updating...';
        feedback.innerHTML = '';

        const endpoints = ['/api/auth/reset-password', '/api/auth/forgot-password/reset'];
        let updated = false;
        let lastMsg = 'Password update nahi ho saka.';

        for (const url of endpoints) {
            try {
                const res = await fetchWithTimeout(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email, newPassword, password: newPassword })
                }, 12000);
                const data = await res.json().catch(() => ({}));
                if (res.ok) {
                    updated = true;
                    lastMsg = data.message || 'Password update ho gaya. Ab login karein.';
                    break;
                }
                lastMsg = data.message || lastMsg;
                if (res.status !== 404) break;
            } catch {
                lastMsg = 'Server unavailable.';
            }
        }

        feedback.innerHTML = `<div class="alert ${updated ? 'alert-safe' : 'alert-warn'}">${updated ? '✅' : '⚠️'} ${escapeHtml(lastMsg)}</div>`;
        if (updated) {
            const emailInput = document.getElementById('login-email');
            if (emailInput) emailInput.value = email;
            document.getElementById('reset-new-password').value = '';
        }
        confirmResetBtn.disabled = false;
        confirmResetBtn.textContent = '🔐 Update Password';
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim().toLowerCase();
        const password = passInput.value;
        submitBtn.disabled = true; submitBtn.textContent = '🔑 Signing in...'; feedback.innerHTML = '';
        try {
            const res = await fetchWithTimeout('/api/auth/login', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ email, password })
            }, 12000);
            const data = await res.json();
            if (!res.ok) {
                feedback.innerHTML = `<div class="alert alert-warn">❌ ${escapeHtml(data.message || 'Invalid credentials.')}</div>`;
                submitBtn.disabled = false; submitBtn.textContent = '🔑 Login'; return;
            }
            window.location.href = 'dashboard.html';
        } catch {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server unavailable.</div>`;
            submitBtn.disabled = false; submitBtn.textContent = '🔑 Login';
        }
    });
}

async function loadAccountRecordsFromServer() {
    try {
        const res = await fetchWithTimeout('/api/records', { credentials: 'include' }, 8000);
        if (!res.ok) return { patients: [], reports: [] };
        const data = await res.json();
        serverPatients = Array.isArray(data.patients) ? data.patients : [];
        serverReports = Array.isArray(data.reports) ? data.reports : [];
        return { patients: serverPatients, reports: serverReports };
    } catch {
        return { patients: [], reports: [] };
    }
}

async function setupDashboard() {
    if (!currentUser) return;
    document.getElementById('dashboard-welcome').textContent = `👨‍⚕️ Welcome, ${currentUser.name}`;
    document.getElementById('dashboard-account-subtitle').textContent = `📧 ${currentUser.email}`;
    mountDashboardFeedbackCard();

    const { reports } = await loadAccountRecordsFromServer();
    const testsCount = reports.filter((r) => r.disease && r.disease.requiresInvestigation).length;
    document.getElementById('stat-checkups').textContent = String(reports.length);
    document.getElementById('stat-tests-done').textContent = String(testsCount);
    document.getElementById('stat-prescriptions').textContent = String(reports.length);

    const tbody = document.getElementById('dashboard-recent-tbody');
    if (!reports.length) {
        tbody.innerHTML = `<tr><td colspan="6">🩺 No checkups recorded yet.</td></tr>`;
        return;
    }
    tbody.innerHTML = reports.slice(0, 6).map((r, idx) => {
        const d = r.disease || {};
        return `
            <tr>
                <td><strong>👤 ${escapeHtml(r.patientName)}</strong></td>
                <td>🎂 ${escapeHtml(String(r.age))} yrs • ⚧ ${escapeHtml(r.gender)}</td>
                <td>🩺 ${escapeHtml(d.title || 'Selected Symptoms')}</td>
                <td><strong>💊 ${escapeHtml(d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg')}</strong></td>
                <td>${escapeHtml((r.symptoms || []).join(', ') || 'None')}</td>
                <td><button type="button" class="btn btn-outline btn-sm" onclick="openReportByIndex(${idx})">📄 Open</button></td>
            </tr>
        `;
    }).join('');
}

function findDatasetMedicineMatch(selectedList, extra) {
    const meds = datasetCatalog.medicines || [];
    if (!meds.length) return null;
    const text = `${selectedList.join(' ')} ${extra}`.toLowerCase();
    const keywordMap = [
        { keys: ['fever', 'headache', 'ache', 'pain'], term: 'infection' },
        { keys: ['cough', 'throat', 'nose', 'breath'], term: 'respiratory' },
        { keys: ['stomach', 'motion', 'diarrhea', 'vomit', 'acidity'], term: 'gastro' },
        { keys: ['rash', 'itching', 'allergy'], term: 'allergy' },
        { keys: ['liver', 'yellowish'], term: 'liver' }
    ];
    const hit = keywordMap.find((k) => k.keys.some((w) => text.includes(w)));
    if (!hit) return null;
    return meds.find((m) => `${m.use0} ${m.therapeuticClass} ${m.name}`.toLowerCase().includes(hit.term)) || meds[0];
}

function getDirectMedicineForSelectedSymptoms() {
    const extra = (document.getElementById('extra-symptoms')?.value || '').toLowerCase();
    const selectedList = Array.from(activeSymptoms);
    const needsUrgentTest = selectedList.some((s) => URGENT_TEST_SYMPTOMS.has(s));

    const pool = needsUrgentTest
        ? MEDICINE_PROFILES.filter((item) => item.requiresInvestigation)
        : MEDICINE_PROFILES.filter((item) => !item.requiresInvestigation);

    const scored = pool.map((item) => {
        let score = 0;
        item.triggers.forEach((t) => {
            if (activeSymptoms.has(t)) score += 3;
            const firstWord = t.toLowerCase().split(/\s+/)[0];
            if (extra && firstWord.length > 2 && extra.includes(firstWord)) score += 2;
        });
        return { ...item, score };
    }).sort((a, b) => b.score - a.score);

    const base = scored[0] || pool[0] || MEDICINE_PROFILES[0];
    const hasGiSymptom = selectedList.some((s) =>
        ['Loose Motions / Diarrhea', 'Nausea / Vomiting', 'Stomach Pain / Acidity', 'Bloating / Indigestion'].includes(s)
    ) || extra.includes('motion') || extra.includes('diarrhea') || extra.includes('vomit') || extra.includes('stomach');

    const dsMed = findDatasetMedicineMatch(selectedList, extra);
    const meds = [base.medicineToTake];
    if (dsMed && dsMed.name && !meds.some((m) => m.toLowerCase().includes(dsMed.name.toLowerCase()))) {
        meds.push(`${dsMed.name}${dsMed.substitute0 ? ` (alt: ${dsMed.substitute0})` : ''}`);
    }
    if (!needsUrgentTest && hasGiSymptom && base.id !== 'stomach-motion-med') {
        meds.push('ORS Hydration Sachet');
    }

    return {
        ...base,
        medicineToTake: meds.slice(0, 3).join(' + '),
        recommendedMedicines: meds.slice(0, 3)
    };
}

function renderStep3MedicineCard() {
    const selected = getDirectMedicineForSelectedSymptoms();
    chosenProfileId = selected.id;
    const extra = (document.getElementById('extra-symptoms')?.value || '').trim();
    const allSelectedSymptoms = [...Array.from(activeSymptoms), ...(extra ? [extra] : [])];
    const medsList = selected.recommendedMedicines || [selected.medicineToTake];

    document.getElementById('step3-disease-title').textContent = `💊 Medicine to Take: ${selected.medicineToTake}`;
    document.getElementById('step3-disease-note').textContent = `🩺 Selected Symptoms: ${allSelectedSymptoms.join(', ')}`;
    document.getElementById('step3-other-diseases').innerHTML = '';
    document.getElementById('step3-prescription-card').innerHTML = `
        <div class="prescription-slip">
            <span class="card-tag">💊 Dataset + Symptoms Medication</span>
            <h3 style="font-size:1.5rem; margin-bottom:0.75rem;">💊 Medicine to Take: ${escapeHtml(selected.medicineToTake)}</h3>
            <p><strong>📋 Recommended List:</strong> ${escapeHtml(medsList.join(' | '))}</p>
            <p style="margin-top:0.35rem;"><strong>🩺 Selected Symptoms:</strong> ${escapeHtml(allSelectedSymptoms.join(', '))}</p>
            <p style="margin-top:0.35rem;"><strong>⏳ Duration:</strong> ${escapeHtml(selected.duration)}</p>
            <p style="margin-top:0.35rem;"><strong>🕒 Schedule:</strong> ${escapeHtml(selected.schedule)}</p>
            <p style="margin-top:0.45rem;">${escapeHtml(selected.warningSigns)}</p>
        </div>
    `;
}

function buildSubmissionPayload() {
    const name = document.getElementById('patient-name').value.trim();
    const age = parseInt(document.getElementById('patient-age').value, 10);
    const gender = document.getElementById('patient-gender').value;
    const pregnancyStatus = gender === 'Female' ? document.getElementById('pregnancy-status').value : 'Not Applicable';
    const medicalHistory = document.getElementById('medical-history').value.trim();
    const extraSym = document.getElementById('extra-symptoms').value.trim();
    const symptoms = Array.from(activeSymptoms);
    if (extraSym) symptoms.push(extraSym);
    const profile = getDirectMedicineForSelectedSymptoms();
    const prior = serverPatients.find((p) => p.name.toLowerCase() === name.toLowerCase());

    return {
        patientId: prior ? prior.id : undefined,
        patientName: name,
        age,
        gender,
        pregnancyStatus,
        medicalHistory,
        pastHistorySummary: prior ? `Prior (${prior.id})` : 'First visit',
        datasetSources: Object.values(UPLOAD_DATASET_FILES),
        symptoms,
        assessment: { ...profile, relatedMedicine: profile.medicineToTake, suggestedMedicine: profile.medicineToTake }
    };
}

function setupDiagnosisFlow() {
    if (!currentUser) return;
    loadAccountRecordsFromServer();

    const panel1 = document.getElementById('step-panel-1');
    const panel2 = document.getElementById('step-panel-2');
    const panel3 = document.getElementById('step-panel-3');
    const dot1 = document.getElementById('step-dot-1');
    const dot2 = document.getElementById('step-dot-2');
    const dot3 = document.getElementById('step-dot-3');
    const line1 = document.getElementById('step-line-1');
    const line2 = document.getElementById('step-line-2');
    const alertBox = document.getElementById('flow-alert');
    const nameInput = document.getElementById('patient-name');
    const ageInput = document.getElementById('patient-age');
    const ageLabel = document.getElementById('age-group-label');
    const genderSelect = document.getElementById('patient-gender');
    const pregnancyWrap = document.getElementById('pregnancy-field-wrap');
    const reportInput = document.getElementById('report-image-input');
    const scanPreview = document.getElementById('report-scan-preview');
    const symptomChipsBox = document.getElementById('symptom-chips');

    if (reportInput) reportInput.closest('.form-group')?.remove();
    if (scanPreview) scanPreview.remove();

    function setStep(stepNum) {
        alertBox.innerHTML = '';
        panel1.style.display = stepNum === 1 ? 'block' : 'none';
        panel2.style.display = stepNum === 2 ? 'block' : 'none';
        panel3.style.display = stepNum === 3 ? 'block' : 'none';
        dot1.classList.toggle('active', stepNum === 1); dot1.classList.toggle('completed', stepNum > 1);
        dot2.classList.toggle('active', stepNum === 2); dot2.classList.toggle('completed', stepNum > 2);
        dot3.classList.toggle('active', stepNum === 3);
        line1.classList.toggle('active', stepNum >= 2); line2.classList.toggle('active', stepNum >= 3);
        if (stepNum === 3) renderStep3MedicineCard();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    dot1.addEventListener('click', () => setStep(1));
    dot2.addEventListener('click', () => { if (validateStep1()) setStep(2); });
    dot3.addEventListener('click', () => { if (validateStep1() && validateStep2()) setStep(3); });
    ageInput.addEventListener('input', () => {
        const val = parseInt(ageInput.value, 10);
        ageLabel.textContent = Number.isNaN(val) ? 'Adult' : getAgeCategory(val);
    });
    genderSelect.addEventListener('change', () => {
        pregnancyWrap.style.display = genderSelect.value === 'Female' ? 'block' : 'none';
    });

    symptomChipsBox.innerHTML = SYMPTOM_OPTIONS.map(
        (sym) => `<button type="button" class="chip-btn" data-sym="${escapeHtml(sym)}">🩺 ${escapeHtml(sym)}</button>`
    ).join('');
    symptomChipsBox.querySelectorAll('.chip-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const sym = btn.getAttribute('data-sym');
            if (activeSymptoms.has(sym)) { activeSymptoms.delete(sym); btn.classList.remove('selected'); }
            else { activeSymptoms.add(sym); btn.classList.add('selected'); }
            alertBox.innerHTML = '';
        });
    });

    function validateStep1() {
        const name = nameInput.value.trim();
        const age = parseInt(ageInput.value, 10);
        if (!name || Number.isNaN(age) || age < 0 || age > 120) {
            alertBox.innerHTML = `<div class="alert alert-warn">⚠️ Please enter a valid patient name and age (0-120).</div>`;
            return false;
        }
        return true;
    }
    function validateStep2() {
        const extra = document.getElementById('extra-symptoms').value.trim();
        if (activeSymptoms.size === 0 && !extra) {
            alertBox.innerHTML = `<div class="alert alert-warn">⚠️ Please select or enter at least one symptom.</div>`;
            return false;
        }
        return true;
    }

    document.getElementById('to-step-2-btn').addEventListener('click', () => { if (validateStep1()) setStep(2); });
    document.getElementById('back-to-step-1-btn').addEventListener('click', () => setStep(1));
    document.getElementById('to-step-3-btn').addEventListener('click', () => {
        if (!validateStep1()) return setStep(1);
        if (!validateStep2()) return;
        chosenProfileId = getDirectMedicineForSelectedSymptoms().id;
        setStep(3);
    });
    document.getElementById('back-to-step-2-btn').addEventListener('click', () => setStep(2));

    document.getElementById('save-and-open-slip-btn').addEventListener('click', async () => {
        const saveBtn = document.getElementById('save-and-open-slip-btn');
        saveBtn.disabled = true; saveBtn.textContent = '💾 Saving...';
        const payload = buildSubmissionPayload();
        sessionStorage.setItem('medpulseLatestSlip', JSON.stringify({ ...payload, disease: payload.assessment, createdAt: new Date().toISOString() }));
        try {
            const res = await fetchWithTimeout('/api/predict', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify(payload)
            }, 12000);
            if (res.ok) {
                const data = await res.json();
                if (data && data.prediction) sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(data.prediction));
            }
            window.location.href = 'results.html';
        } catch {
            window.location.href = 'results.html';
        } finally {
            saveBtn.disabled = false; saveBtn.textContent = '💾 Save & View Slip ->';
        }
    });
}

function sanitizePdfAscii(str) {
    return String(str || '').replace(/[^\x20-\x7E]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function downloadReportPdf(rec) {
    const d = rec.disease || {};
    const medToTake = d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg';
    const streamContent = [
        '0.06 0.14 0.24 rg', '36 690 540 72 re f',
        'BT', '/F2 24 Tf', '0.20 0.90 0.82 rg', '52 728 Td', '(MEDPULSE AI) Tj', 'ET',
        'BT', '/F1 12 Tf', '0.07 0.11 0.18 rg', '42 634 Td', `(Patient: ${sanitizePdfAscii(rec.patientName || 'Patient')}) Tj`,
        '0 -20 Td', `(Medicine: ${sanitizePdfAscii(medToTake)}) Tj`,
        '0 -20 Td', `(Symptoms: ${sanitizePdfAscii((rec.symptoms || []).join(', '))}) Tj`, 'ET'
    ].join('\n');
    const objects = [
        '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
        '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
        '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj',
        '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
        '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
        `6 0 obj << /Length ${streamContent.length} >> stream\n${streamContent}\nendstream endobj`
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((obj) => { offsets.push(pdf.length); pdf += `${obj}\n`; });
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i += 1) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${(rec.patientName || 'patient').replace(/\s+/g, '_')}_MedPulse_AI_Report.pdf`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

async function setupPrescriptionPage() {
    if (!currentUser) return;
    const out = document.getElementById('prescription-output');
    let rec = null;
    try { rec = JSON.parse(sessionStorage.getItem('medpulseLatestSlip') || 'null'); } catch {}
    if (!rec) { const { reports } = await loadAccountRecordsFromServer(); rec = reports[0] || null; }
    if (!rec) { out.innerHTML = `<div class="card"><h3>💊 No Slip Available</h3></div>`; return; }
    const d = rec.disease || {};
    out.innerHTML = `
        <div class="prescription-slip">
            <div class="slip-header">
                <div><h2>🏥 MEDPULSE AI</h2><h3>👤 ${escapeHtml(rec.patientName)}</h3></div>
                <div class="no-print"><button type="button" class="btn btn-primary btn-sm" id="download-slip-btn">📄 Download PDF Report</button></div>
            </div>
            <p><strong>🩺 Symptoms:</strong> ${escapeHtml((rec.symptoms || []).join(', '))}</p>
            <p><strong>💊 Medicine to Take:</strong> ${escapeHtml(d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg')}</p>
        </div>
    `;
    const dlBtn = document.getElementById('download-slip-btn');
    if (dlBtn) dlBtn.addEventListener('click', () => downloadReportPdf(rec));
}

async function setupReportsPage() {
    if (!currentUser) return;
    const tbody = document.getElementById('reports-tbody');
    const { reports } = await loadAccountRecordsFromServer();
    if (!reports.length) { tbody.innerHTML = `<tr><td colspan="6">📋 No saved reports yet.</td></tr>`; return; }
    tbody.innerHTML = reports.map((r, idx) => `
        <tr>
            <td>${escapeHtml(r.createdAt || '')}</td>
            <td>${escapeHtml(r.patientName)}</td>
            <td>${escapeHtml((r.symptoms || []).join(', '))}</td>
            <td><strong>${escapeHtml(r.disease?.medicineToTake || 'Paracetamol 500mg')}</strong></td>
            <td>${escapeHtml(r.disease?.duration || '2-3 Days')}</td>
            <td><button type="button" class="btn btn-outline btn-sm" onclick="openReportByIndex(${idx})">👁️ View</button></td>
        </tr>
    `).join('');
}

window.openReportByIndex = function (idx) {
    if (serverReports[idx]) { sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(serverReports[idx])); window.location.href = 'results.html'; }
};

async function setupPatientsPage() {
    if (!currentUser) return;
    const grid = document.getElementById('patients-grid');
    const { patients } = await loadAccountRecordsFromServer();
    if (!patients.length) { grid.innerHTML = `<div class="card"><h3>👤 No Patient Records</h3></div>`; return; }
    grid.innerHTML = patients.map((p) => `<div class="card"><h3>👤 ${escapeHtml(p.name)}</h3><p>💊 ${escapeHtml(p.lastMedicineDraft || 'Paracetamol 500mg')}</p></div>`).join('');
}

function setAdminText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
}

function showAdminNotice(msg, isSafe = true) {
    const box = document.getElementById('doc-action-status');
    if (box) {
        box.innerHTML = `<div class="alert ${isSafe ? 'alert-safe' : 'alert-warn'}">${isSafe ? '✅' : '⚠️'} ${escapeHtml(msg)}</div>`;
    }
}

function renderAdminTopAnalytics(reports) {
    const symBox = document.getElementById('doc-top-symptoms');
    const medBox = document.getElementById('doc-top-medicines');
    if (!symBox || !medBox) return;

    const symCounts = new Map();
    const medCounts = new Map();

    (reports || []).forEach((r) => {
        (r.symptoms || []).forEach((s) => {
            if (s) symCounts.set(s, (symCounts.get(s) || 0) + 1);
        });
        const d = r.disease || {};
        const med = d.medicineToTake || d.suggestedMedicine || d.relatedMedicine || 'Paracetamol 500mg';
        medCounts.set(med, (medCounts.get(med) || 0) + 1);
    });

    const topSyms = Array.from(symCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const topMeds = Array.from(medCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);

    symBox.innerHTML = topSyms.length
        ? topSyms.map(([k, v]) => `<div style="margin-bottom:0.35rem;">🩺 <strong>${escapeHtml(k)}</strong> — ${v}</div>`).join('')
        : '🩺 Koi symptom data nahi mila.';

    medBox.innerHTML = topMeds.length
        ? topMeds.map(([k, v]) => `<div style="margin-bottom:0.35rem;">💊 <strong>${escapeHtml(k)}</strong> — ${v}</div>`).join('')
        : '💊 Koi medicine data nahi mila.';
}

function renderAdminReportsTable(filterQuery = '') {
    const tbody = document.getElementById('doc-reports-tbody');
    if (!tbody) return;

    const q = filterQuery.trim().toLowerCase();
    const reps = (adminCachedData.reports || []).filter((r) => {
        if (!q) return true;
        const d = r.disease || {};
        return [
            r._ownerEmail || r.ownerEmail || '',
            r.patientName || '',
            String(r.age || ''),
            (r.symptoms || []).join(' '),
            d.medicineToTake || d.suggestedMedicine || '',
            d.schedule || d.duration || ''
        ].join(' ').toLowerCase().includes(q);
    });

    tbody.innerHTML = reps.length
        ? reps.map((r) => {
            const d = r.disease || {};
            const med = d.medicineToTake || d.suggestedMedicine || d.relatedMedicine || 'Paracetamol 500mg';
            const id = r.id || r._id || '';
            return `
                <tr>
                    <td>📧 ${escapeHtml(r._ownerEmail || r.ownerEmail || r.email || '-')}</td>
                    <td><strong>👤 ${escapeHtml(r.patientName || '-')}</strong> (${escapeHtml(String(r.age ?? ''))})</td>
                    <td>🩺 ${escapeHtml((r.symptoms || []).join(', ') || 'None')}</td>
                    <td><strong>💊 ${escapeHtml(med)}</strong></td>
                    <td>🕒 ${escapeHtml(d.schedule || d.duration || 'Standard')}</td>
                    <td>${id ? `<button type="button" class="btn btn-outline btn-sm" onclick="deleteAdminReport('${escapeHtml(String(id))}')">🗑️</button>` : '—'}</td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="6">📋 Koi record nahi mila.</td></tr>`;
}

function renderAdminLogsTable(filterQuery = '') {
    const tbody = document.getElementById('doc-logins-tbody');
    if (!tbody) return;

    const q = filterQuery.trim().toLowerCase();
    const logs = (adminCachedData.loginLogs || []).filter((l) => {
        if (!q) return true;
        return `${l.userName || l.name || ''} ${l.email || ''} ${l.role || ''} ${l.status || ''}`.toLowerCase().includes(q);
    });

    tbody.innerHTML = logs.length
        ? logs.map((l) => `
            <tr>
                <td>👤 ${escapeHtml(l.userName || l.name || '-')}</td>
                <td>📧 ${escapeHtml(l.email || '-')}</td>
                <td>🏷️ ${escapeHtml(l.role || 'user')}</td>
                <td>✅ ${escapeHtml(l.status || 'success')}</td>
                <td>🕒 ${escapeHtml(l.loggedAt || l.createdAt || l.timestamp || '-')}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="5">🔐 Koi login activity nahi mili.</td></tr>`;
}

function renderAdminFeedbacksTable() {
    const tbody = document.getElementById('doc-feedbacks-tbody');
    if (!tbody) return;

    const fbs = adminCachedData.feedbacks || [];
    tbody.innerHTML = fbs.length
        ? fbs.map((f) => `
            <tr>
                <td><strong>👤 ${escapeHtml(f.userName || f.patientName || '-')}</strong></td>
                <td>📧 ${escapeHtml(f.userEmail || f.email || '-')}</td>
                <td>💬 ${escapeHtml(f.message || f.feedback || '-')}</td>
                <td>🕒 ${escapeHtml(f.createdAt || f.date || '-')}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="4">💬 Koi feedback nahi mila.</td></tr>`;
}

window.deleteAdminReport = async function (reportId) {
    if (!reportId) return;
    try {
        const res = await fetchWithTimeout(`/api/doctor/reports/${encodeURIComponent(reportId)}`, {
            method: 'DELETE',
            credentials: 'include'
        }, 10000);
        if (!res.ok) {
            showAdminNotice('Record delete nahi ho saka.', false);
            return;
        }
        showAdminNotice('Record delete ho gaya.');
        await setupDoctorPanel();
    } catch {
        showAdminNotice('Server se rabta nahi ho saka.', false);
    }
};

async function setupDoctorPanel() {
    if (!currentUser || currentUser.role !== 'doctor') return;

    const refreshBtn = document.getElementById('doc-refresh-btn');
    const logoutBtn = document.getElementById('doc-logout-btn');
    const reportSearch = document.getElementById('doc-report-search');
    const loginSearch = document.getElementById('doc-login-search');
    const clearLogsBtn = document.getElementById('doc-clear-logs-btn');
    const clearFbBtn = document.getElementById('doc-clear-fb-btn');

    if (refreshBtn && !refreshBtn.dataset.bound) {
        refreshBtn.dataset.bound = '1';
        refreshBtn.addEventListener('click', async () => {
            await setupDoctorPanel();
            showAdminNotice('Data refresh ho gaya.');
        });
    }
    if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = '1';
        logoutBtn.addEventListener('click', async () => {
            try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
            currentUser = null;
            window.location.replace('doctor.html');
        });
    }
    if (reportSearch && !reportSearch.dataset.bound) {
        reportSearch.dataset.bound = '1';
        reportSearch.addEventListener('input', (e) => renderAdminReportsTable(e.target.value));
    }
    if (loginSearch && !loginSearch.dataset.bound) {
        loginSearch.dataset.bound = '1';
        loginSearch.addEventListener('input', (e) => renderAdminLogsTable(e.target.value));
    }
    if (clearLogsBtn && !clearLogsBtn.dataset.bound) {
        clearLogsBtn.dataset.bound = '1';
        clearLogsBtn.addEventListener('click', async () => {
            await fetchWithTimeout('/api/doctor/logs', { method: 'DELETE', credentials: 'include' }, 10000);
            showAdminNotice('Login logs clear ho gaye.');
            await setupDoctorPanel();
        });
    }
    if (clearFbBtn && !clearFbBtn.dataset.bound) {
        clearFbBtn.dataset.bound = '1';
        clearFbBtn.addEventListener('click', async () => {
            await fetchWithTimeout('/api/doctor/feedbacks', { method: 'DELETE', credentials: 'include' }, 10000);
            showAdminNotice('Feedbacks clear ho gaye.');
            await setupDoctorPanel();
        });
    }

    try {
        const res = await fetchWithTimeout('/api/doctor/overview', {
            credentials: 'include',
            cache: 'no-store'
        }, 10000);

        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            showAdminNotice(`Overview API error (${res.status}): ${errText || 'Unauthorized'}`, false);
            renderAdminLogsTable('');
            renderAdminFeedbacksTable();
            return;
        }

        const data = await res.json();
        const reportsList = Array.isArray(data.reports) ? data.reports : [];
        const logsList = Array.isArray(data.loginLogs) ? data.loginLogs : (Array.isArray(data.logs) ? data.logs : []);
        const feedbacksList = Array.isArray(data.feedbacks) ? data.feedbacks : [];
        const rawStats = data.stats || {};

        const uniquePatients = new Set(
            reportsList.map((r) => (r.patientName || '').trim().toLowerCase()).filter(Boolean)
        ).size;

        const stats = {
            totalUsers: Number(rawStats.totalUsers ?? data.totalUsers ?? 0),
            totalPatients: Math.max(Number(rawStats.totalPatients ?? data.totalPatients ?? 0), uniquePatients),
            totalReports: Math.max(Number(rawStats.totalReports ?? data.totalReports ?? 0), reportsList.length),
            totalFeedbacks: Math.max(Number(rawStats.totalFeedbacks ?? data.totalFeedbacks ?? 0), feedbacksList.length)
        };

        setAdminText('doc-stat-users', stats.totalUsers);
        setAdminText('doc-stat-patients', stats.totalPatients);
        setAdminText('doc-stat-reports', stats.totalReports);
        setAdminText('doc-stat-feedbacks', stats.totalFeedbacks);

        adminCachedData = { stats, reports: reportsList, loginLogs: logsList, feedbacks: feedbacksList };

        renderAdminTopAnalytics(reportsList);
        renderAdminReportsTable(reportSearch ? reportSearch.value : '');
        renderAdminLogsTable(loginSearch ? loginSearch.value : '');
        renderAdminFeedbacksTable();
    } catch {
        showAdminNotice('Admin overview load nahi ho saka.', false);
        renderAdminLogsTable('');
        renderAdminFeedbacksTable();
    }
}
