const crypto = require('crypto');

function hashPassword(plain, salt = crypto.randomBytes(16).toString('hex')) {
    const key = crypto.scryptSync(String(plain), salt, 64).toString('hex');
    return `${salt}:${key}`;
}

function verifyPassword(plain, stored) {
    if (!stored || !stored.includes(':')) return false;
    const [salt, originalHex] = stored.split(':');
    const derivedBuf = crypto.scryptSync(String(plain), salt, 64);
    const originalBuf = Buffer.from(originalHex, 'hex');
    if (derivedBuf.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

class User {
    constructor({ id = null, name, email, passwordHash = null, createdAt = new Date().toISOString() }) {
        this.id = id || `USR-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        this.name = String(name || '').trim();
        this.email = String(email || '').trim().toLowerCase();
        this.passwordHash = passwordHash;
        this.createdAt = createdAt;
    }

    setPassword(plain) {
        this.passwordHash = hashPassword(plain);
        return this.passwordHash;
    }

    checkPassword(plain) {
        return verifyPassword(plain, this.passwordHash);
    }

    toPublicJSON() {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
            createdAt: this.createdAt
        };
    }
}

module.exports = { User, hashPassword, verifyPassword };