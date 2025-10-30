# Enterprise MFA System - Setup Guide

## 🔧 Configuration Required

### 1. Update User Database
Edit `config/users.js` to add real user information:

```javascript
// Replace with real phone numbers and emails
phone: '+1234567890', // Your real phone number
email: 'john.doe@company.com', // Your real email
```

### 2. Configure Environment Variables
Edit `.env` file with your credentials:

#### Twilio SMS Configuration
```bash
TWILIO_SID=your_twilio_account_sid_here
TWILIO_TOKEN=your_twilio_auth_token_here
TWILIO_PHONE=+1234567890  # Your Twilio phone number
```

**Get Twilio Credentials:**
1. Sign up at https://www.twilio.com/
2. Get Account SID and Auth Token from Console
3. Buy a phone number for sending SMS

#### Gmail Email Configuration
```bash
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password_here
```

**Setup Gmail App Password:**
1. Enable 2FA on your Gmail account
2. Go to Google Account Settings > Security > App passwords
3. Generate app password for "Mail"
4. Use the generated password (not your Gmail password)

### 3. Test Users (Password: password123)

| Username | Name | Role | Security Level | Features |
|----------|------|------|----------------|----------|
| john.doe | John Doe | Employee | Standard | TOTP + SMS/Email/Bio |
| sarah.wilson | Sarah Wilson | Admin | High | TOTP + SMS/Email/Bio |
| mike.chen | Mike Chen | Privileged | Critical | TOTP + Hardware Token |

## 🚀 Installation & Startup

```bash
# Install dependencies
npm install
cd client && npm install && cd ..

# Start backend
npm run dev

# Start frontend (new terminal)
cd client && npm start
```

## 📱 TOTP Setup Instructions

### For Real TOTP Testing:

1. **Install Authenticator App:**
   - Google Authenticator (iOS/Android)
   - Microsoft Authenticator (iOS/Android)
   - Authy (iOS/Android/Desktop)

2. **Setup Process:**
   - Login with any test user
   - Scan the QR code with your authenticator app
   - Enter the 6-digit code from the app
   - Save the backup codes shown

3. **Manual Entry (if QR doesn't work):**
   - Choose "Enter setup key manually" in your app
   - Use the manual entry key shown
   - Account name: User's full name
   - Issuer: Enterprise MFA System

## 📧 SMS/Email Testing

### SMS Testing:
- Configure Twilio credentials in `.env`
- Update user phone numbers in `config/users.js`
- Real SMS will be sent to the phone numbers

### Email Testing:
- Configure Gmail credentials in `.env`
- Update user emails in `config/users.js`
- Real emails will be sent to the email addresses

## 🔑 Hardware Token (YubiKey) Testing

For Critical security users (mike.chen):
- **Real YubiKey:** Insert and touch the key
- **Demo Mode:** Enter any text with 32+ characters using only: cbdefghijklnrtuv

Example demo tokens:
- `cccccccccccccccccccccccccccccccccccccccc`
- `vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv`

## 🔍 Monitoring & Logs

The system provides comprehensive logging:
- All authentication attempts
- MFA setup and verification
- Failed attempts and account lockouts
- Risk score calculations

Check the console output for detailed logs with emojis:
- ✅ Success events
- ❌ Failed events  
- 🔧 Setup events
- 🔐 Security events
- 📱 SMS events
- 📧 Email events

## 🛡️ Security Features

- **Rate Limiting:** 5 login attempts per 15 minutes
- **Account Lockout:** 30 minutes after 5 failed attempts
- **Token Expiration:** MFA tokens expire in 10 minutes
- **Risk Assessment:** Dynamic risk scoring
- **Audit Logging:** All events logged with timestamps
- **Backup Codes:** 10 single-use backup codes per user

## 🔄 Admin Features

Admins can:
- View all users: `GET /api/auth/users`
- Reset user MFA: `POST /api/mfa/reset/:username`
- Access user management dashboard

## 📋 Production Checklist

- [ ] Configure real Twilio credentials
- [ ] Configure real Gmail credentials  
- [ ] Update user database with real information
- [ ] Set strong JWT_SECRET
- [ ] Enable HTTPS/TLS
- [ ] Setup MongoDB for persistent storage
- [ ] Configure Redis for session storage
- [ ] Setup monitoring (ELK stack)
- [ ] Configure backup procedures
- [ ] Setup incident response procedures

## 🆘 Troubleshooting

### TOTP Issues:
- Ensure phone time is synchronized
- Check manual entry key if QR fails
- Verify authenticator app supports TOTP

### SMS Issues:
- Verify Twilio credentials
- Check phone number format (+1234567890)
- Ensure Twilio account has sufficient balance

### Email Issues:
- Verify Gmail app password (not regular password)
- Check spam/junk folder
- Ensure 2FA is enabled on Gmail account

## 📞 Support

For issues or questions:
- Check console logs for detailed error messages
- Verify all credentials are correctly configured
- Ensure all dependencies are installed
- Test with demo mode first before real credentials