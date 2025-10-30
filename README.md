# Enterprise Multi-Factor Authentication (MFA) System

A robust, enterprise-grade MFA system implementing adaptive authentication with multiple verification methods.

## Features

### 🔐 Authentication Methods
- **TOTP (Time-based OTP)**: Google Authenticator, Microsoft Authenticator
- **SMS OTP**: Twilio integration with fallback support
- **Email OTP**: SMTP-based verification
- **Hardware Tokens**: YubiKey support (FIDO2/U2F)
- **Biometrics**: Platform-native integration
- **Backup Codes**: Emergency access codes

### 🛡️ Security Features
- **Adaptive Authentication**: Risk-based MFA selection
- **Rate Limiting**: Brute force protection
- **Account Lockout**: Automatic security measures
- **Session Management**: Secure JWT tokens
- **Audit Logging**: Comprehensive security logs
- **Device Tracking**: Trusted device management

### 🏢 Enterprise Integration
- **SSO Compatibility**: SAML/OAuth integration ready
- **Active Directory**: LDAP integration support
- **VPN Integration**: Remote access security
- **Role-based Access**: Granular permissions
- **Compliance**: GDPR, HIPAA ready

## Quick Start

### Prerequisites
- Node.js 16+
- MongoDB 4.4+
- Redis (optional, for session storage)

### Installation

1. **Clone and setup backend:**
```bash
cd project_1
npm install
cp .env.example .env
# Edit .env with your configuration
```

2. **Setup client:**
```bash
cd client
npm install
```

3. **Start services:**
```bash
# Backend
npm run dev

# Client (new terminal)
cd client
npm start
```

## Architecture

### Backend Stack
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT with bcrypt
- **MFA**: Speakeasy (TOTP), Twilio (SMS), Nodemailer (Email)
- **Security**: Helmet, CORS, Rate limiting

### Frontend Stack
- **Framework**: React 18
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Icons**: Heroicons
- **HTTP Client**: Axios

### Security Implementation

#### 1. Primary Authentication
```javascript
// Password verification with bcrypt
const isValid = await user.comparePassword(password);

// Account lockout after failed attempts
if (user.loginAttempts >= 5) {
  user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 min
}
```

#### 2. Risk Assessment
```javascript
const riskScore = calculateRiskScore({
  isNewDevice: !user.trustedDevices.includes(deviceId),
  isUnusualLocation: checkGeolocation(ip),
  isOffHours: isOutsideBusinessHours(),
  recentFailedAttempts: user.loginAttempts
});
```

#### 3. Adaptive MFA Selection
```javascript
// High-risk users require multiple factors
if (riskScore > 7 || user.role === 'privileged') {
  return ['totp', 'hardware'];
}
// Standard users get single factor
return ['totp'];
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Primary authentication
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - User profile

### MFA Management
- `POST /api/mfa/setup/totp` - Setup TOTP
- `POST /api/mfa/verify/totp` - Verify TOTP setup
- `POST /api/mfa/send/sms` - Send SMS OTP
- `POST /api/mfa/send/email` - Send Email OTP
- `POST /api/mfa/verify` - Verify MFA challenge
- `GET /api/mfa/status` - Get MFA status

## Configuration

### Environment Variables
```bash
# Database
MONGODB_URI=mongodb://localhost:27017/mfa_system

# Security
JWT_SECRET=your-secret-key

# Twilio (SMS)
TWILIO_SID=your-sid
TWILIO_TOKEN=your-token
TWILIO_PHONE=your-phone

# Email
EMAIL_USER=your-email
EMAIL_PASS=your-password
```

## Deployment

### Production Checklist
- [ ] Set strong JWT_SECRET
- [ ] Configure MongoDB with authentication
- [ ] Setup Redis for session storage
- [ ] Enable HTTPS/TLS
- [ ] Configure rate limiting
- [ ] Setup monitoring (ELK stack)
- [ ] Configure backup procedures
- [ ] Setup incident response

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## Monitoring & Compliance

### Logging
- Authentication attempts
- MFA challenges
- Failed verifications
- Account lockouts
- Risk score calculations

### Compliance Features
- GDPR data privacy controls
- HIPAA audit trails
- SOX compliance logging
- Data retention policies

## Testing

```bash
# Backend tests
npm test

# Frontend tests
cd client && npm test

# Integration tests
npm run test:integration
```

## Contributing

1. Fork the repository
2. Create feature branch
3. Implement with tests
4. Submit pull request

## License

MIT License - see LICENSE file for details.

## Support

For enterprise support and custom implementations, contact: support@company.com