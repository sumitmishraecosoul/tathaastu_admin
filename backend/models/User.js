const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const roles = ["superadmin", "admin", "content-manager", "support", "finance", "user"];
const statuses = ["invited", "active", "suspended"];
const accountTypes = ["staff", "partner", "client"];

const STAFF_ROLES = ["superadmin", "content-manager", "support", "finance"];

const availabilitySlotSchema = new mongoose.Schema(
  {
    start: { type: String, trim: true },
    end: { type: String, trim: true },
  },
  { _id: false }
);

const weeklyAvailabilitySchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: String,
      enum: ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"],
      required: true,
    },
    slots: {
      type: [availabilitySlotSchema],
      default: [],
    },
    isAvailable: { type: Boolean, default: false },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const partnerPackageSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    category: {
      type: String,
      trim: true,
      enum: ["personal", "couple", "silver", "gold", "platinum", "family", "custom"],
      default: "personal",
    },
    durationMinutes: { type: Number },
    price: { type: Number },
    currency: { type: String, trim: true, default: "INR" },
    description: { type: String, trim: true },
    callToAction: { type: String, trim: true },
  },
  { _id: false }
);

const partnerProfileSchema = new mongoose.Schema(
  {
    honorific: { type: String, trim: true },
    businessName: { type: String, trim: true },
    tagline: { type: String, trim: true },
    specialization: { type: String, trim: true },
    skills: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],
    serviceChannels: [{ type: String, trim: true }],
    experienceYears: { type: Number, min: 0 },
    certifications: [{ type: String, trim: true }],
    bio: { type: String, trim: true },
    website: { type: String, trim: true },
    location: { type: String, trim: true },
    timezonePreference: { type: String, trim: true },
    ratingSnapshot: {
      average: { type: Number, default: 0 },
      totalReviews: { type: Number, default: 0 },
    },
    baseRate: {
      amount: { type: Number, default: 0 },
      currency: { type: String, trim: true, default: "INR" },
      unit: {
        type: String,
        enum: ["minute", "session", "hour"],
        default: "minute",
      },
    },
    packages: {
      type: [partnerPackageSchema],
      default: [],
    },
    availability: {
      type: [weeklyAvailabilitySchema],
      default: [],
    },
    availabilityNotes: { type: String, trim: true },
    socialLinks: {
      instagram: { type: String, trim: true },
      youtube: { type: String, trim: true },
      facebook: { type: String, trim: true },
      twitter: { type: String, trim: true },
      linkedin: { type: String, trim: true },
    },
    documents: [
      {
        label: { type: String, trim: true },
        url: { type: String, trim: true },
        status: {
          type: String,
          enum: ["pending", "approved", "rejected"],
          default: "pending",
        },
      },
    ],
    onboarding: {
      stage: {
        type: String,
        enum: ["invited", "profileComplete", "verified", "live"],
        default: "invited",
      },
      completedSteps: [{ type: String }],
      accountManager: { type: String, trim: true },
      internalNotes: { type: String, trim: true },
    },
    preferences: {
      autoAcceptLeads: { type: Boolean, default: true },
      welcomeMessage: { type: String, trim: true },
      followUpTemplate: { type: String, trim: true },
      notificationChannels: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        inApp: { type: Boolean, default: true },
      },
    },
    visibility: {
      featured: { type: Boolean, default: false },
      showOnWebsite: { type: Boolean, default: true },
      showInApp: { type: Boolean, default: true },
    },
    payout: {
      beneficiaryName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifsc: { type: String, trim: true },
      upi: { type: String, trim: true },
      payoutFrequency: {
        type: String,
        enum: ["weekly", "biweekly", "monthly"],
        default: "monthly",
      },
    },
    supportContacts: {
      email: { type: String, trim: true },
      phone: { type: String, trim: true },
      whatsapp: { type: String, trim: true },
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    displayName: { type: String, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: roles,
      default: "admin",
    },
    status: {
      type: String,
      enum: statuses,
      default: "active",
    },
    accountType: {
      type: String,
      enum: accountTypes,
      default: "client",
    },
    partnerProfile: {
      type: partnerProfileSchema,
      default: {},
    },
    avatarUrl: { type: String },
    timezone: { type: String, default: "Asia/Kolkata" },
    lastLoginAt: { type: Date },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    suspendedAt: { type: Date },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    default: {},
    },
  },
  {
    timestamps: true,
  }
);

userSchema.virtual("name").get(function () {
  if (this.displayName) return this.displayName;
  return [this.firstName, this.lastName].filter(Boolean).join(" ") || this.email;
});

userSchema.pre("save", function assignAccountType(next) {
  if (this.isModified("role") || !this.accountType) {
    if (this.role === "admin") {
      this.accountType = "partner";
    } else if (STAFF_ROLES.includes(this.role)) {
      this.accountType = "staff";
    } else {
      this.accountType = "client";
    }
  }
  next();
});

userSchema.pre("save", async function hashPassword(next) {
  if (this.isModified("password")) {
    try {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    } catch (error) {
      return next(error);
    }
  }

  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.safeObject = function safeObject() {
  const object = this.toObject({ virtuals: true });
  delete object.password;
  return object;
};

module.exports = mongoose.model("User", userSchema);

