const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const twilio = require('twilio');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

class MFAService {


  constructor() {
    this.demoMode = process.env.FREE_DEMO === 'true';
    this.initializeServices();
  }

  initializeServices() {
    console.log('🔧 Initializing MFA services...');
    console.log('📧 Email User:', process.env.EMAIL_USER ? 'Set' : 'Not set');
    console.log('📧 Email Pass:', process.env.EMAIL_PASS ? 'Set' : 'Not set');
    
    // Initialize Twilio client if credentials are provided
    this.twilioClient = null;
    if (process.env.TWILIO_SID && process.env.TWILIO_TOKEN) {
      try {
        this.twilioClient = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
        console.log('✅ Twilio SMS service initialized');
      } catch (error) {
        console.warn('⚠️ Twilio initialization failed:', error.message);
      }
    } else {
      console.warn('⚠️ Twilio credentials not provided - SMS will fail');
    }

    // Initialize email transporter if credentials are provided
    this.emailTransporter = null;
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        this.emailTransporter = nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });
        console.log('✅ Email service initialized with:', process.env.EMAIL_USER);
      } catch (error) {
        console.warn('⚠️ Email initialization failed:', error.message);
      }
    } else {
      console.warn('⚠️ Email credentials not provided - Email will fail');
    }
  }

  // Generate TOTP secret and QR code
  async generateTOTP(user) {
    const secret = speakeasy.generateSecret({
      name: user.username,
      issuer: 'MFA System',
      length: 20
    });

    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
    
    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      manualEntryKey: secret.base32,
      otpauthUrl: secret.otpauth_url
    };
  }

  // Verify TOTP token
  verifyTOTP(token, secret) {
    return speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: parseInt(process.env.TOTP_WINDOW) || 2
    });
  }

  // Generate and send SMS OTP
  async sendSMSOTP(phoneNumber, userName) {
    const otp = crypto.randomInt(100000, 999999).toString();
    
    if (this.twilioClient && process.env.TWILIO_PHONE) {
      try {
        await this.twilioClient.messages.create({
          body: `Your Enterprise MFA code is: ${otp}. Valid for 5 minutes. Do not share this code.`,
          from: process.env.TWILIO_PHONE,
          to: phoneNumber
        });
        console.log(`📱 SMS sent to ${phoneNumber} for ${userName}`);
      } catch (error) {
        console.error('SMS sending failed:', error.message);
        throw new Error('Failed to send SMS');
      }
    } else if (process.env.USE_TEXTBELT === 'true') {
      // Free TextBelt SMS (1 per day per IP)
      try {
        const response = await fetch('https://textbelt.com/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone: phoneNumber,
            message: `Your Enterprise MFA code is: ${otp}. Valid for 5 minutes.`,
            key: 'textbelt'
          })
        });
        const result = await response.json();
        if (result.success) {
          console.log(`📱 TextBelt SMS sent to ${phoneNumber} for ${userName}`);
        } else {
          throw new Error(result.error || 'TextBelt failed');
        }
      } catch (error) {
        console.error('TextBelt SMS failed:', error.message);
        throw new Error('Failed to send SMS via TextBelt');
      }
    } else if (this.demoMode) {
      console.log(`📱 [FREE DEMO] SMS OTP for ${userName} (${phoneNumber}): ${otp}`);
      console.log(`📱 [FREE DEMO] Check console for OTP code`);
    } else {
      console.error('❌ SMS service not configured');
      throw new Error('SMS service not available');
    }

    return otp;
  }

  // Generate and send Email OTP
  async sendEmailOTP(email, userName, fullName) {
    const otp = crypto.randomInt(100000, 999999).toString();
    
    if (this.emailTransporter) {
      try {
        await this.emailTransporter.sendMail({
          from: `"Enterprise MFA System" <${process.env.EMAIL_USER}>`,
          to: email,
          subject: 'Your Multi-Factor Authentication Code',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center;">
                <h1 style="color: white; margin: 0;">Enterprise MFA System</h1>
              </div>
              <div style="padding: 30px; background: #f8f9fa;">
                <h2 style="color: #333;">Hello ${fullName},</h2>
                <p style="color: #666; font-size: 16px;">
                  You are attempting to sign in to your enterprise account. Please use the verification code below:
                </p>
                <div style="background: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
                  <h1 style="color: #667eea; font-size: 32px; letter-spacing: 8px; margin: 0;">${otp}</h1>
                </div>
                <p style="color: #666; font-size: 14px;">
                  This code will expire in 5 minutes. If you didn't request this code, please contact IT security immediately.
                </p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #999; font-size: 12px;">
                  Enterprise MFA System - Secure Authentication<br>
                  This is an automated message, please do not reply.
                </p>
              </div>
            </div>
          `
        });
        console.log(`📧 Email sent to ${email} for ${userName}`);
      } catch (error) {
        console.error('Email sending failed:', error.message);
        throw new Error('Failed to send email');
      }
    } else if (this.demoMode) {
      console.log(`📧 [FREE DEMO] Email OTP for ${userName} (${email}): ${otp}`);
      console.log(`📧 [FREE DEMO] Check console for OTP code`);
    } else {
      console.error('❌ Email service not configured');
      throw new Error('Email service not available');
    }

    return otp;
  }

  // Generate backup codes
  generateBackupCodes(count = 10) {
    const codes = [];
    for (let i = 0; i < count; i++) {
      codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // Adaptive MFA selection based on risk
  selectMFAMethod(user, riskFactors) {
    const { role, securityLevel } = user;
    
    switch (securityLevel) {
      case 'critical':
        return ['totp', 'hardware']; // Multi-method for critical users
      case 'high':
        return ['totp']; // TOTP required, others optional
      case 'standard':
      default:
        return ['totp']; // TOTP required, others optional
    }
  }

  // Get available additional options based on security level
  getAdditionalOptions(securityLevel) {
    switch (securityLevel) {
      case 'critical':
        return []; // Only TOTP + Hardware for critical
      case 'high':
      case 'standard':
      default:
        return ['sms', 'email', 'biometric'];
    }
  }

  // Risk assessment
  calculateRiskScore(loginData) {
    let score = 0;
    
    // New device
    if (loginData.isNewDevice) score += 3;
    
    // Unusual location (would need geolocation service)
    if (loginData.isUnusualLocation) score += 2;
    
    // Off-hours login
    const hour = new Date().getHours();
    if (hour < 6 || hour > 22) score += 1;
    
    // Failed attempts
    score += loginData.recentFailedAttempts || 0;
    
    // Weekend login
    const day = new Date().getDay();
    if (day === 0 || day === 6) score += 1;
    
    return Math.min(score, 10);
  }

  // Validate phone number format
  validatePhoneNumber(phone) {
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
  }

  // Validate email format
  validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

module.exports = new MFAService();