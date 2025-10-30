# 🚀 Production Setup Guide - Dynamic Enterprise MFA System

## 📋 Overview
This is now a fully dynamic system where employees can be added through the admin panel without backend code changes.

## 🔧 Required Configurations

### 1. Environment Variables (.env)
```bash
# Database (Required)
MONGODB_URI=mongodb://localhost:27017/mfa_system

# JWT Secret (Required)
JWT_SECRET=your-super-secure-jwt-secret-key-here

# Twilio SMS Configuration (Required for SMS OTP)
TWILIO_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TOKEN=your_twilio_auth_token_here
TWILIO_PHONE=+1234567890

# Gmail Configuration (Required for Email OTP)
EMAIL_USER=your-company-email@gmail.com
EMAIL_PASS=your-gmail-app-password

# Server Configuration
PORT=3000
NODE_ENV=production

# Security Configuration
TOTP_ISSUER=Your Company MFA System
TOTP_WINDOW=2
```

### 2. Twilio SMS Setup
1. **Sign up at https://www.twilio.com/**
2. **Get credentials:**
   - Account SID (starts with AC...)
   - Auth Token
   - Buy a phone number for sending SMS
3. **Add to .env:**
   ```bash
   TWILIO_SID=<your-twilio-account-sid>
   TWILIO_TOKEN=your_auth_token_here
   TWILIO_PHONE=+15551234567
   ```

### 3. Gmail Email Setup
1. **Enable 2FA on Gmail account**
2. **Generate App Password:**
   - Go to Google Account Settings
   - Security → App passwords
   - Generate password for "Mail"
3. **Add to .env:**
   ```bash
   EMAIL_USER=company-mfa@gmail.com
   EMAIL_PASS=abcd efgh ijkl mnop
   ```

### 4. MongoDB Setup
```bash
# Install MongoDB
# Windows: Download from https://www.mongodb.com/try/download/community
# Mac: brew install mongodb-community
# Linux: sudo apt install mongodb

# Start MongoDB service
mongod --dbpath /path/to/data/directory
```

## 🚀 Installation & Startup

```bash
# 1. Install dependencies
npm install
cd client && npm install && cd ..

# 2. Create logs directory
mkdir logs

# 3. Start MongoDB (if not running as service)
mongod

# 4. Start backend server
npm run dev

# 5. Start frontend (new terminal)
cd client && npm start
```

## 👤 Default Admin Account
- **Username:** `admin`
- **Password:** `admin123`
- **Role:** Admin
- **Access:** Full system administration

## 🏢 Dynamic Employee Management

### Adding New Employees (Admin Panel):
1. **Login as admin** (`admin` / `admin123`)
2. **Go to Admin Panel** (button in dashboard)
3. **Click "Add New Employee"**
4. **Fill in details:**
   - Username (unique)
   - Full Name
   - Email (real email for OTP)
   - Phone (real phone for SMS, format: +1234567890)
   - Password
   - Department
   - Role (employee/admin/privileged)
   - Security Level (standard/high/critical)

### Employee Information Flow:
- **SMS OTP** → Sent to individual employee's phone number
- **Email OTP** → Sent to individual employee's email address
- **TOTP** → Each employee gets unique QR code for their authenticator app

## 🔐 Security Levels & MFA Requirements

| Security Level | Required Methods | Optional Methods |
|----------------|------------------|------------------|
| **Standard** | TOTP | SMS, Email, Biometric |
| **High** | TOTP | SMS, Email, Biometric |
| **Critical** | TOTP + Hardware Token | None |

## 📱 Real TOTP Setup Process

### For Each Employee:
1. **First Login** → Automatic TOTP setup required
2. **Scan QR Code** with authenticator app:
   - Google Authenticator
   - Microsoft Authenticator
   - Authy
3. **Manual Entry** (if QR fails):
   - Account: Employee's Full Name
   - Issuer: Your Company MFA System
   - Secret Key: Provided on screen
4. **Enter 6-digit code** from app to verify
5. **Save backup codes** (10 single-use codes)

## 📧 Real SMS/Email Delivery

### SMS Delivery:
- Each employee receives SMS on their **individual phone number**
- Real SMS sent via Twilio to the phone number in their profile
- Format: "Your Enterprise MFA code is: 123456. Valid for 5 minutes."

### Email Delivery:
- Each employee receives email at their **individual email address**
- Professional HTML email template with company branding
- Includes security warnings and expiration time

## 🛡️ Production Security Features

### Rate Limiting:
- **Login:** 5 attempts per 15 minutes
- **MFA:** 10 attempts per 5 minutes
- **Account Lockout:** 30 minutes after 5 failed login attempts

### Audit Logging:
- All authentication events logged with timestamps
- Failed attempts tracked per user
- MFA setup and verification events
- Admin actions logged

### Data Protection:
- Passwords hashed with bcrypt (12 rounds)
- TOTP secrets encrypted in database
- JWT tokens with 8-hour expiration
- Sensitive data excluded from API responses

## 📊 Admin Features

### User Management:
- View all employees with statistics
- Add new employees dynamically
- Reset MFA for any user
- View MFA status and security levels
- Track login attempts and last login

### System Statistics:
- Total users count
- MFA enabled/disabled counts
- Users by role and security level
- Real-time dashboard updates

## 🔄 Employee Lifecycle

### New Employee Process:
1. **Admin adds employee** through admin panel
2. **Employee receives login credentials**
3. **First login** triggers TOTP setup
4. **Employee scans QR code** with authenticator app
5. **MFA verification** required for all future logins
6. **Individual SMS/Email** sent to their personal contact info

### Existing Employee:
1. **Login** with username/password
2. **Choose MFA method** based on security level
3. **Receive OTP** on personal phone/email
4. **Enter code** from authenticator app or received OTP
5. **Access dashboard** with role-based features

## 🚨 Troubleshooting

### SMS Issues:
- Verify Twilio credentials and account balance
- Check phone number format (+1234567890)
- Ensure Twilio phone number is verified

### Email Issues:
- Use Gmail App Password, not regular password
- Check spam/junk folders
- Verify 2FA is enabled on Gmail account

### TOTP Issues:
- Ensure device time is synchronized
- Try manual entry if QR code fails
- Check authenticator app supports TOTP

### Database Issues:
- Ensure MongoDB is running
- Check connection string in .env
- Verify database permissions

## 📞 Support & Monitoring

### Logs Location:
- **Error logs:** `logs/error.log`
- **Combined logs:** `logs/combined.log`
- **Console output:** Real-time with emojis

### Key Metrics to Monitor:
- Failed login attempts per user
- MFA setup completion rates
- SMS/Email delivery success rates
- System response times
- Database connection health

## 🔒 Production Checklist

- [ ] Configure real Twilio credentials
- [ ] Configure real Gmail credentials
- [ ] Set strong JWT_SECRET (32+ characters)
- [ ] Setup MongoDB with authentication
- [ ] Enable HTTPS/TLS certificates
- [ ] Configure firewall rules
- [ ] Setup automated backups
- [ ] Configure monitoring alerts
- [ ] Test SMS/Email delivery
- [ ] Verify TOTP with real authenticator apps
- [ ] Setup log rotation
- [ ] Configure reverse proxy (nginx)
- [ ] Setup process manager (PM2)

## 🎯 System Benefits

✅ **Fully Dynamic** - Add employees without code changes  
✅ **Individual Delivery** - SMS/Email to personal contact info  
✅ **Real TOTP** - Works with all major authenticator apps  
✅ **Role-based Security** - Different MFA requirements by role  
✅ **Enterprise Ready** - Audit logs, compliance, monitoring  
✅ **Scalable** - MongoDB handles thousands of employees  
✅ **Admin Friendly** - Web-based employee management  

**The system is now production-ready for dynamic enterprise deployment!** 🚀