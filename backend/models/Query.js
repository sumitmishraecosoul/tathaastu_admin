const mongoose = require("mongoose");

const STATUSES = ["new", "in_progress", "awaiting_customer", "resolved", "closed"];
const PRIORITIES = ["normal", "high", "urgent"];

const assignmentHistorySchema = new mongoose.Schema(
  {
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedToName: { type: String, trim: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignedByName: { type: String, trim: true },
    note: { type: String, trim: true },
    assignedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["note", "status_change", "assignment", "system"],
      default: "note",
    },
    message: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
    createdBy: {
      id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: { type: String, trim: true },
      role: { type: String, trim: true },
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  { _id: false }
);

const querySchema = new mongoose.Schema(
  {
    customer: {
      firstName: { type: String, trim: true, required: true },
      lastName: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true, required: true },
      phone: { type: String, trim: true },
      metadata: {
        type: Map,
        of: mongoose.Schema.Types.Mixed,
      },
    },
    enquiryType: { type: String, trim: true, required: true },
    enquiryTopics: [{ type: String, trim: true }],
    message: { type: String, trim: true },
    source: { type: String, trim: true, default: "website" },
    priority: { type: String, enum: PRIORITIES, default: "normal" },
    status: { type: String, enum: STATUSES, default: "new" },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    assignedToName: { type: String, trim: true },
    assignedAt: { type: Date },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    assignmentHistory: {
      type: [assignmentHistorySchema],
      default: [],
    },
    followUpDueAt: { type: Date },
    watchers: [{ type: String, trim: true }],
    tags: [{ type: String, trim: true }],
    flags: {
      superAdminUnread: { type: Boolean, default: true },
      assigneeUnread: { type: Boolean, default: false },
      customerAcknowledged: { type: Boolean, default: false },
    },
    meetingLink: { type: String, trim: true },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

querySchema.virtual("customer.fullName").get(function getFullName() {
  return [this.customer.firstName, this.customer.lastName].filter(Boolean).join(" ");
});

module.exports = mongoose.model("Query", querySchema);

