const mongoose = require('mongoose');

const USER_ROLES = ['student', 'faculty', 'hod', 'super_admin'];
const USER_STATUSES = ['pending', 'active', 'suspended'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'student',
      required: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: 'pending',
      required: true,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    anonymizedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.index({ department: 1, status: 1 });
userSchema.index({ role: 1, status: 1 });

userSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockUntil && this.lockUntil.getTime() > Date.now());
};

userSchema.methods.toSelfProfile = function toSelfProfile() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    department: this.department,
    status: this.status,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

userSchema.methods.toPublicAuthor = function toPublicAuthor() {
  return {
    id: this._id,
    name: this.isDeleted ? 'Deleted User' : this.name,
    department: this.department,
  };
};

userSchema.statics.USER_ROLES = USER_ROLES;
userSchema.statics.USER_STATUSES = USER_STATUSES;

module.exports = mongoose.model('User', userSchema);
