const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address']
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    avatar: {
      type: String,
      default: ''
    },
    headline: {
      type: String,
      default: ''
    },
    targetRole: {
      type: String,
      default: ''
    },
    targetSalary: {
      type: Number,
      default: 0
    },
    themePreference: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light'
    },
    emailNotifications: {
      type: Boolean,
      default: true
    },
    jobPreferences: {
      preferredLocations: { type: [String], default: [] },
      minSalary: { type: Number, default: 0 },
      jobType: { type: String, enum: ['Full-Time', 'Internship', 'Contract'], default: 'Full-Time' },
      workMode: { type: String, enum: ['Remote', 'Hybrid', 'On-Site', 'Any'], default: 'Any' },
      experienceLevel: { type: String, enum: ['Fresher / Entry-Level', '1-3 Years', 'Mid-Senior'], default: 'Fresher / Entry-Level' }
    },
    aiPreferences: {
      auditStrictness: { type: String, enum: ['Lenient', 'Balanced', 'Strict ATS'], default: 'Strict ATS' },
      tailoredTone: { type: String, enum: ['Quantified Impact / Metrics-First', 'Technical Depth', 'Concise Fresher'], default: 'Quantified Impact / Metrics-First' },
      matchingWeight: { type: String, enum: ['Skills-First', 'Balanced', 'Experience-First'], default: 'Balanced' },
      mockCoachMode: { type: String, enum: ['Supportive Hints', 'Standard Rubric', 'Strict Bar-Raiser'], default: 'Standard Rubric' }
    },
    notificationPreferences: {
      gmailAutoScanAlerts: { type: Boolean, default: true },
      requireApprovalBeforeUpdate: { type: Boolean, default: true },
      deadlineReminders: { type: Boolean, default: true },
      weeklyReadinessDigest: { type: Boolean, default: true }
    },
    refreshToken: {
      type: String,
      default: null,
      select: false
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date
  },
  {
    timestamps: true
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
