const crypto = require('crypto');
const jwt = require('jsonwebtoken');

class TokenUtils {
  // Generate random token for email verification
  static generateVerificationToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // Generate random token for password reset
  static generateResetToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // Generate 6-digit 2FA code
  static generate2FACode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Generate backup codes for 2FA
  static generateBackupCodes(count = 8) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // Generate JWT token with custom payload
  static generateJWT(payload, expiresIn = '7d') {
    return jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key', { expiresIn });
  }

  // Verify JWT token
  static verifyJWT(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch (error) {
      return null;
    }
  }

  // Check if token is expired
  static isTokenExpired(expiresAt) {
    return new Date() > new Date(expiresAt);
  }

  // Generate secure random string
  static generateSecureString(length = 32) {
    return crypto.randomBytes(length).toString('hex');
  }

  // Hash token for storage (if needed)
  static hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}

module.exports = TokenUtils; 