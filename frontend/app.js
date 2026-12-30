const DOCTOR_PANEL = [
    { id: 'doc-tariq', name: 'DR. M Tariq Khan', specialty: '❤️ Heart Specialist', location: 'DHQ Layyah', timing: '8am to 7pm', startHour: 8, endHour: 19 },
    { id: 'doc-asim', name: 'DR. M Asim Mehadi', specialty: '👶 Child Specialist', location: 'DHQ Layyah', timing: '8am to 7pm', startHour: 8, endHour: 19 },
    { id: 'doc-muneer', name: 'DR. M Muneer Khan', specialty: '🫁 Respiratory Diseases', location: 'DHQ Layyah', timing: '8am to 5pm', startHour: 8, endHour: 17 },
    { id: 'doc-yahaya', name: 'DR. M Yahaya', specialty: '🔪 Laparoscopic Surgeon', location: 'Yahaya Institute, Ghora Chok Layyah', timing: '9am to 6pm', startHour: 9, endHour: 18 }
];

const MEDICINE_FREQUENCY_RULES = {
    'High Fever': { adult: { name: 'Paracetamol 500mg', freq: '3 to 4 times daily (every 6 hours if needed)' }, child: { name: 'Paracetamol Syrup 120mg/5ml', freq: '3 times daily (weight-adjusted)' }, duration: '2-3 Days', tests: ['CBC', 'Dengue / Malaria Screen (if > 48h)'], severe: false },
    'Low-Grade Fever / Chills': { adult: { name: 'Paracetamol 500mg', freq: '2 to 3 times daily as needed' }, child: { name: 'Paracetamol Syrup 120mg/5ml', freq: '2 to 3 times daily' }, duration: '2-3 Days', tests: ['CBC'], severe: false },
    'Dry Cough': { adult: { name: 'Dextromethorphan Syrup', freq: '3 times daily' }, child: { name: 'Saline Nasal Drops', freq: '2 times daily' }, duration: '3-5 Days', tests: ['Chest X-Ray (if persistent)'], severe: false },
    'Wet Cough / Phlegm': { adult: { name: 'Ambroxol 30mg', freq: '3 times daily' }, child: { name: 'Pediatric Mucolytic (Physician dose)', freq: '2 times daily' }, duration: '3-5 Days', tests: ['Chest X-Ray', 'Sputum Routine'], severe: false },
    'Sore Throat': { adult: { name: 'Benzydamine Gargle + Paracetamol 500mg', freq: 'Gargle 3 times daily; tablet if needed' }, child: { name: 'Warm Saline Gargle', freq: '2 to 3 times daily' }, duration: '3-5 Days', tests: ['Throat Swab'], severe: false },
    'Runny / Stuffy Nose': { adult: { name: 'Loratadine 10mg', freq: '1 time daily' }, child: { name: 'Saline Nasal Spray', freq: '2 to 3 times daily' }, duration: '3-5 Days', tests: [], severe: false },
    'Mild Headache': { adult: { name: 'Paracetamol 500mg', freq: '1 to 2 times daily as needed' }, child: { name: 'Paracetamol Syrup', freq: '1 to 2 times daily' }, duration: '1-2 Days', tests: [], severe: false },
    'Stomach Pain / Acidity': { adult: { name: 'Omeprazole 20mg', freq: '1 time daily (30 minutes before breakfast)' }, child: { name: 'Pediatric Antacid (Physician advice)', freq: '1 to 2 times daily' }, duration: '5-7 Days', tests: ['Ultrasound Abdomen'], severe: false },
    'Bloating / Indigestion': { adult: { name: 'Simethicone 80mg', freq: '3 times daily after meals' }, child: { name: 'Simethicone Drops', freq: '2 times daily' }, duration: '3 Days', tests: [], severe: false },
    'Nausea / Vomiting': { adult: { name: 'Ondansetron 4mg', freq: '2 times daily as needed' }, child: { name: 'ORS + Ondansetron (Physician dose)', freq: 'Small sips after each episode' }, duration: '2-3 Days', tests: ['Serum Electrolytes'], severe: false },
    'Loose Motions / Diarrhea': { adult: { name: 'ORS Sachet + Zinc 20mg', freq: 'ORS after each stool; Zinc 1 time daily' }, child: { name: 'ORS + Zinc Syrup', freq: 'ORS after each stool; Zinc 1 time daily' }, duration: '3-5 Days', tests: ['Stool R/E'], severe: false },
    'Constipation': { adult: { name: 'Ispaghula Husk', freq: '1 time daily at bedtime with water' }, child: { name: 'Lactulose Syrup', freq: '1 time daily' }, duration: '3-5 Days', tests: [], severe: false },
    'Body Aches / Fatigue': { adult: { name: 'Paracetamol 500mg', freq: '2 times daily as needed' }, child: { name: 'Pediatric Multivitamin', freq: '1 time daily' }, duration: '3 Days', tests: ['CBC', 'Vitamin D'], severe: false },
    'Joint / Muscle Pain': { adult: { name: 'Paracetamol 500mg', freq: '3 times daily' }, child: { name: 'Pediatric Analgesic', freq: '2 times daily' }, duration: '3-5 Days', tests: ['Uric Acid', 'RA Factor'], severe: false },
    'Burning / Painful Urination': { adult: { name: 'Hydration + Urinary Antiseptic (Physician check)', freq: '2 times daily' }, child: { name: 'Pediatric Evaluation', freq: 'As directed by physician' }, duration: '3-5 Days', tests: ['Urine R/E & Culture'], severe: false },
    'Skin Rash / Itching': { adult: { name: 'Loratadine 10mg', freq: '1 time daily (evening)' }, child: { name: 'Calamine Lotion', freq: '2 times daily (topical)' }, duration: '3-5 Days', tests: ['Allergy / IgE Check'], severe: false },
    'Severe Headache': { duration: 'Immediate', tests: ['BP Check', 'CT Brain / Neurology Review'], severe: true },
    'Chest Pain / Tightness': { duration: 'Immediate', tests: ['ECG', 'Troponin-I', 'Chest X-Ray'], severe: true },
    'Shortness of Breath': { duration: 'Immediate', tests: ['SpO2 Check', 'ECG', 'Chest X-Ray'], severe: true },
    'Palpitations / Fast Heartbeat': { duration: 'Immediate', tests: ['ECG', 'Thyroid Panel (TSH)'], severe: true },
    'Dizziness / High BP': { duration: 'Immediate', tests: ['BP Monitoring', 'CBC'], severe: true },
    'Lightheadedness / Fainting Feel': { duration: 'Immediate', tests: ['ECG', 'BP Check', 'Blood Sugar'], severe: true },
    'Frequent Urination / Thirst': { duration: '2-3 Days', tests: ['Fasting / Random Blood Sugar', 'HbA1c'], severe: true },
    'Yellowish Eyes / Liver Discomfort': { duration: 'Immediate', tests: ['LFTs', 'Hepatitis B & C Panel'], severe: true }
};

const SYMPTOM_OPTIONS = Object.keys(MEDICINE_FREQUENCY_RULES);

let currentUser = null;
let serverPatients = [];
let serverReports = [];
let activeSymptoms = new Set();
let lastComputedPlan = null;

function escapeHtml(val) {
    return String(val || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getAgeCategory(age) {
    const n = Number(age);
    if (Number.isNaN(n) || n < 0) return 'Adult';
    if (n < 13) return 'Child';
    if (n < 18) return 'Adolescent';
    if (n >= 60) return 'Older Adult';
    return 'Adult';
}

function format12Hour(totalMinutes) {
    const mins = ((totalMinutes % 1440) + 1440) % 1440;
    const h24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function generateDoctorSlot(doc, seedText = '') {
    const startMin = (doc.startHour || 8) * 60;
    const endMin = Math.max(startMin + 60, (doc.endHour || 17) * 60 - 30);
    const span = endMin - startMin;
    const nonce = `${seedText}|${Date.now()}|${Math.random()}`;
    let hash = 0;
    for (let i = 0; i < nonce.length; i += 1) hash = (hash * 31 + nonce.charCodeAt(i)) % 1000000007;
    const rounded = Math.round((startMin + (hash % span)) / 15) * 15;
    return format12Hour(Math.min(endMin, Math.max(startMin, rounded)));
}

function applySavedTheme() {
    const saved = localStorage.getItem('medpulseTheme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
        btn.textContent = saved === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
    });
}

function injectThemeControlOnly() {
    const navRight = document.querySelector('.nav-right');
    if (navRight && !document.getElementById('global-theme-toggle')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'global-theme-toggle';
        btn.className = 'theme-toggle-btn';
        btn.addEventListener('click', () => {
            const cur = document.documentElement.getAttribute('data-theme') || 'dark';
            const next = cur === 'dark' ? 'light' : 'dark';
            localStorage.setItem('medpulseTheme', next);
            document.documentElement.setAttribute('data-theme', next);
            applySavedTheme();
        });
        navRight.insertBefore(btn, navRight.firstChild);
        applySavedTheme();
    }
}

function decorateNavWithEmojis() {
    const navList = document.querySelector('.nav-links');
    if (!navList) return;

    if (currentUser && currentUser.role === 'doctor') {
        navList.innerHTML = `<li><a href="doctor.html" class="active" id="nav-admin-link">🛡️ Admin Panel</a></li>`;
        return;
    }

    const labelMap = {
        'index.html': '🏠 Home',
        'dashboard.html': '📊 Dashboard',
        'symptoms.html': '🩺 Checkup',
        'results.html': '💊 Slip',
        'reports.html': '📋 Reports',
        'patient.html': '👤 Patients',
        'doctor.html': '🛡️ Admin Panel'
    };

    navList.querySelectorAll('.panel-nav-item, a[href*="doctor.html"]').forEach((el) => {
        const li = el.tagName === 'LI' ? el : el.closest('li');
        if (li) li.remove();
    });

    navList.querySelectorAll('a').forEach((a) => {
        const href = (a.getAttribute('href') || '').split('?')[0].split('/').pop();
        if (labelMap[href]) a.textContent = labelMap[href];
    });

    const patientsLink = navList.querySelector('a[href="patient.html"]');
    const patientsLi = patientsLink ? patientsLink.closest('li') : null;

    const adminLi = document.createElement('li');
    adminLi.className = 'panel-nav-item';
    adminLi.innerHTML = `<a href="doctor.html" id="nav-admin-link">🛡️ Admin Panel</a>`;

    const doctorLi = document.createElement('li');
    doctorLi.className = 'panel-nav-item';
    doctorLi.innerHTML = `<a href="doctor.html?panel=doctor" id="nav-doctor-link">👨‍⚕️ Doctor Panel</a>`;

    if (patientsLi && patientsLi.parentNode) {
        patientsLi.insertAdjacentElement('afterend', adminLi);
        adminLi.insertAdjacentElement('afterend', doctorLi);
    } else {
        navList.appendChild(adminLi);
        navList.appendChild(doctorLi);
    }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try { return await fetch(url, { ...options, signal: controller.signal }); }
    finally { clearTimeout(timer); }
}

async function fetchCurrentSession() {
    try {
        const res = await fetchWithTimeout('/api/auth/me', { credentials: 'include', cache: 'no-store' }, 8000);
        if (res.status === 401 || res.status === 403) { currentUser = null; return null; }
        if (!res.ok) return currentUser;
        const data = await res.json();
        currentUser = data.user || null;
        return currentUser;
    } catch { return currentUser; }
}

document.addEventListener('DOMContentLoaded', async () => {
    applySavedTheme();
    injectThemeControlOnly();
    const path = window.location.pathname.split('/').pop() || 'index.html';
    const protectedPages = ['dashboard.html', 'symptoms.html', 'results.html', 'reports.html', 'patient.html'];

    const sessionCheck = await fetchCurrentSession();
    if (sessionCheck === null && currentUser === null && protectedPages.includes(path)) {
        window.location.replace('login.html');
        return;
    }

    decorateNavWithEmojis();
    renderNavbarUserMenu();

    if (path === 'doctor.html') { handleDoctorPageAccess(); return; }
    if (document.getElementById('signup-form')) setupSignup();
    if (document.getElementById('login-form')) setupLogin();
    if (document.getElementById('dashboard-view')) setupDashboard();
    if (document.getElementById('symptoms-view')) setupDiagnosisFlow();
    if (document.getElementById('prescription-output')) setupPrescriptionPage();
    if (document.getElementById('reports-tbody')) setupReportsPage();
    if (document.getElementById('patients-grid')) setupPatientsPage();
});

function renderNavbarUserMenu() {
    const slot = document.getElementById('nav-auth-slot');
    if (!slot) return;
    if (currentUser && currentUser.role === 'doctor') {
        slot.innerHTML = `<button type="button" class="btn btn-primary btn-sm" id="nav-admin-logout-btn">🚪 Admin Logout</button>`;
        document.getElementById('nav-admin-logout-btn')?.addEventListener('click', async () => {
            try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
            currentUser = null;
            window.location.replace('doctor.html?panel=doctor');
        });
        return;
    }
    if (!currentUser) {
        slot.innerHTML = `<a href="login.html" class="btn btn-primary btn-sm">🔑 Login</a>`;
        return;
    }
    const initial = (currentUser.name || currentUser.email || 'U').trim().charAt(0).toUpperCase();
    slot.innerHTML = `
        <div class="profile-menu-wrap">
            <button type="button" class="avatar-circle" id="avatar-toggle-btn">${escapeHtml(initial)}</button>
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
    toggleBtn?.addEventListener('click', (e) => { e.stopPropagation(); popover?.classList.toggle('open'); });
    document.addEventListener('click', (e) => { if (popover && !popover.contains(e.target) && e.target !== toggleBtn) popover.classList.remove('open'); });
    document.getElementById('popover-logout-btn')?.addEventListener('click', async () => {
        try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
        currentUser = null;
        window.location.replace('login.html');
    });
}

function renderDoctorsDirectoryGrid() {
    const grid = document.getElementById('doctors-directory-grid');
    const feedback = document.getElementById('doctor-booking-feedback');
    if (!grid) return;

    grid.innerHTML = DOCTOR_PANEL.map((doc) => `
        <div class="card">
            <span class="card-tag">${escapeHtml(doc.specialty)}</span>
            <h3>👨‍⚕️ ${escapeHtml(doc.name)}</h3>
            <p>📍 <strong>Address:</strong> ${escapeHtml(doc.location)}</p>
            <p style="margin-top:0.35rem;">🕒 <strong>Duty Hours:</strong> ${escapeHtml(doc.timing)}</p>
            <button type="button" class="btn btn-primary btn-sm book-dir-btn" data-doc-id="${escapeHtml(doc.id)}" style="margin-top:0.9rem;">📅 Book Appointment</button>
        </div>
    `).join('');

    grid.querySelectorAll('.book-dir-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!currentUser) { window.location.href = 'login.html'; return; }
            const doc = DOCTOR_PANEL.find((d) => d.id === btn.getAttribute('data-doc-id'));
            if (!doc) return;
            const assignedSlot = generateDoctorSlot(doc, currentUser.email || currentUser.name);
            btn.disabled = true; btn.textContent = '⏳ Booking...';
            try {
                const res = await fetchWithTimeout('/api/appointments', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                    body: JSON.stringify({
                        patientName: currentUser.name, doctorName: doc.name, specialty: doc.specialty,
                        location: doc.location, timing: assignedSlot,
                        smsMessage: `Appointment confirmed for ${currentUser.name} with ${doc.name} at ${doc.location} on ${assignedSlot}. Please arrive early.`
                    })
                }, 10000);
                if (res.ok) {
                    const data = await res.json();
                    sessionStorage.setItem('medpulseLatestAppointment', JSON.stringify(data.appointment));
                    feedback.innerHTML = `<div class="alert alert-safe">✅ Appointment booked with <strong>${escapeHtml(doc.name)}</strong> at <strong>${escapeHtml(assignedSlot)}</strong> (${escapeHtml(doc.location)}). Please arrive early.</div>`;
                } else {
                    feedback.innerHTML = `<div class="alert alert-warn">⚠️ Unable to book appointment.</div>`;
                }
            } catch {
                feedback.innerHTML = `<div class="alert alert-warn">⚠️ Server connection failed.</div>`;
            } finally {
                btn.disabled = false; btn.textContent = '📅 Book Appointment';
            }
        });
    });
}

function handleDoctorPageAccess() {
    renderDoctorsDirectoryGrid();
    const isAdminLoggedIn = Boolean(currentUser && currentUser.role === 'doctor');
    const panelParam = new URLSearchParams(window.location.search).get('panel');

    const headingEl = document.getElementById('panel-main-heading');
    const subtitleEl = document.getElementById('panel-main-subtitle');
    const doctorSection = document.getElementById('doctor-directory-section');
    const gateEl = document.getElementById('doctor-login-gate');
    const viewEl = document.getElementById('doctor-view');

    if (isAdminLoggedIn) {
        document.getElementById('nav-admin-link')?.classList.add('active');
        if (headingEl) headingEl.textContent = '🛡️ Admin Panel';
        if (subtitleEl) subtitleEl.textContent = 'Manage administrator records, patient checkups, login activity, and user feedback.';
        if (doctorSection) doctorSection.style.display = 'none';
        if (gateEl) gateEl.style.display = 'none';
        if (viewEl) viewEl.style.display = 'block';
        setupDoctorPanel();
        return;
    }

    if (panelParam === 'doctor') {
        document.getElementById('nav-doctor-link')?.classList.add('active');
        document.getElementById('nav-admin-link')?.classList.remove('active');
        if (headingEl) headingEl.textContent = '👨‍⚕️ Doctor Panel';
        if (subtitleEl) subtitleEl.textContent = 'Specialist doctors in Layyah with dynamic appointment slots.';
        if (gateEl) gateEl.style.display = 'none';
        if (viewEl) viewEl.style.display = 'none';
        if (doctorSection) doctorSection.style.display = 'block';
    } else {
        document.getElementById('nav-admin-link')?.classList.add('active');
        document.getElementById('nav-doctor-link')?.classList.remove('active');
        if (headingEl) headingEl.textContent = '🛡️ Admin Panel';
        if (subtitleEl) subtitleEl.textContent = 'Sign in to access administrator records.';
        if (doctorSection) doctorSection.style.display = 'none';
        if (viewEl) viewEl.style.display = 'none';
        if (gateEl) gateEl.style.display = 'block';
    }

    const docForm = document.getElementById('doctor-panel-login-form');
    if (docForm && !docForm.dataset.bound) {
        docForm.dataset.bound = '1';
        docForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('doc-login-email').value.trim().toLowerCase();
            const password = document.getElementById('doc-login-password').value;
            const res = await fetchWithTimeout('/api/auth/admin-login', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
                body: JSON.stringify({ email, password })
            }, 10000);
            const data = await res.json();
            if (!res.ok) {
                document.getElementById('doctor-login-feedback').innerHTML = `<div class="alert alert-warn">⚠️ ${escapeHtml(data.message || 'Invalid credentials')}</div>`;
                return;
            }
            currentUser = data.user;
            window.location.replace('doctor.html');
        });
    }
}

async function setupDoctorPanel() {
    if (!currentUser || currentUser.role !== 'doctor') return;
    document.getElementById('doc-logout-btn')?.addEventListener('click', async () => {
        try { await fetchWithTimeout('/api/auth/logout', { method: 'POST', credentials: 'include' }, 5000); } catch {}
        currentUser = null;
        window.location.replace('doctor.html?panel=doctor');
    });

    try {
        const res = await fetchWithTimeout('/api/doctor/overview', { credentials: 'include', cache: 'no-store' }, 8000);
        if (!res.ok) return;
        const data = await res.json();
        const stats = data.stats || {};
        document.getElementById('doc-stat-users').textContent = String(stats.totalUsers ?? 0);
        document.getElementById('doc-stat-patients').textContent = String(stats.totalPatients ?? 0);
        document.getElementById('doc-stat-reports').textContent = String(stats.totalReports ?? 0);
        document.getElementById('doc-stat-feedbacks').textContent = String(stats.totalFeedbacks ?? 0);

        const repBody = document.getElementById('doc-reports-tbody');
        if (repBody) {
            const rows = data.reports || [];
            repBody.innerHTML = rows.length ? rows.map((r) => `
                <tr>
                    <td>📧 ${escapeHtml(r._ownerEmail || '-')}</td>
                    <td>👤 ${escapeHtml(r.patientName || '-')}</td>
                    <td>🩺 ${escapeHtml((r.symptoms || []).join(', '))}</td>
                    <td>💊 ${escapeHtml(r.disease?.medicineToTake || '-')}</td>
                    <td>🧪 ${escapeHtml((r.suggestedTests || []).join(', ') || 'None')}</td>
                    <td>🕒 ${escapeHtml((r.createdAt || '').slice(0, 16))}</td>
                </tr>
            `).join('') : `<tr><td colspan="6">No checkup records found.</td></tr>`;
        }

        const logBody = document.getElementById('doc-logins-tbody');
        if (logBody) {
            const logs = data.loginLogs || [];
            logBody.innerHTML = logs.length ? logs.map((l) => `
                <tr>
                    <td>👤 ${escapeHtml(l.userName || '-')}</td>
                    <td>📧 ${escapeHtml(l.email || '-')}</td>
                    <td>🎭 ${escapeHtml(l.role || '-')}</td>
                    <td>✅ ${escapeHtml(l.status || '-')}</td>
                    <td>🕒 ${escapeHtml((l.loggedAt || '').slice(0, 16))}</td>
                </tr>
            `).join('') : `<tr><td colspan="5">No login logs found.</td></tr>`;
        }

        const fbBody = document.getElementById('doc-feedbacks-tbody');
        if (fbBody) {
            const fbs = data.feedbacks || [];
            fbBody.innerHTML = fbs.length ? fbs.map((f) => `
                <tr>
                    <td>👤 ${escapeHtml(f.userName || '-')}</td>
                    <td>📧 ${escapeHtml(f.userEmail || '-')}</td>
                    <td>💬 ${escapeHtml(f.message || '-')}</td>
                    <td>🕒 ${escapeHtml((f.createdAt || '').slice(0, 16))}</td>
                </tr>
            `).join('') : `<tr><td colspan="4">No feedback submitted yet.</td></tr>`;
        }

        const apBody = document.getElementById('doc-appointments-tbody');
        if (apBody) {
            const aps = data.appointments || [];
            apBody.innerHTML = aps.length ? aps.map((a) => `
                <tr>
                    <td>👤 ${escapeHtml(a.patientName || '-')}</td>
                    <td>👨‍⚕️ ${escapeHtml(a.doctorName || '-')}</td>
                    <td>📍 ${escapeHtml(a.location || '-')} • 🕒 ${escapeHtml(a.timing || '')}</td>
                    <td>📅 ${escapeHtml(a.smsMessage || '-')}</td>
                    <td>🕒 ${escapeHtml((a.createdAt || '').slice(0, 16))}</td>
                </tr>
            `).join('') : `<tr><td colspan="5">No appointments booked yet.</td></tr>`;
        }
    } catch {
        const repBody = document.getElementById('doc-reports-tbody');
        if (repBody) repBody.innerHTML = `<tr><td colspan="6">⚠️ Failed to load records from server.</td></tr>`;
    }
}

function setupSignup() {
    const form = document.getElementById('signup-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim().toLowerCase();
        const password = document.getElementById('signup-password').value;
        const confirm = document.getElementById('signup-confirm').value;
        if (!name || !email || password.length < 3 || password !== confirm) return;
        const res = await fetchWithTimeout('/api/auth/signup', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
            body: JSON.stringify({ name, email, password })
        }, 12000);
        if (res.ok) window.location.href = 'dashboard.html';
    });
}

function setupLogin() {
    const form = document.getElementById('login-form');
    const forgotBtn = document.getElementById('forgot-password-btn');
    const resetBox = document.getElementById('reset-password-box');
    const confirmResetBtn = document.getElementById('confirm-reset-btn');
    const feedback = document.getElementById('auth-feedback');

    forgotBtn?.addEventListener('click', () => {
        if (resetBox) resetBox.style.display = resetBox.style.display === 'none' ? 'block' : 'none';
    });
    confirmResetBtn?.addEventListener('click', async () => {
        const email = (document.getElementById('reset-email')?.value || '').trim().toLowerCase();
        const newPassword = document.getElementById('reset-new-password')?.value || '';
        const res = await fetchWithTimeout('/api/auth/reset-password', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
            body: JSON.stringify({ email, newPassword })
        }, 10000);
        const data = await res.json();
        feedback.innerHTML = `<div class="alert ${res.ok ? 'alert-safe' : 'alert-warn'}">${escapeHtml(data.message || 'Updated')}</div>`;
    });
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim().toLowerCase();
        const password = document.getElementById('login-password').value;
        const res = await fetchWithTimeout('/api/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
            body: JSON.stringify({ email, password })
        }, 12000);
        const data = await res.json();
        if (!res.ok) {
            feedback.innerHTML = `<div class="alert alert-warn">❌ ${escapeHtml(data.message || 'Invalid credentials')}</div>`;
            return;
        }
        window.location.href = 'dashboard.html';
    });
}

async function loadAccountRecordsFromServer() {
    try {
        const res = await fetchWithTimeout('/api/records', { credentials: 'include' }, 8000);
        if (!res.ok) return { patients: [], reports: [], appointments: [] };
        const data = await res.json();
        serverPatients = Array.isArray(data.patients) ? data.patients : [];
        serverReports = Array.isArray(data.reports) ? data.reports : [];
        return { patients: serverPatients, reports: serverReports, appointments: data.appointments || [] };
    } catch { return { patients: [], reports: [], appointments: [] }; }
}

async function setupDashboard() {
    if (!currentUser) return;
    document.getElementById('dashboard-welcome').textContent = `👨‍⚕️ Welcome, ${currentUser.name}`;
    document.getElementById('dashboard-account-subtitle').textContent = `📧 ${currentUser.email}`;
    const { reports } = await loadAccountRecordsFromServer();
    document.getElementById('stat-checkups').textContent = String(reports.length);
    document.getElementById('stat-tests-done').textContent = String(reports.filter((r) => (r.suggestedTests || []).length).length);
    document.getElementById('stat-prescriptions').textContent = String(reports.length);
    const tbody = document.getElementById('dashboard-recent-tbody');
    tbody.innerHTML = reports.length ? reports.slice(0, 6).map((r, idx) => `
        <tr>
            <td><strong>👤 ${escapeHtml(r.patientName)}</strong></td>
            <td>🎂 ${escapeHtml(String(r.age))} yrs • ⚧ ${escapeHtml(r.gender)}</td>
            <td>🩺 ${escapeHtml((r.symptoms || []).join(', '))}</td>
            <td>💊 ${escapeHtml(r.disease?.medicineToTake || '-')}</td>
            <td>🧪 ${escapeHtml((r.suggestedTests || []).join(', ') || 'None')}</td>
            <td>⚠️ ${escapeHtml(r.allergies || 'None')}</td>
            <td><button type="button" class="btn btn-outline btn-sm" onclick="openReportByIndex(${idx})">📄 Open</button></td>
        </tr>
    `).join('') : `<tr><td colspan="7">🩺 No checkups recorded yet.</td></tr>`;
}

function suggestDoctorForCase(age, text, hasSevere, uncoveredCount) {
    const t = String(text || '').toLowerCase();
    if (Number(age) < 13) return DOCTOR_PANEL[1];
    if (t.includes('heart') || t.includes('chest') || t.includes('bp') || t.includes('palpitation')) return DOCTOR_PANEL[0];
    if (t.includes('cough') || t.includes('breath') || t.includes('lungs') || t.includes('respiratory')) return DOCTOR_PANEL[2];
    if (t.includes('surgery') || t.includes('laparoscopic') || t.includes('appendix') || t.includes('gallbladder')) return DOCTOR_PANEL[3];
    if (hasSevere || uncoveredCount >= 2) return DOCTOR_PANEL[0];
    return DOCTOR_PANEL[2];
}

function buildPersonalizedClinicalPlan() {
    const name = (document.getElementById('patient-name')?.value || '').trim();
    const age = parseInt(document.getElementById('patient-age')?.value || '25', 10);
    const gender = document.getElementById('patient-gender')?.value || 'Male';
    const pregnancyStatus = gender === 'Female' ? (document.getElementById('pregnancy-status')?.value || 'Not Pregnant') : 'Not Applicable';
    const medicalHistory = (document.getElementById('medical-history')?.value || '').trim();
    const allergies = (document.getElementById('patient-allergies')?.value || '').trim();
    const extraSym = (document.getElementById('extra-symptoms')?.value || '').trim();
    const extraParts = extraSym ? extraSym.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const allSymptoms = [...Array.from(activeSymptoms), ...extraParts];
    const allergyLower = allergies.toLowerCase();
    const isChild = !Number.isNaN(age) && age < 13;
    const isPregnant = gender === 'Female' && pregnancyStatus !== 'Not Pregnant';

    const medicineItems = [];
    const uncoveredSymptoms = [];
    const testsSet = new Set();
    const durationsSet = new Set();
    let hasSevere = false;

    allSymptoms.forEach((sym) => {
        const rule = MEDICINE_FREQUENCY_RULES[sym];
        if (!rule) { uncoveredSymptoms.push(sym); return; }
        (rule.tests || []).forEach((t) => testsSet.add(t));
        if (rule.severe) { hasSevere = true; uncoveredSymptoms.push(sym); durationsSet.add(rule.duration); return; }
        const base = isChild ? rule.child : rule.adult;
        let medName = base.name;
        let freq = base.freq;
        if (allergyLower.includes('paracetamol') && medName.toLowerCase().includes('paracetamol')) { medName = 'Physician Alternative (Paracetamol Allergy)'; freq = '1 time daily (confirm with physician)'; }
        if (allergyLower.includes('loratadine') && medName.toLowerCase().includes('loratadine')) { medName = 'Cetirizine 10mg (Allergy Alternative)'; freq = '1 time daily (evening)'; }
        if (isPregnant) freq = `${freq} (Pregnancy verification required)`;
        if (!medicineItems.some((m) => m.name.toLowerCase() === medName.toLowerCase())) {
            medicineItems.push({ name: medName, frequency: freq, duration: rule.duration || '3 Days' });
        }
        durationsSet.add(rule.duration);
    });

    const durationText = medicineItems.length
        ? medicineItems.map((m, i) => `${i + 1}. ${m.name} — ${m.duration || '3 Days'}`).join(' | ')
        : 'Physician consultation required';
    const medicineToTake = medicineItems.length ? medicineItems.map((m, i) => `${i + 1}. ${m.name} (${m.frequency})`).join(' | ') : 'Physician consultation required';
    const suggestedDoctor = suggestDoctorForCase(age, `${allSymptoms.join(' ')} ${medicalHistory}`, hasSevere, uncoveredSymptoms.length);
    const assignedSlot = generateDoctorSlot(suggestedDoctor, `${name}|${allSymptoms.join(',')}`);

    return {
        patientName: name, age, gender, pregnancyStatus, medicalHistory, allergies, symptoms: allSymptoms,
        medicineItems, durationText, uncoveredSymptoms, suggestedTests: Array.from(testsSet),
        needsDoctorPanel: uncoveredSymptoms.length > 0 || hasSevere || allSymptoms.length >= 5,
        suggestedDoctor, assignedSlot,
        assessment: { title: medicineItems.length ? '💊 Symptom-Matched Medication Plan' : '🚨 Doctor Referral Required', medicineToTake, medicineItems, duration: durationText }
    };
}

function buildThreeSegmentsHtml(rec) {
    const d = rec.disease || {};
    const meds = Array.isArray(d.medicineItems) && d.medicineItems.length
        ? d.medicineItems
        : [{ name: d.medicineToTake || 'Physician Review Required', frequency: 'As directed by physician', duration: d.duration || '3 Days' }];

    return `
        <div class="slip-segments">
            <div class="slip-segment-box">
                <h3>1. 🩺 Symptoms</h3>
                <p>${escapeHtml((rec.symptoms || []).join(', ') || 'None')}</p>
            </div>
            <div class="slip-segment-box">
                <h3>2. 💊 Medicine</h3>
                <ol class="slip-med-list">
                    ${meds.map((m) => `
                        <li class="slip-med-item">
                            <div class="slip-med-name">💊 ${escapeHtml(m.name)}</div>
                            <div class="slip-med-freq">🕒 ${escapeHtml(m.frequency || 'As directed by physician')}</div>
                        </li>
                    `).join('')}
                </ol>
            </div>
            <div class="slip-segment-box">
                <h3>3. ⏳ Duration</h3>
                <ol class="slip-med-list">
                    ${meds.map((m) => `
                        <li class="slip-med-item">
                            <div class="slip-med-name">💊 ${escapeHtml(m.name)}</div>
                            <div class="slip-med-freq">⏳ ${escapeHtml(m.duration || d.duration || '3 Days')}</div>
                        </li>
                    `).join('')}
                </ol>
            </div>
        </div>
    `;
}

function renderStep3MedicineCard() {
    const plan = buildPersonalizedClinicalPlan();
    lastComputedPlan = plan;
    document.getElementById('step3-disease-title').textContent = plan.assessment.title;
    document.getElementById('step3-disease-note').textContent = `👤 ${plan.patientName} • ${plan.age} yrs • ${plan.gender}`;
    const doctorHtml = plan.needsDoctorPanel ? `
        <div class="alert alert-warn" style="margin-top:1rem;">
            <strong>🚨 Suggested Doctor:</strong> ${escapeHtml(plan.suggestedDoctor.name)} — ${escapeHtml(plan.suggestedDoctor.specialty)} (${escapeHtml(plan.suggestedDoctor.location)}, Suggested Slot: <strong>${escapeHtml(plan.assignedSlot)}</strong>)
            <div style="margin-top:0.55rem;"><a href="doctor.html?panel=doctor" class="btn btn-primary btn-sm">👨‍⚕️ Open Doctor Panel &amp; Book</a></div>
        </div>
    ` : '';
    document.getElementById('step3-prescription-card').innerHTML = `
        <div class="prescription-slip">
            <div class="slip-header"><div><div class="slip-patient-title">👤 ${escapeHtml(plan.patientName)}</div><div class="slip-patient-meta">🎂 Age: ${escapeHtml(String(plan.age))} yrs | ⚧ Gender: ${escapeHtml(plan.gender)}</div></div></div>
            ${buildThreeSegmentsHtml({ symptoms: plan.symptoms, disease: plan.assessment, durationText: plan.durationText })}
            <p style="margin-top:0.9rem;"><strong>⚠️ Allergies:</strong> ${escapeHtml(plan.allergies || 'None')}</p>
            <p style="margin-top:0.35rem;"><strong>📋 Past History:</strong> ${escapeHtml(plan.medicalHistory || 'None')}</p>
            <p style="margin-top:0.35rem;"><strong>🧪 Suggested Tests:</strong> ${escapeHtml(plan.suggestedTests.join(', ') || 'None')}</p>
            ${doctorHtml}
        </div>
    `;
}

function setupDiagnosisFlow() {
    if (!currentUser) return;
    loadAccountRecordsFromServer();
    const panel1 = document.getElementById('step-panel-1');
    const panel2 = document.getElementById('step-panel-2');
    const panel3 = document.getElementById('step-panel-3');
    const ageInput = document.getElementById('patient-age');
    const genderSelect = document.getElementById('patient-gender');
    const pregnancyWrap = document.getElementById('pregnancy-field-wrap');
    const symptomChipsBox = document.getElementById('symptom-chips');

    function setStep(n) {
        panel1.style.display = n === 1 ? 'block' : 'none';
        panel2.style.display = n === 2 ? 'block' : 'none';
        panel3.style.display = n === 3 ? 'block' : 'none';
        if (n === 3) renderStep3MedicineCard();
    }
    ageInput.addEventListener('input', () => { document.getElementById('age-group-label').textContent = getAgeCategory(ageInput.value); });
    genderSelect.addEventListener('change', () => { pregnancyWrap.style.display = genderSelect.value === 'Female' ? 'block' : 'none'; });
    symptomChipsBox.innerHTML = SYMPTOM_OPTIONS.map((s) => `<button type="button" class="chip-btn" data-sym="${escapeHtml(s)}">🩺 ${escapeHtml(s)}</button>`).join('');
    symptomChipsBox.querySelectorAll('.chip-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const s = btn.getAttribute('data-sym');
            if (activeSymptoms.has(s)) { activeSymptoms.delete(s); btn.classList.remove('selected'); }
            else { activeSymptoms.add(s); btn.classList.add('selected'); }
        });
    });
    document.getElementById('to-step-2-btn').addEventListener('click', () => setStep(2));
    document.getElementById('back-to-step-1-btn').addEventListener('click', () => setStep(1));
    document.getElementById('to-step-3-btn').addEventListener('click', () => setStep(3));
    document.getElementById('back-to-step-2-btn').addEventListener('click', () => setStep(2));
    document.getElementById('save-and-open-slip-btn').addEventListener('click', async () => {
        const plan = lastComputedPlan || buildPersonalizedClinicalPlan();
        const payload = { patientName: plan.patientName, age: plan.age, gender: plan.gender, pregnancyStatus: plan.pregnancyStatus, medicalHistory: plan.medicalHistory, allergies: plan.allergies, suggestedTests: plan.suggestedTests, symptoms: plan.symptoms, assessment: plan.assessment };
        sessionStorage.setItem('medpulseLatestSlip', JSON.stringify({ ...payload, disease: payload.assessment, createdAt: new Date().toISOString() }));
        try {
            const res = await fetchWithTimeout('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) }, 12000);
            if (res.ok) { const data = await res.json(); if (data?.prediction) sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(data.prediction)); }
        } catch {}
        window.location.href = 'results.html';
    });
}

function sanitizePdfAscii(str) {
    return String(str || '').replace(/[^\x20-\x7E]/g, '-').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function downloadReportPdf(rec) {
    const d = rec.disease || {};
    const meds = Array.isArray(d.medicineItems) ? d.medicineItems : [];
    const medLines = meds.length
        ? meds.map((m, i) => `${i + 1}. ${m.name} - ${m.frequency} (Duration: ${m.duration || '3 Days'})`)
        : [d.medicineToTake || 'Physician Review Required'];
    const lines = [
        `Patient: ${rec.patientName || 'Patient'}`,
        `Age: ${rec.age || ''} | Gender: ${rec.gender || ''}`,
        `1. Symptoms: ${(rec.symptoms || []).join(', ')}`,
        `2. Medicine: ${medLines.join(' | ')}`,
        `3. Duration: ${meds.length ? meds.map((m, i) => `${i + 1}. ${m.name}: ${m.duration || '3 Days'}`).join(' | ') : (d.duration || '3 Days')}`,
        `Allergies: ${rec.allergies || 'None'}`,
        `Tests: ${(rec.suggestedTests || []).join(', ') || 'None'}`
    ];
    let y = 700;
    const ops = ['0.06 0.14 0.24 rg', '36 720 540 52 re f', 'BT', '/F2 18 Tf', '0.20 0.90 0.82 rg', '50 740 Td', '(MEDPULSE AI - PRESCRIPTION SLIP) Tj', 'ET'];
    lines.forEach((ln) => { ops.push('BT', '/F1 11 Tf', '0.07 0.11 0.18 rg', `46 ${y} Td`, `(${sanitizePdfAscii(ln)}) Tj`, 'ET'); y -= 24; });
    const stream = ops.join('\n');
    const objs = ['1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj', '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj', '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj', '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj', '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj', `6 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`];
    let pdf = '%PDF-1.4\n'; const offsets = [0];
    objs.forEach((o) => { offsets.push(pdf.length); pdf += `${o}\n`; });
    const xref = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objs.length; i++) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `${(rec.patientName || 'patient').replace(/\s+/g, '_')}_Slip.pdf`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

async function setupPrescriptionPage() {
    if (!currentUser) return;
    const out = document.getElementById('prescription-output');
    let rec = null;
    try { rec = JSON.parse(sessionStorage.getItem('medpulseLatestSlip') || 'null'); } catch {}
    if (!rec) { const { reports } = await loadAccountRecordsFromServer(); rec = reports[0] || null; }
    if (!rec) { out.innerHTML = `<div class="card"><h3>💊 No Slip Available</h3></div>`; return; }

    out.innerHTML = `
        <div class="prescription-slip">
            <div class="slip-header"><div><h2>🏥 MEDPULSE AI</h2><div class="slip-patient-title">👤 ${escapeHtml(rec.patientName)}</div><div class="slip-patient-meta">🎂 Age: ${escapeHtml(String(rec.age))} yrs | ⚧ Gender: ${escapeHtml(rec.gender)}</div></div></div>
            ${buildThreeSegmentsHtml(rec)}
            <p style="margin-top:0.9rem;"><strong>⚠️ Allergies:</strong> ${escapeHtml(rec.allergies || 'None')}</p>
            <p style="margin-top:0.35rem;"><strong>📋 Past History:</strong> ${escapeHtml(rec.medicalHistory || 'None')}</p>
            <p style="margin-top:0.35rem;"><strong>🧪 Suggested Tests:</strong> ${escapeHtml((rec.suggestedTests || []).join(', ') || 'None')}</p>
        </div>
    `;

    document.getElementById('download-slip-pdf-btn')?.addEventListener('click', () => downloadReportPdf(rec));
    const toggleFb = document.getElementById('toggle-feedback-btn');
    const fbSection = document.getElementById('feedback-box-section');
    const submitFb = document.getElementById('submit-user-feedback-btn');
    toggleFb?.addEventListener('click', () => { if (fbSection) fbSection.style.display = fbSection.style.display === 'none' ? 'block' : 'none'; });
    submitFb?.addEventListener('click', async () => {
        const msg = (document.getElementById('user-feedback-text')?.value || '').trim();
        const statusEl = document.getElementById('feedback-submit-status');
        if (!msg) { statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Please enter your feedback before submitting.</div>`; return; }
        submitFb.disabled = true; submitFb.textContent = '⏳ Sending...';
        try {
            const res = await fetchWithTimeout('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ message: msg, patientName: rec.patientName || currentUser.name }) }, 8000);
            if (res.ok) { statusEl.innerHTML = `<div class="alert alert-safe">✅ Thank you! Your feedback has been submitted.</div>`; document.getElementById('user-feedback-text').value = ''; }
            else { statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Unable to submit feedback.</div>`; }
        } catch { statusEl.innerHTML = `<div class="alert alert-warn">⚠️ Server connection failed.</div>`; }
        finally { submitFb.disabled = false; submitFb.textContent = '📤 Submit Feedback'; }
    });
}

async function setupReportsPage() {
    if (!currentUser) return;
    const tbody = document.getElementById('reports-tbody');
    const { reports } = await loadAccountRecordsFromServer();
    tbody.innerHTML = reports.length ? reports.map((r, idx) => `
        <tr>
            <td>🕒 ${escapeHtml((r.createdAt || '').slice(0, 16))}</td>
            <td>👤 ${escapeHtml(r.patientName)}</td>
            <td>🩺 ${escapeHtml((r.symptoms || []).join(', '))}</td>
            <td>💊 ${escapeHtml(r.disease?.medicineToTake || '-')}</td>
            <td>⏳ ${escapeHtml(r.disease?.duration || '3 Days')}</td>
            <td>🧪 ${escapeHtml((r.suggestedTests || []).join(', ') || 'None')}</td>
            <td><button type="button" class="btn btn-outline btn-sm" onclick="openReportByIndex(${idx})">👁️ View</button></td>
        </tr>
    `).join('') : `<tr><td colspan="7">📋 No saved reports yet.</td></tr>`;
}

window.openReportByIndex = function (idx) {
    if (serverReports[idx]) { sessionStorage.setItem('medpulseLatestSlip', JSON.stringify(serverReports[idx])); window.location.href = 'results.html'; }
};

async function setupPatientsPage() {
    if (!currentUser) return;
    const grid = document.getElementById('patients-grid');
    const { patients } = await loadAccountRecordsFromServer();
    grid.innerHTML = patients.length ? patients.map((p) => `
        <div class="card"><h3>👤 ${escapeHtml(p.name)}</h3><p>💊 ${escapeHtml(p.lastMedicineDraft || 'None')}</p><p>⚠️ Allergies: ${escapeHtml(p.allergies || 'None')}</p></div>
    `).join('') : `<div class="card"><h3>👤 No Patient Records</h3></div>`;
}
