/* =========================================================
   MedPulse AI — Complete frontend/app.js
   - Emojis Visible From Start To End Across All Pages & UI
   - Signup with Real Gmail OTP Verification
   - Separate User Login (No OTP) & Separate Admin Login
   - Forgot Password with Real Gmail OTP Verification
   - Admin Mode Lock Until Admin Logout
   - Test / Investigation Only When Needed
   - Persistent Session Across Home & Dashboard
   - PDF Report Download With Large App Name At The Top + Feedback
   ========================================================= */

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
        medicineToTake: 'Paracetamol 500mg + Cetirizine 10mg',
        duration: '3-5 Days',
        schedule: 'Paracetamol as needed + Cetirizine once daily',
        warningSigns: '⚠️ Stay hydrated and avoid cold triggers.',
        triggers: ['Dry Cough', 'Wet Cough / Phlegm', 'Sore Throat', 'Runny / Stuffy Nose', 'High Fever'],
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
        medicineToTake: 'LFTs (Liver Function Test) + Doctor Review',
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
let scannedReportFileName = sessionStorage.getItem('medpulseReportFile') || '';
let scannedReportNote = sessionStorage.getItem('medpulseReportNote') || '';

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
        if (emojiMap[href]) {
            a.textContent = emojiMap[href];
        }
    });
}

function startVoiceCapture(onTranscript, statusEl, buttonEl) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
        if (statusEl) {
            statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Voice recognition is not supported in this browser.</div>`;
        }
        return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    if (buttonEl) {
        buttonEl.classList.add('listening');
        buttonEl.textContent = '🎙️ Listening...';
    }

    rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript || '';
        onTranscript(transcript);
    };

    rec.onerror = () => {
        if (statusEl) {
            statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Could not capture voice clearly. Please try again.</div>`;
        }
    };

    rec.onend = () => {
        if (buttonEl) {
            buttonEl.classList.remove('listening');
            buttonEl.textContent = buttonEl.getAttribute('data-default-label') || '🎙️ Voice Select';
        }
    };

    rec.start();
}

async function fetchCurrentSession() {
    try {
        const res = await fetch('/api/auth/me', {
            credentials: 'include',
            cache: 'no-store'
        });
        if (res.status === 401 || res.status === 403) {
            currentUser = null;
            return null;
        }
        if (!res.ok) {
            return currentUser;
        }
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

    const path = window.location.pathname.split('/').pop() || 'index.html';
    const protectedPages = ['dashboard.html', 'symptoms.html', 'results.html', 'reports.html', 'patient.html'];

    const sessionCheck = await fetchCurrentSession();
    const isUnauthorized = sessionCheck === null && currentUser === null;

    if (currentUser && currentUser.role === 'doctor' && path !== 'doctor.html') {
        window.location.replace('doctor.html');
        return;
    }

    renderNavbarUserMenu();

    if (path === 'doctor.html') {
        handleDoctorPageAccess();
        return;
    }

    if (protectedPages.includes(path) && isUnauthorized) {
        const res = await fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' }).catch(() => null);
        if (!res || res.status === 401 || res.status === 403) {
            window.location.replace('login.html');
            return;
        }
    }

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
        if (navList) {
            navList.innerHTML = `<li><a href="doctor.html" class="active">🛡️ Admin Panel</a></li>`;
        }
        if (slot) {
            slot.innerHTML = `
                <button type="button" class="btn btn-primary btn-sm" id="nav-admin-logout-btn">🚪 Admin Logout</button>
            `;
            const adminLogout = document.getElementById('nav-admin-logout-btn');
            if (adminLogout) {
                adminLogout.addEventListener('click', async () => {
                    try {
                        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
                    } catch {
                        // Ignore
                    }
                    currentUser = null;
                    window.location.replace('doctor.html');
                });
            }
        }
        return;
    }

    document.querySelectorAll('.nav-links a').forEach((a) => {
        a.classList.toggle('active', a.getAttribute('href') === currentFile);
    });

    if (!slot) return;
    const adminActiveClass = currentFile === 'doctor.html' ? 'btn-primary' : 'btn-outline';

    if (!currentUser) {
        slot.innerHTML = `
            <a href="doctor.html" class="btn ${adminActiveClass} btn-sm">🛡️ Admin</a>
            <a href="login.html" class="btn btn-primary btn-sm">🔑 Login</a>
        `;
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
                <button type="button" class="btn btn-primary btn-sm" id="popover-logout-btn" style="width:100%;">🚪 Logout</button>
            </div>
        </div>
    `;

    const toggleBtn = document.getElementById('avatar-toggle-btn');
    const popover = document.getElementById('profile-popover');
    const logoutBtn = document.getElementById('popover-logout-btn');

    if (toggleBtn && popover) {
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            popover.classList.toggle('open');
        });
        document.addEventListener('click', (e) => {
            if (!popover.contains(e.target) && e.target !== toggleBtn) {
                popover.classList.remove('open');
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            } catch {
                // Ignore
            }
            currentUser = null;
            window.location.replace('login.html');
        });
    }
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

            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ Signing in...';
            feedback.innerHTML = '';

            try {
                const res = await fetch('/api/auth/admin-login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) {
                    feedback.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Invalid admin credentials.')}</div>`;
                    submitBtn.disabled = false;
                    submitBtn.textContent = '🔓 Sign In to Admin Panel';
                    return;
                }
                currentUser = data.user;
                renderNavbarUserMenu();
                if (gateEl) gateEl.style.display = 'none';
                if (viewEl) viewEl.style.display = 'block';
                await setupDoctorPanel();
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
                submitBtn.disabled = false;
                submitBtn.textContent = '🔓 Sign In to Admin Panel';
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

    if (toggleBtn && passInput) {
        toggleBtn.addEventListener('click', () => {
            const isPwd = passInput.type === 'password';
            passInput.type = isPwd ? 'text' : 'password';
            toggleBtn.textContent = isPwd ? '🙈 Hide' : '👁️ Show';
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim().toLowerCase();
        const password = passInput.value;
        const confirm = document.getElementById('signup-confirm').value;

        if (!name || !email || !email.includes('@')) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please enter a valid name and email address.</div>`;
            return;
        }
        if (password.length < 3) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Password must be at least 3 characters.</div>`;
            return;
        }
        if (password !== confirm) {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Passwords do not match.</div>`;
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = '📨 Sending OTP...';
        feedback.innerHTML = '';

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();
            if (!res.ok) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Unable to send OTP.')}</div>`;
                submitBtn.disabled = false;
                submitBtn.textContent = '📩 Send OTP';
                return;
            }

            pendingSignupEmail = email;
            if (otpBox) otpBox.style.display = 'block';
            if (otpInput) otpInput.value = '';
            feedback.innerHTML = `<div class="alert alert-safe">✅ ${escapeHtml(data.message || 'OTP sent to your Gmail inbox.')}</div>`;
            submitBtn.disabled = false;
            submitBtn.textContent = '🔁 Resend OTP';
        } catch {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable. Please try again later.</div>`;
            submitBtn.disabled = false;
            submitBtn.textContent = '📩 Send OTP';
        }
    });

    if (verifyOtpBtn) {
        verifyOtpBtn.addEventListener('click', async () => {
            const otp = (otpInput ? otpInput.value : '').trim();
            if (!pendingSignupEmail) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please fill the signup form and send OTP first.</div>`;
                return;
            }
            if (!otp) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please enter the 6-digit OTP from your Gmail.</div>`;
                return;
            }

            verifyOtpBtn.disabled = true;
            verifyOtpBtn.textContent = '⏳ Verifying...';

            try {
                const res = await fetch('/api/auth/signup/verify-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email: pendingSignupEmail, otp })
                });
                const data = await res.json();
                if (!res.ok) {
                    feedback.innerHTML = `<div class="alert alert-warn">❌ ${escapeHtml(data.message || 'OTP verification failed.')}</div>`;
                    verifyOtpBtn.disabled = false;
                    verifyOtpBtn.textContent = '✅ Verify OTP & Create Account';
                    return;
                }
                window.location.href = 'dashboard.html';
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
                verifyOtpBtn.disabled = false;
                verifyOtpBtn.textContent = '✅ Verify OTP & Create Account';
            }
        });
    }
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

    let pendingResetEmail = '';

    if (toggleBtn && passInput) {
        toggleBtn.addEventListener('click', () => {
            const isPwd = passInput.type === 'password';
            passInput.type = isPwd ? 'text' : 'password';
            toggleBtn.textContent = isPwd ? '🙈 Hide' : '👁️ Show';
        });
    }

    if (forgotBtn && resetBox) {
        forgotBtn.addEventListener('click', () => {
            resetBox.style.display = resetBox.style.display === 'none' ? 'block' : 'none';
            const loginEmailVal = document.getElementById('login-email').value.trim();
            const resetEmailEl = document.getElementById('reset-email');
            if (loginEmailVal && resetEmailEl && !resetEmailEl.value) {
                resetEmailEl.value = loginEmailVal;
            }
        });
    }

    if (sendResetOtpBtn) {
        sendResetOtpBtn.addEventListener('click', async () => {
            const email = document.getElementById('reset-email').value.trim().toLowerCase();
            if (!email || !email.includes('@')) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please enter a valid email address for OTP.</div>`;
                return;
            }

            sendResetOtpBtn.disabled = true;
            sendResetOtpBtn.textContent = '📨 Sending OTP...';
            feedback.innerHTML = '';

            try {
                const res = await fetch('/api/auth/forgot-password/send-otp', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email })
                });
                const data = await res.json();
                if (!res.ok) {
                    feedback.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Unable to send OTP.')}</div>`;
                    sendResetOtpBtn.disabled = false;
                    sendResetOtpBtn.textContent = '📩 Send Reset OTP';
                    return;
                }

                pendingResetEmail = email;
                if (resetOtpFields) resetOtpFields.style.display = 'block';
                if (resetOtpInput) resetOtpInput.value = '';
                feedback.innerHTML = `<div class="alert alert-safe">✅ ${escapeHtml(data.message || 'OTP sent to your Gmail inbox.')}</div>`;
                sendResetOtpBtn.disabled = false;
                sendResetOtpBtn.textContent = '🔁 Resend Reset OTP';
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
                sendResetOtpBtn.disabled = false;
                sendResetOtpBtn.textContent = '📩 Send Reset OTP';
            }
        });
    }

    if (confirmResetBtn) {
        confirmResetBtn.addEventListener('click', async () => {
            const email = (document.getElementById('reset-email').value.trim().toLowerCase() || pendingResetEmail);
            const otp = (resetOtpInput ? resetOtpInput.value : '').trim();
            const newPassword = document.getElementById('reset-new-password').value;

            if (!email || !otp || !newPassword) {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Please enter email, OTP code, and new password.</div>`;
                return;
            }

            confirmResetBtn.disabled = true;
            confirmResetBtn.textContent = '⏳ Updating...';

            try {
                const res = await fetch('/api/auth/reset-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ email, otp, newPassword })
                });
                const data = await res.json();
                feedback.innerHTML = `<div class="alert ${res.ok ? 'alert-safe' : 'alert-warn'}">${res.ok ? '✅' : '⚠️'} ${escapeHtml(data.message || 'Password reset status.')}</div>`;
                confirmResetBtn.disabled = false;
                confirmResetBtn.textContent = '🔐 Verify OTP & Reset Password';
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
                confirmResetBtn.disabled = false;
                confirmResetBtn.textContent = '🔐 Verify OTP & Reset Password';
            }
        });
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim().toLowerCase();
        const password = passInput.value;

        submitBtn.disabled = true;
        submitBtn.textContent = '🔑 Signing in...';
        feedback.innerHTML = '';

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (!res.ok) {
                feedback.innerHTML = `<div class="alert alert-warn">❌ ${escapeHtml(data.message || 'Invalid email or password.')}</div>`;
                submitBtn.disabled = false;
                submitBtn.textContent = '🔑 Login';
                return;
            }
            window.location.href = 'dashboard.html';
        } catch {
            feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable. Please try again later.</div>`;
            submitBtn.disabled = false;
            submitBtn.textContent = '🔑 Login';
        }
    });
}

async function loadAccountRecordsFromServer() {
    try {
        const res = await fetch('/api/records', { credentials: 'include' });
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

    const { reports } = await loadAccountRecordsFromServer();
    const testsCount = reports.filter((r) => r.disease && r.disease.requiresInvestigation).length;

    document.getElementById('stat-checkups').textContent = String(reports.length);
    document.getElementById('stat-tests-done').textContent = String(testsCount);
    document.getElementById('stat-prescriptions').textContent = String(reports.length);

    const tbody = document.getElementById('dashboard-recent-tbody');
    if (!reports.length) {
        tbody.innerHTML = `<tr><td colspan="6">🩺 No checkups recorded yet. Start a checkup to view records.</td></tr>`;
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
    const historyField = document.getElementById('medical-history');
    const reportInput = document.getElementById('report-image-input');
    const scanPreview = document.getElementById('report-scan-preview');
    const symptomChipsBox = document.getElementById('symptom-chips');

    function prefillPriorPatientIfPresent() {
        const typedName = nameInput.value.trim().toLowerCase();
        if (!typedName) return;
        const match = serverPatients.find((p) => p.name.toLowerCase() === typedName);
        if (match && !historyField.value.trim()) {
            historyField.value = `Prior (${match.id}): ${match.lastMedicineDraft || ''} — ${match.history || ''}`.trim();
        }
    }

    nameInput.addEventListener('blur', prefillPriorPatientIfPresent);

    function setStep(stepNum) {
        alertBox.innerHTML = '';
        panel1.style.display = stepNum === 1 ? 'block' : 'none';
        panel2.style.display = stepNum === 2 ? 'block' : 'none';
        panel3.style.display = stepNum === 3 ? 'block' : 'none';

        dot1.classList.toggle('active', stepNum === 1);
        dot1.classList.toggle('completed', stepNum > 1);
        dot2.classList.toggle('active', stepNum === 2);
        dot2.classList.toggle('completed', stepNum > 2);
        dot3.classList.toggle('active', stepNum === 3);

        line1.classList.toggle('active', stepNum >= 2);
        line2.classList.toggle('active', stepNum >= 3);

        if (stepNum === 3) {
            renderStep3MedicineCard();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    dot1.addEventListener('click', () => setStep(1));
    dot2.addEventListener('click', () => {
        if (validateStep1()) setStep(2);
    });
    dot3.addEventListener('click', () => {
        if (validateStep1() && validateStep2()) setStep(3);
    });

    ageInput.addEventListener('input', () => {
        const val = parseInt(ageInput.value, 10);
        ageLabel.textContent = Number.isNaN(val) ? 'Adult' : getAgeCategory(val);
    });

    genderSelect.addEventListener('change', () => {
        pregnancyWrap.style.display = genderSelect.value === 'Female' ? 'block' : 'none';
    });

    const voiceCmdBtn = document.getElementById('voice-command-btn');
    const voiceDictateBtn = document.getElementById('voice-dictate-btn');

    if (voiceCmdBtn) {
        voiceCmdBtn.addEventListener('click', () => {
            startVoiceCapture((spoken) => {
                const lower = spoken.toLowerCase();
                const extraInput = document.getElementById('extra-symptoms');
                const matchedWords = new Set();
                let anyMatched = false;

                SYMPTOM_OPTIONS.forEach((sym) => {
                    const parts = sym.toLowerCase().split(/[\/\s]+/).filter((w) => w.length > 2);
                    const hit = parts.some((w) => lower.includes(w));
                    if (hit) {
                        anyMatched = true;
                        parts.forEach((w) => matchedWords.add(w));
                        activeSymptoms.add(sym);
                        const chip = symptomChipsBox.querySelector(`[data-sym="${sym.replace(/"/g, '&quot;')}"]`);
                        if (chip) chip.classList.add('selected');
                    }
                });

                const tokens = lower
                    .replace(/[^a-z0-9\s]/g, ' ')
                    .split(/\s+/)
                    .filter((t) => t && !['and', 'or', 'the', 'with', 'have', 'got', 'symptom', 'symptoms'].includes(t) && !matchedWords.has(t));

                const extraSpoken = tokens.join(' ').trim();
                if (extraSpoken && extraInput) {
                    extraInput.value = extraInput.value ? `${extraInput.value}, ${extraSpoken}` : extraSpoken;
                }

                if (panel2.style.display === 'none' && validateStep1()) {
                    setStep(2);
                }

                alertBox.innerHTML = `<div class="alert alert-info">🎙️ Heard: "<strong>${escapeHtml(spoken)}</strong>"${anyMatched ? ' • 🩺 Symptom selected' : ''}${extraSpoken ? ` • 📝 Added to extra notes: "<strong>${escapeHtml(extraSpoken)}</strong>"` : ''}</div>`;
            }, alertBox, voiceCmdBtn);
        });
    }

    if (voiceDictateBtn) {
        voiceDictateBtn.addEventListener('click', () => {
            startVoiceCapture((spoken) => {
                const extraInput = document.getElementById('extra-symptoms');
                if (panel2.style.display !== 'none' && extraInput) {
                    extraInput.value = extraInput.value ? `${extraInput.value}, ${spoken}` : spoken;
                } else {
                    historyField.value = historyField.value ? `${historyField.value} ${spoken}` : spoken;
                }
            }, alertBox, voiceDictateBtn);
        });
    }

    reportInput.addEventListener('change', () => {
        const file = reportInput.files && reportInput.files[0];
        if (!file) {
            scannedReportFileName = '';
            scannedReportNote = '';
            sessionStorage.removeItem('medpulseReportFile');
            sessionStorage.removeItem('medpulseReportNote');
            scanPreview.innerHTML = '';
            return;
        }

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        const maxBytes = 5 * 1024 * 1024;
        if (!allowedTypes.includes(file.type)) {
            reportInput.value = '';
            alertBox.innerHTML = `<div class="alert alert-warn">⚠️ Please upload a JPEG, PNG, or WebP image.</div>`;
            return;
        }
        if (file.size > maxBytes) {
            reportInput.value = '';
            alertBox.innerHTML = `<div class="alert alert-warn">⚠️ Image size must be under 5 MB.</div>`;
            return;
        }

        scannedReportFileName = file.name;
        scannedReportNote = `Report image: ${file.name}`;
        sessionStorage.setItem('medpulseReportFile', scannedReportFileName);
        sessionStorage.setItem('medpulseReportNote', scannedReportNote);

        const reader = new FileReader();
        reader.onload = (ev) => {
            scanPreview.innerHTML = `
                <div class="alert alert-info" style="margin-bottom:0; display:flex; align-items:center; gap:0.85rem;">
                    <img src="${ev.target.result}" alt="Report preview" style="width:52px; height:52px; object-fit:cover; border-radius:8px;">
                    <div><strong>🖼️ ${escapeHtml(file.name)}</strong></div>
                </div>
            `;
        };
        reader.readAsDataURL(file);
    });

    symptomChipsBox.innerHTML = SYMPTOM_OPTIONS.map(
        (sym) => `<button type="button" class="chip-btn" data-sym="${escapeHtml(sym)}">🩺 ${escapeHtml(sym)}</button>`
    ).join('');

    symptomChipsBox.querySelectorAll('.chip-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const sym = btn.getAttribute('data-sym');
            if (activeSymptoms.has(sym)) {
                activeSymptoms.delete(sym);
                btn.classList.remove('selected');
            } else {
                activeSymptoms.add(sym);
                btn.classList.add('selected');
            }
            alertBox.innerHTML = '';
        });
    });

    function validateStep1() {
        const name = nameInput.value.trim();
        const ageRaw = ageInput.value;
        const age = parseInt(ageRaw, 10);
        if (!name || ageRaw === '' || Number.isNaN(age) || age < 0 || age > 120) {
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

    document.getElementById('to-step-2-btn').addEventListener('click', () => {
        if (!validateStep1()) return;
        prefillPriorPatientIfPresent();
        setStep(2);
    });

    document.getElementById('back-to-step-1-btn').addEventListener('click', () => setStep(1));

    document.getElementById('to-step-3-btn').addEventListener('click', () => {
        if (!validateStep1()) {
            setStep(1);
            return;
        }
        if (!validateStep2()) return;
        const matchedProfile = getDirectMedicineForSelectedSymptoms();
        chosenProfileId = matchedProfile.id;
        setStep(3);
    });

    document.getElementById('back-to-step-2-btn').addEventListener('click', () => setStep(2));

    document.getElementById('save-and-open-slip-btn').addEventListener('click', async () => {
        const saveBtn = document.getElementById('save-and-open-slip-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = '💾 Saving...';

        const payload = buildSubmissionPayload();
        try {
            const res = await fetch('/api/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                alertBox.innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Unable to save record.')}</div>`;
                saveBtn.disabled = false;
                saveBtn.textContent = '💾 Save & View Slip ->';
                return;
            }
            sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(data.prediction));
            window.location.href = 'results.html';
        } catch {
            alertBox.innerHTML = `<div class="alert alert-warn">⚠️ Server is unavailable.</div>`;
            saveBtn.disabled = false;
            saveBtn.textContent = '💾 Save & View Slip ->';
        }
    });
}

function getReportImageMedicines() {
    const fileInput = document.getElementById('report-image-input');
    const liveFileName = fileInput?.files?.[0]?.name || '';
    const fileName = String(liveFileName || scannedReportFileName || sessionStorage.getItem('medpulseReportFile') || '').toLowerCase();
    const notes = String(document.getElementById('medical-history')?.value || '').toLowerCase();
    const previewHasImg = Boolean(document.querySelector('#report-scan-preview img'));
    const hasReportImage = Boolean(fileName || previewHasImg);

    if (!hasReportImage) return [];

    const combined = `${fileName} ${notes}`;
    const meds = [];

    if (combined.includes('electrolyte') || combined.includes('sodium') || combined.includes('potassium') || combined.includes('bun') || combined.includes('renal')) {
        meds.push('ORS + Hydration Electrolyte Sachet');
        meds.push('Doctor Review for Low Potassium / BUN');
        meds.push('Oral Rehydration & Fluid Monitoring');
        return Array.from(new Set(meds)).slice(0, 3);
    }

    if (combined.includes('hb') || combined.includes('anemia')) {
        meds.push('Ferrous Sulfate + Folic Acid (Iron Supplement)');
    }
    if (combined.includes('alt') || combined.includes('sgpt') || combined.includes('liver') || combined.includes('lft')) {
        meds.push('Hepato-Support / Liver Care Syrup');
    }
    if (combined.includes('wbc') || combined.includes('crp') || combined.includes('esr') || combined.includes('infection')) {
        meds.push('ORS + Hydration Electrolyte Sachet');
    }

    if (!meds.length) {
        meds.push('ORS + Hydration Electrolyte Sachet');
        meds.push('Doctor Review for Low Potassium / BUN');
        meds.push('Oral Rehydration & Fluid Monitoring');
    }

    return Array.from(new Set(meds)).slice(0, 3);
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
        if (!needsUrgentTest && extra && (extra.includes('motion') || extra.includes('stomach') || extra.includes('vomit'))) {
            if (item.id === 'stomach-motion-med') score += 4;
        }
        return { ...item, score };
    }).sort((a, b) => b.score - a.score);

    const base = scored[0] || pool[0] || MEDICINE_PROFILES[0];
    const reportMeds = getReportImageMedicines();

    if (!reportMeds.length) {
        return { ...base, recommendedMedicines: [base.medicineToTake] };
    }

    const combinedList = Array.from(new Set([base.medicineToTake, ...reportMeds])).slice(0, 3);
    const fileInput = document.getElementById('report-image-input');
    const activeFileName = fileInput?.files?.[0]?.name || scannedReportFileName || sessionStorage.getItem('medpulseReportFile') || 'uploaded report';
    return {
        ...base,
        medicineToTake: combinedList.join(' + '),
        recommendedMedicines: combinedList,
        reportBasedNotes: `Lab report (${activeFileName}) detected; verify electrolytes, BUN, Hb, WBC/CRP, and ALT/SGPT with a doctor.`
    };
}

function renderStep3MedicineCard() {
    const selected = getDirectMedicineForSelectedSymptoms();
    chosenProfileId = selected.id;

    const extra = (document.getElementById('extra-symptoms')?.value || '').trim();
    const allSelectedSymptoms = [...Array.from(activeSymptoms), ...(extra ? [extra] : [])];
    const medsList = Array.isArray(selected.recommendedMedicines) && selected.recommendedMedicines.length
        ? selected.recommendedMedicines
        : [selected.medicineToTake];

    document.getElementById('step3-disease-title').textContent = `💊 Medicine to Take: ${selected.medicineToTake}`;
    document.getElementById('step3-disease-note').textContent = `🩺 Selected Symptoms: ${allSelectedSymptoms.join(', ')}`;

    const othersBox = document.getElementById('step3-other-diseases');
    othersBox.innerHTML = '';

    document.getElementById('step3-prescription-card').innerHTML = `
        <div class="prescription-slip">
            <span class="card-tag">💊 Selected Symptoms + Lab Report Medication</span>
            <h3 style="font-size:1.5rem; margin-bottom:0.75rem;">💊 Medicine to Take: ${escapeHtml(selected.medicineToTake)}</h3>
            <p><strong>📋 Recommended List:</strong> ${escapeHtml(medsList.join(' | '))}</p>
            <p style="margin-top:0.35rem;"><strong>🩺 Selected Symptoms:</strong> ${escapeHtml(allSelectedSymptoms.join(', '))}</p>
            <p style="margin-top:0.35rem;"><strong>⏳ Duration:</strong> ${escapeHtml(selected.duration)}</p>
            <p style="margin-top:0.35rem;"><strong>🕒 Schedule:</strong> ${escapeHtml(selected.schedule)}</p>
            ${selected.reportBasedNotes ? `<p style="margin-top:0.35rem;"><strong>🖼️ Lab Report Note:</strong> ${escapeHtml(selected.reportBasedNotes)}</p>` : ''}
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
    const pastHistorySummary = prior ? `Prior (${prior.id})` : 'First visit';
    const fileInput = document.getElementById('report-image-input');
    const fileName = fileInput?.files?.[0]?.name || scannedReportFileName || sessionStorage.getItem('medpulseReportFile') || '';
    const noteText = fileName ? `Report image: ${fileName}` : (scannedReportNote || sessionStorage.getItem('medpulseReportNote') || '');

    return {
        patientId: prior ? prior.id : undefined,
        patientName: name,
        age,
        gender,
        pregnancyStatus,
        medicalHistory: noteText ? `${medicalHistory} (${noteText})`.trim() : medicalHistory,
        pastHistorySummary,
        reportFileName: fileName,
        symptoms,
        assessment: {
            ...profile,
            relatedMedicine: profile.medicineToTake,
            suggestedMedicine: profile.medicineToTake
        }
    };
}

function sanitizePdfAscii(str) {
    return String(str || '')
        .replace(/[^\x20-\x7E]/g, '-')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
}

function wrapPdfText(text, maxChars) {
    const clean = sanitizePdfAscii(text);
    if (!clean) return ['-'];
    const words = clean.split(/\s+/);
    const lines = [];
    let current = '';

    words.forEach((word) => {
        const next = current ? `${current} ${word}` : word;
        if (next.length <= maxChars) {
            current = next;
        } else {
            if (current) lines.push(current);
            current = word.length > maxChars ? word.slice(0, maxChars) : word;
        }
    });
    if (current) lines.push(current);
    return lines.length ? lines : ['-'];
}

function downloadReportPdf(rec) {
    const d = rec.disease || {};
    const medToTake = d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg';
    const duration = d.duration || '2-3 Days';
    const schedule = d.schedule || 'As advised';
    const symptomsText = (rec.symptoms || []).join(', ') || 'None';
    const notesText = rec.medicalHistory || 'None';
    const dateText = (rec.createdAt || new Date().toISOString()).slice(0, 19).replace('T', ' ');

    const ops = [];
    ops.push('0.06 0.14 0.24 rg');
    ops.push('36 690 540 72 re f');
    ops.push('0.08 0.72 0.65 RG');
    ops.push('2 w');
    ops.push('36 690 540 72 re S');

    ops.push('BT');
    ops.push('/F2 26 Tf');
    ops.push('0.20 0.90 0.82 rg');
    ops.push('52 728 Td');
    ops.push('(MEDPULSE AI) Tj');
    ops.push('/F1 11 Tf');
    ops.push('0.78 0.85 0.92 rg');
    ops.push('0 -18 Td');
    ops.push('(MedPulse General & Triage Center - Official Medical Slip) Tj');
    ops.push('ET');

    ops.push('BT');
    ops.push('/F1 10 Tf');
    ops.push('0.35 0.42 0.52 rg');
    ops.push('42 664 Td');
    ops.push(`(Report ID: ${sanitizePdfAscii(rec.id || 'N/A')}   |   Date: ${sanitizePdfAscii(dateText)}) Tj`);
    ops.push('ET');

    ops.push('BT');
    ops.push('/F2 13 Tf');
    ops.push('0.07 0.11 0.18 rg');
    ops.push('42 634 Td');
    ops.push(`(Patient Name: ${sanitizePdfAscii(rec.patientName || 'Patient')}) Tj`);
    ops.push('/F1 12 Tf');
    ops.push('0 -20 Td');
    ops.push(`(Age / Gender: ${sanitizePdfAscii(String(rec.age || ''))} yrs   |   ${sanitizePdfAscii(rec.gender || '')}) Tj`);
    ops.push('ET');

    ops.push('0.94 0.98 0.97 rg');
    ops.push('42 465 528 118 re f');
    ops.push('0.05 0.58 0.53 RG');
    ops.push('1.5 w');
    ops.push('42 465 528 118 re S');

    let yCursor = 558;
    ops.push('BT');
    ops.push('/F2 14 Tf');
    ops.push('0.04 0.35 0.32 rg');
    ops.push(`56 ${yCursor} Td`);
    ops.push(`(Medicine to Take: ${sanitizePdfAscii(medToTake)}) Tj`);
    ops.push('ET');

    const detailLines = [
        ...wrapPdfText(`Selected Symptoms: ${symptomsText}`, 68).map((l) => `Symptoms: ${l.replace(/^Symptoms:\s*/, '')}`),
        ...wrapPdfText(`Duration: ${duration}`, 68),
        ...wrapPdfText(`Schedule: ${schedule}`, 68)
    ];

    yCursor -= 22;
    ops.push('BT');
    ops.push('/F1 11 Tf');
    ops.push('0.12 0.17 0.24 rg');
    ops.push(`56 ${yCursor} Td`);
    detailLines.slice(0, 4).forEach((line, idx) => {
        if (idx > 0) ops.push('0 -16 Td');
        ops.push(`(${sanitizePdfAscii(line)}) Tj`);
    });
    ops.push('ET');

    const noteLines = wrapPdfText(`Medical Notes: ${notesText}`, 76);
    ops.push('BT');
    ops.push('/F1 11 Tf');
    ops.push('0.20 0.26 0.35 rg');
    ops.push('42 435 Td');
    noteLines.slice(0, 3).forEach((line, idx) => {
        if (idx > 0) ops.push('0 -16 Td');
        ops.push(`(${sanitizePdfAscii(line)}) Tj`);
    });
    ops.push('ET');

    ops.push('BT');
    ops.push('/F1 9.5 Tf');
    ops.push('0.42 0.48 0.56 rg');
    ops.push('42 60 Td');
    ops.push('(Generated by MEDPULSE AI - Please consult a qualified physician for serious conditions.) Tj');
    ops.push('ET');

    const streamContent = ops.join('\n');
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
    objects.forEach((obj) => {
        offsets.push(pdf.length);
        pdf += `${obj}\n`;
    });

    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i += 1) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(rec.patientName || 'patient').replace(/\s+/g, '_')}_MedPulse_AI_Report.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

async function setupPrescriptionPage() {
    if (!currentUser) return;
    const out = document.getElementById('prescription-output');
    let rec = null;

    try {
        rec = JSON.parse(sessionStorage.getItem('medpulseLatestSlip') || 'null');
    } catch {
        rec = null;
    }

    if (!rec) {
        const { reports } = await loadAccountRecordsFromServer();
        rec = reports[0] || null;
    }

    if (!rec) {
        out.innerHTML = `
            <div class="card">
                <h3>💊 No Slip Available</h3>
                <p style="margin-bottom:1rem;">Complete a checkup first to generate a medication slip.</p>
                <a href="symptoms.html" class="btn btn-primary">🩺 Start Checkup</a>
            </div>
        `;
        return;
    }

    const d = rec.disease || {};
    out.innerHTML = `
        <div class="prescription-slip">
            <div class="slip-header">
                <div>
                    <span class="card-tag">💊 Medication Slip</span>
                    <h2 style="font-size:1.75rem; font-weight:800; margin-bottom:0.25rem;">🏥 MEDPULSE AI</h2>
                    <h3 style="font-size:1.3rem;">👤 ${escapeHtml(rec.patientName)}</h3>
                    <p class="helper-text">🎂 ${escapeHtml(String(rec.age))} yrs • ⚧ ${escapeHtml(rec.gender)}</p>
                </div>
                <div class="no-print">
                    <button type="button" class="btn btn-primary btn-sm" id="download-slip-btn">📄 Download PDF Report</button>
                </div>
            </div>

            <p><strong>🩺 Symptoms:</strong> ${escapeHtml((rec.symptoms || []).join(', '))}</p>
            <p style="margin-top:0.4rem;"><strong>📝 Notes:</strong> ${escapeHtml(rec.medicalHistory || 'None')}</p>

            <div class="card" style="margin-top:1.1rem;">
                <h3>💊
                Medicine to Take: ${escapeHtml(d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg')}</h3>
                <p><strong>⏳ Duration:</strong> ${escapeHtml(d.duration || '2-3 Days')}</p>
                <p><strong>🕒 Schedule:</strong> ${escapeHtml(d.schedule || 'As advised')}</p>
                ${d.reportBasedNotes ? `<p style="margin-top:0.4rem;"><strong>🖼️ Lab Report Note:</strong> ${escapeHtml(d.reportBasedNotes)}</p>` : ''}
                <p style="margin-top:0.4rem;">${escapeHtml(d.warningSigns || '')}</p>
            </div>

            <div class="card no-print" style="margin-top:1.2rem;">
                <h3>💬 Submit Feedback</h3>
                <div class="form-group" style="margin-top:0.6rem;">
                    <textarea id="feedback-message-input" class="form-control" placeholder="✍️ Write your feedback..."></textarea>
                </div>
                <button type="button" class="btn btn-outline btn-sm" id="submit-feedback-btn">📨 Submit Feedback</button>
                <div id="feedback-status-msg" style="margin-top:0.6rem;"></div>
            </div>
        </div>
    `;

    const dlBtn = document.getElementById('download-slip-btn');
    if (dlBtn) dlBtn.addEventListener('click', () => downloadReportPdf(rec));

    const fbBtn = document.getElementById('submit-feedback-btn');
    if (fbBtn) {
        fbBtn.addEventListener('click', async () => {
            const msgEl = document.getElementById('feedback-message-input');
            const statusEl = document.getElementById('feedback-status-msg');
            const message = msgEl.value.trim();
            if (!message) return;

            const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ message, patientName: rec.patientName })
            });
            if (res.ok) {
                msgEl.value = '';
                statusEl.innerHTML = `<div class="alert alert-safe">✅ Feedback submitted.</div>`;
            } else {
                statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Unable to submit feedback.</div>`;
            }
        });
    }
}

async function setupReportsPage() {
    if (!currentUser) return;
    const tbody = document.getElementById('reports-tbody');
    const clearBtn = document.getElementById('clear-reports-btn');

    if (clearBtn) {
        clearBtn.addEventListener('click', async () => {
            await fetch('/api/records', { method: 'DELETE', credentials: 'include' });
            sessionStorage.removeItem('medpulseLatestSlip');
            setupReportsPage();
        });
    }

    const { reports } = await loadAccountRecordsFromServer();
    if (!reports.length) {
        tbody.innerHTML = `<tr><td colspan="6">📋 No saved reports yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = reports.map((r, idx) => {
        const d = r.disease || {};
        return `
            <tr>
                <td>🕒 ${escapeHtml(r.createdAt || '')}</td>
                <td><strong>👤 ${escapeHtml(r.patientName)}</strong> (${escapeHtml(String(r.age))}y)</td>
                <td>🩺 ${escapeHtml((r.symptoms || []).join(', '))}</td>
                <td><strong>💊 ${escapeHtml(d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg')}</strong></td>
                <td>⏳ ${escapeHtml(d.duration || '')}</td>
                <td>
                    <button type="button" class="btn btn-outline btn-sm" onclick="openReportByIndex(${idx})">👁️ View</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="downloadReportByIndex(${idx})">📄 PDF</button>
                </td>
            </tr>
        `;
    }).join('');
}

window.openReportByIndex = function (idx) {
    if (serverReports[idx]) {
        sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(serverReports[idx]));
        window.location.href = 'results.html';
    }
};

window.downloadReportByIndex = function (idx) {
    if (serverReports[idx]) {
        downloadReportPdf(serverReports[idx]);
    }
};

async function setupPatientsPage() {
    if (!currentUser) return;
    const grid = document.getElementById('patients-grid');
    const { patients } = await loadAccountRecordsFromServer();

    if (!patients.length) {
        grid.innerHTML = `
            <div class="card">
                <h3>👤 No Patient Records</h3>
                <a href="symptoms.html" class="btn btn-primary btn-sm" style="margin-top:0.6rem;">🩺 Start Checkup</a>
            </div>
        `;
        return;
    }

    grid.innerHTML = patients.map((p) => `
        <div class="card">
            <span class="card-tag">🆔 ${escapeHtml(p.id)}</span>
            <h3>👤 ${escapeHtml(p.name)}</h3>
            <p>🎂 ${escapeHtml(String(p.age))} yrs • ⚧ ${escapeHtml(p.gender)}</p>
            <p style="margin-top:0.35rem;"><strong>💊 Medicine to Take: ${escapeHtml(p.lastMedicineDraft || 'Paracetamol 500mg')}</strong></p>
            <p class="helper-text">📝 ${escapeHtml(p.history || 'No additional notes')}</p>
        </div>
    `).join('');
}

function showAdminNotice(msg, isSafe = true) {
    const box = document.getElementById('doc-action-status');
    if (!box) return;
    box.innerHTML = `<div class="alert ${isSafe ? 'alert-safe' : 'alert-warn'}">${isSafe ? '✅' : '⚠️'} ${escapeHtml(msg)}</div>`;
}

function renderAdminTopAnalytics(reports) {
    const symBox = document.getElementById('doc-top-symptoms');
    const medBox = document.getElementById('doc-top-medicines');
    if (!symBox || !medBox) return;

    const symCounts = new Map();
    const medCounts = new Map();

    (reports || []).forEach((r) => {
        (r.symptoms || []).forEach((s) => {
            if (!s) return;
            symCounts.set(s, (symCounts.get(s) || 0) + 1);
        });
        const med = r.disease?.medicineToTake || r.disease?.suggestedMedicine || 'Paracetamol 500mg';
        medCounts.set(med, (medCounts.get(med) || 0) + 1);
    });

    const topSyms = Array.from(symCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const topMeds = Array.from(medCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);

    symBox.innerHTML = topSyms.length
        ? topSyms.map(([k, v]) => `<div style="margin-bottom:0.3rem;">🩺 <strong>${escapeHtml(k)}</strong> — ${v} time(s)</div>`).join('')
        : '🩺 No symptom data yet.';

    medBox.innerHTML = topMeds.length
        ? topMeds.map(([k, v]) => `<div style="margin-bottom:0.3rem;">💊 <strong>${escapeHtml(k)}</strong> — ${v} time(s)</div>`).join('')
        : '💊 No medicine data yet.';
}

function renderAdminReportsTable(filterQuery = '') {
    const reportsTbody = document.getElementById('doc-reports-tbody');
    if (!reportsTbody) return;

    const q = filterQuery.trim().toLowerCase();
    const reps = (adminCachedData.reports || []).filter((r) => {
        if (!q) return true;
        const d = r.disease || {};
        const blob = [
            r._ownerEmail || r.ownerEmail || '',
            r.patientName || '',
            String(r.age || ''),
            (r.symptoms || []).join(' '),
            d.medicineToTake || d.suggestedMedicine || '',
            d.schedule || d.duration || ''
        ].join(' ').toLowerCase();
        return blob.includes(q);
    });

    reportsTbody.innerHTML = reps.length
        ? reps.map((r) => {
            const d = r.disease || {};
            const symText = (r.symptoms || []).join(', ') || 'None specified';
            const medToTake = d.medicineToTake || d.suggestedMedicine || 'Paracetamol 500mg';
            const schedText = d.schedule || d.duration || 'Standard Guidance';
            return `
                <tr>
                    <td>📧 ${escapeHtml(r._ownerEmail || r.ownerEmail || '')}</td>
                    <td><strong>👤 ${escapeHtml(r.patientName)}</strong> (${escapeHtml(String(r.age))}y)</td>
                    <td>🩺 ${escapeHtml(symText)}</td>
                    <td><strong>💊 ${escapeHtml(medToTake)}</strong></td>
                    <td>🕒 ${escapeHtml(schedText)}</td>
                    <td><button type="button" class="btn btn-outline btn-sm" onclick="deleteAdminReport('${escapeHtml(r.id)}')">🗑️</button></td>
                </tr>
            `;
        }).join('')
        : `<tr><td colspan="6">📋 No matching checkup records found.</td></tr>`;
}

function renderAdminLogsTable(filterQuery = '') {
    const loginsTbody = document.getElementById('doc-logins-tbody');
    if (!loginsTbody) return;

    const q = filterQuery.trim().toLowerCase();
    const logs = (adminCachedData.loginLogs || []).filter((l) => {
        if (!q) return true;
        const blob = `${l.userName || ''} ${l.email || ''} ${l.role || ''} ${l.status || ''}`.toLowerCase();
        return blob.includes(q);
    });

    loginsTbody.innerHTML = logs.length
        ? logs.map((l) => `
            <tr>
                <td>👤 ${escapeHtml(l.userName)}</td>
                <td>📧 ${escapeHtml(l.email)}</td>
                <td>🏷️ ${escapeHtml(l.role)}</td>
                <td>✅ ${escapeHtml(l.status)}</td>
                <td>🕒 ${escapeHtml(l.loggedAt)}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="5">🔐 No login activity recorded yet.</td></tr>`;
}

function renderAdminFeedbacksTable() {
    const fbTbody = document.getElementById('doc-feedbacks-tbody');
    if (!fbTbody) return;

    const fbs = adminCachedData.feedbacks || [];
    fbTbody.innerHTML = fbs.length
        ? fbs.map((f) => `
            <tr>
                <td><strong>👤 ${escapeHtml(f.userName)}</strong></td>
                <td>📧 ${escapeHtml(f.userEmail)}</td>
                <td>💬 ${escapeHtml(f.message)}</td>
                <td>🕒 ${escapeHtml(f.createdAt)}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="4">💬 No feedback submitted yet.</td></tr>`;
}

window.deleteAdminReport = async function (reportId) {
    if (!reportId) return;
    await fetch(`/api/doctor/reports/${encodeURIComponent(reportId)}`, {
        method: 'DELETE',
        credentials: 'include'
    });
    showAdminNotice('Checkup record deleted.');
    setupDoctorPanel();
};

function copyAdminSummaryText() {
    const s = adminCachedData.stats || {};
    const summary = [
        'MEDPULSE AI — ADMIN SUMMARY',
        `Total Users: ${s.totalUsers || 0}`,
        `Total Patients: ${s.totalPatients || 0}`,
        `Total Checkups: ${s.totalReports || 0}`,
        `Total Feedbacks: ${s.totalFeedbacks || 0}`
    ].join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary)
            .then(() => showAdminNotice('Admin summary copied to clipboard.'))
            .catch(() => showAdminNotice('Could not copy summary.', false));
    } else {
        showAdminNotice(summary, true);
    }
}

function exportAdminCheckupsCsv() {
    const reps = adminCachedData.reports || [];
    const headers = ['Account Email', 'Patient Name', 'Age', 'Gender', 'Symptoms', 'Medicine To Take', 'Schedule', 'Duration', 'Created At'];
    const rows = reps.map((r) => {
        const d = r.disease || {};
        return [
            r._ownerEmail || r.ownerEmail || '',
            r.patientName || '',
            r.age || '',
            r.gender || '',
            (r.symptoms || []).join(' | '),
            d.medicineToTake || d.suggestedMedicine || '',
            d.schedule || '',
            d.duration || '',
            r.createdAt || ''
        ];
    });

    const csvContent = [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medpulse_admin_checkups_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showAdminNotice('Checkups CSV downloaded.');
}

async function setupDoctorPanel() {
    if (!currentUser || currentUser.role !== 'doctor') return;

    const refreshBtn = document.getElementById('doc-refresh-btn');
    const copyBtn = document.getElementById('doc-copy-summary-btn');
    const exportBtn = document.getElementById('doc-export-csv-btn');
    const logoutBtn = document.getElementById('doc-logout-btn');
    const reportSearch = document.getElementById('doc-report-search');
    const loginSearch = document.getElementById('doc-login-search');
    const clearLogsBtn = document.getElementById('doc-clear-logs-btn');
    const clearFbBtn = document.getElementById('doc-clear-fb-btn');

    if (refreshBtn && !refreshBtn.dataset.bound) {
        refreshBtn.dataset.bound = '1';
        refreshBtn.addEventListener('click', () => {
            setupDoctorPanel();
            showAdminNotice('Admin data refreshed.');
        });
    }
    if (copyBtn && !copyBtn.dataset.bound) {
        copyBtn.dataset.bound = '1';
        copyBtn.addEventListener('click', () => copyAdminSummaryText());
    }
    if (exportBtn && !exportBtn.dataset.bound) {
        exportBtn.dataset.bound = '1';
        exportBtn.addEventListener('click', () => exportAdminCheckupsCsv());
    }
    if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = '1';
        logoutBtn.addEventListener('click', async () => {
            try {
                await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
            } catch {
                // Ignore
            }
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
            await fetch('/api/doctor/logs', { method: 'DELETE', credentials: 'include' });
            showAdminNotice('Login logs cleared.');
            setupDoctorPanel();
        });
    }
    if (clearFbBtn && !clearFbBtn.dataset.bound) {
        clearFbBtn.dataset.bound = '1';
        clearFbBtn.addEventListener('click', async () => {
            await fetch('/api/doctor/feedbacks', { method: 'DELETE', credentials: 'include' });
            showAdminNotice('Feedback records cleared.');
            setupDoctorPanel();
        });
    }

    try {
        const res = await fetch('/api/doctor/overview', {
            credentials: 'include',
            cache: 'no-store'
        });
        if (!res.ok) return;
        const data = await res.json();
        const reportsList = Array.isArray(data.reports) ? data.reports : [];
        const logsList = Array.isArray(data.loginLogs) ? data.loginLogs : [];
        const feedbacksList = Array.isArray(data.feedbacks) ? data.feedbacks : [];
        const rawStats = data.stats || {};

        const stats = {
            totalUsers: Number(rawStats.totalUsers ?? 0),
            totalPatients: Number(rawStats.totalPatients ?? 0),
            totalReports: Math.max(Number(rawStats.totalReports ?? 0), reportsList.length),
            totalFeedbacks: Math.max(Number(rawStats.totalFeedbacks ?? 0), feedbacksList.length)
        };

        const usersEl = document.getElementById('doc-stat-users');
        const patientsEl = document.getElementById('doc-stat-patients');
        const reportsEl = document.getElementById('doc-stat-reports');
        const feedbacksEl = document.getElementById('doc-stat-feedbacks');

        if (usersEl) usersEl.textContent = String(stats.totalUsers);
        if (patientsEl) patientsEl.textContent = String(stats.totalPatients);
        if (reportsEl) reportsEl.textContent = String(stats.totalReports);
        if (feedbacksEl) feedbacksEl.textContent = String(stats.totalFeedbacks);

        adminCachedData = {
            stats,
            reports: reportsList,
            loginLogs: logsList,
            feedbacks: feedbacksList
        };

        renderAdminTopAnalytics(adminCachedData.reports);
        renderAdminReportsTable(reportSearch ? reportSearch.value : '');
        renderAdminLogsTable(loginSearch ? loginSearch.value : '');
        renderAdminFeedbacksTable();
    } catch {
        // Handled cleanly
    }
}
