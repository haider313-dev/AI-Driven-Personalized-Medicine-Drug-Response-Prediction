const crypto = require('crypto');

const SECRET = process.env.JWT_SECRET || 'medpulse_session_secret_key_2026';
const COOKIE_NAME = 'medpulse_auth';

function toBase64Url(input) {
    return Buffer.from(input)
        .toString('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
}

function fromBase64Url(input) {
    let str = input.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return Buffer.from(str, 'base64').toString('utf8');
}

function createSessionToken(payload) {
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const now = Math.floor(Date.now() / 1000);
    const body = toBase64Url(
        JSON.stringify({
            ...payload,
            iat: now,
            exp: now + 60 * 60 * 24 // 24 hours session expiration
        })
    );
    const sig = crypto
        .createHmac('sha256', SECRET)
        .update(`${header}.${body}`)
        .digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');

    return `${header}.${body}.${sig}`;
}

function verifySessionToken(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, sig] = parts;
    const expected = crypto
        .createHmac('sha256', SECRET)
        .update(`${header}.${body}`)
        .digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
    }

    try {
        const decoded = JSON.parse(fromBase64Url(body));
        if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
        return decoded;
    } catch {
        return null;
    }
}

function parseCookies(cookieHeader = '') {
    const out = {};
    cookieHeader.split(';').forEach((part) => {
        const idx = part.indexOf('=');
        if (idx > -1) {
            const k = part.slice(0, idx).trim();
            const v = part.slice(idx + 1).trim();
            if (k) out[k] = decodeURIComponent(v);
        }
    });
    return out;
}

function attachSession(req, res, next) {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[COOKIE_NAME];
    if (token) {
        const verified = verifySessionToken(token);
        if (verified) {
            req.sessionUser = verified;
        }
    }
    next();
}

function requireSession(req, res, next) {
    if (!req.sessionUser || !req.sessionUser.id) {
        return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }
    next();
}

function isHttpsRequest(req) {
    if (!req) return false;
    const proto = String(req.headers?.['x-forwarded-proto'] || '').toLowerCase();
    return Boolean(req.secure || proto === 'https');
}

function setSessionCookie(res, token, req = null) {
    const parts = [
        `${COOKIE_NAME}=${encodeURIComponent(token)}`,
        'HttpOnly',
        'Path=/',
        'SameSite=Lax',
        `Max-Age=${60 * 60 * 24}`
    ];
    if (isHttpsRequest(req)) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res, req = null) {
    const parts = [
        `${COOKIE_NAME}=`,
        'HttpOnly',
        'Path=/',
        'SameSite=Lax',
        'Max-Age=0'
    ];
    if (isHttpsRequest(req)) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
}

module.exports = {
    COOKIE_NAME,
    createSessionToken,
    verifySessionToken,
    attachSession,
    requireSession,
    setSessionCookie,
    clearSessionCookie
};
