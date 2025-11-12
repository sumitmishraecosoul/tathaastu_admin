const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const Query = require("../models/Query");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");
const enquiryOptions = require("../constants/enquiryOptions");
const { notifyAdminsOfNewQuery, acknowledgeCustomerQuery } = require("../services/emailService");
const { createTeamsMeeting } = require("../services/teamsService");

const VALID_STATUSES = ["new", "in_progress", "awaiting_customer", "resolved", "closed"];
const VALID_PRIORITIES = ["normal", "high", "urgent"];

const SYSTEM_ACTOR = Object.freeze({ id: null, name: "System", role: "system" });

function getUserDisplayName(userDoc) {
  if (!userDoc) return "";
  return (
    userDoc.displayName ||
    [userDoc.firstName, userDoc.lastName].filter(Boolean).join(" ") ||
    userDoc.email ||
    ""
  );
}

function getCustomerName(customer = {}) {
  return (
    customer.fullName ||
    [customer.firstName, customer.lastName].filter(Boolean).join(" ") ||
    customer.email ||
    "Prospect"
  );
}

function uniqueEmails(emails = []) {
  return Array.from(
    new Set(
      emails
        .filter(Boolean)
        .map((email) => String(email).trim().toLowerCase())
        .filter((email) => /\S+@\S+\.\S+/.test(email))
    )
  );
}

function normalizeArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function formatTimelineEntry(entry) {
  return {
    type: entry.type,
    message: entry.message,
    createdAt: entry.createdAt,
    createdBy: entry.createdBy,
    metadata: entry.metadata ? Object.fromEntries(entry.metadata) : undefined,
  };
}

function formatQueryResponse(queryDoc, currentUser = null) {
  if (!queryDoc) return null;
  const query = queryDoc.toObject({ virtuals: true });
  const isSuperAdminView = currentUser?.role === "superadmin";
  const isAssignee = currentUser && query.assignedTo && query.assignedTo._id?.toString() === currentUser.id;

  return {
    id: query._id,
    enquiryType: query.enquiryType,
    enquiryTopics: query.enquiryTopics || [],
    message: query.message,
    source: query.source,
    priority: query.priority,
    status: query.status,
    meetingLink: query.meetingLink || null,
    customer: {
      firstName: query.customer?.firstName,
      lastName: query.customer?.lastName,
      email: query.customer?.email,
      phone: query.customer?.phone,
      fullName: getCustomerName(query.customer),
    },
    assignedTo: query.assignedTo
      ? {
          id: query.assignedTo._id,
          name: getUserDisplayName(query.assignedTo),
          email: query.assignedTo.email,
          role: query.assignedTo.role,
        }
      : null,
    assignedAt: query.assignedAt,
    assignedBy: query.assignedBy || null,
    flags: query.flags,
    unreadForCurrentUser:
      (isSuperAdminView && query.flags?.superAdminUnread) ||
      (isAssignee && query.flags?.assigneeUnread) ||
      false,
    watchers: query.watchers || [],
    tags: query.tags || [],
    timeline: (query.timeline || []).map(formatTimelineEntry),
    assignmentHistory: (query.assignmentHistory || []).map((entry) => ({
      assignedTo: entry.assignedTo,
      assignedToName: entry.assignedToName,
      assignedBy: entry.assignedBy,
      assignedByName: entry.assignedByName,
      note: entry.note,
      assignedAt: entry.assignedAt,
    })),
    createdAt: query.createdAt,
    updatedAt: query.updatedAt,
  };
}

function ensureObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid identifier");
  }
  return new mongoose.Types.ObjectId(id);
}

function buildSearchFilter(searchTerm) {
  if (!searchTerm) return null;
  return {
    $or: [
      { "customer.firstName": { $regex: searchTerm, $options: "i" } },
      { "customer.lastName": { $regex: searchTerm, $options: "i" } },
      { "customer.email": { $regex: searchTerm, $options: "i" } },
      { "customer.phone": { $regex: searchTerm, $options: "i" } },
      { message: { $regex: searchTerm, $options: "i" } },
      { enquiryType: { $regex: searchTerm, $options: "i" } },
      { enquiryTopics: { $regex: searchTerm, $options: "i" } },
    ],
  };
}

router.get("/meta/enquiry-options", (req, res) => {
  res.json({ success: true, data: enquiryOptions });
});

router.post("/public", async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      enquiryType,
      enquiryTopics,
      message,
      priority,
      notifyEmails,
      tags,
      source,
    } = req.body || {};

    if (!firstName || !email || !enquiryType) {
      return res.status(400).json({ success: false, message: "First name, email, and enquiry type are required." });
    }

    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ success: false, message: "Invalid priority value." });
    }

    const normalizedTopics = normalizeArray(enquiryTopics);
    const additionalEmails = uniqueEmails(notifyEmails);

    const query = new Query({
      customer: {
        firstName,
        lastName,
        email,
        phone,
      },
      enquiryType,
      enquiryTopics: normalizedTopics,
      message,
      priority: priority || "normal",
      source: source || "website",
      tags: normalizeArray(tags),
      watchers: additionalEmails,
      timeline: [
        {
          type: "system",
          message: "Enquiry submitted via website form",
          createdBy: SYSTEM_ACTOR,
          createdAt: new Date(),
        },
      ],
    });

    await query.save();

    const [adminEmailError, customerEmailError] = await Promise.allSettled([
      notifyAdminsOfNewQuery(query, additionalEmails),
      acknowledgeCustomerQuery(query),
    ]);

    if (adminEmailError.status === "rejected") {
      console.error("Failed to send admin notification email:", adminEmailError.reason);
    }
    if (customerEmailError.status === "rejected") {
      console.error("Failed to send customer acknowledgement email:", customerEmailError.reason);
    }

    res.status(201).json({ success: true, data: formatQueryResponse(query) });
  } catch (error) {
    console.error("Error creating query:", error);
    res.status(500).json({ success: false, message: "Failed to create query" });
  }
});

router.use(authenticate);

function ensureAdminAccess(user) {
  if (user.role !== "superadmin" && user.role !== "support" && user.role !== "content-manager") {
    return false;
  }
  return true;
}

router.get("/unread-count", async (req, res) => {
  try {
    const user = req.user;
    let filter = {};

    if (ensureAdminAccess(user)) {
      filter = { "flags.superAdminUnread": true };
    } else if (user.role === "admin") {
      filter = { assignedTo: user.id, "flags.assigneeUnread": true };
    } else {
      return res.status(403).json({ success: false, message: "Not authorized to view unread counts" });
    }

    const count = await Query.countDocuments(filter);
    res.json({ success: true, data: { unreadCount: count } });
  } catch (error) {
    console.error("Error fetching unread count:", error);
    res.status(500).json({ success: false, message: "Failed to fetch unread count" });
  }
});

router.get("/", async (req, res) => {
  try {
    const user = req.user;
    const {
      status,
      priority,
      assigned,
      search,
      enquiryType,
      unread,
      limit = 100,
    } = req.query;

    const filter = {};

    if (ensureAdminAccess(user)) {
      if (unread === "true") {
        filter["flags.superAdminUnread"] = true;
      }
    } else if (user.role === "admin") {
      filter.assignedTo = ensureObjectId(user.id);
      if (unread === "true") {
        filter["flags.assigneeUnread"] = true;
      }
    } else {
      return res.status(403).json({ success: false, message: "You do not have access to queries" });
    }

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid status filter" });
      }
      filter.status = status;
    }

    if (priority) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, message: "Invalid priority filter" });
      }
      filter.priority = priority;
    }

    if (ensureAdminAccess(user)) {
      if (assigned === "unassigned") {
        filter.assignedTo = null;
      }
      if (assigned === "assigned") {
        filter.assignedTo = { $ne: null };
      }
    }

    if (enquiryType) {
      filter.enquiryType = enquiryType;
    }

    const searchFilter = buildSearchFilter(search);
    const mongoFilter = searchFilter ? { $and: [filter, searchFilter] } : filter;

    const queries = await Query.find(mongoFilter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .populate("assignedTo", "firstName lastName displayName email role");

    res.json({
      success: true,
      data: queries.map((query) => formatQueryResponse(query, user)),
    });
  } catch (error) {
    console.error("Error fetching queries:", error);
    res.status(500).json({ success: false, message: "Failed to fetch queries" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    ensureObjectId(id);
    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const user = req.user;
    const isSuperAdmin = ensureAdminAccess(user);
    const isAssignee = query.assignedTo && query.assignedTo._id?.toString() === user.id;

    if (!isSuperAdmin && !isAssignee) {
      return res.status(403).json({ success: false, message: "You do not have access to this query" });
    }

    res.json({ success: true, data: formatQueryResponse(query, user) });
  } catch (error) {
    console.error("Error fetching query:", error);
    res.status(500).json({ success: false, message: "Failed to fetch query" });
  }
});

router.patch("/:id/assign", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { assigneeId, note, meetingLink, additionalEmails } = req.body;
    ensureObjectId(id);
    ensureObjectId(assigneeId);

    const query = await Query.findById(id);
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const assignee = await User.findById(assigneeId);
    if (!assignee) {
      return res.status(404).json({ success: false, message: "Assignee not found" });
    }

    const now = new Date();
    query.assignedTo = assignee._id;
    query.assignedToName = getUserDisplayName(assignee);
    query.assignedAt = now;
    query.assignedBy = req.user.id;
    query.meetingLink = meetingLink || query.meetingLink || null;
    query.flags.superAdminUnread = false;
    query.flags.assigneeUnread = true;

    if (Array.isArray(additionalEmails) && additionalEmails.length) {
      const newWatchers = uniqueEmails([...query.watchers, ...additionalEmails]);
      query.watchers = newWatchers;
    }

    query.assignmentHistory.push({
      assignedTo: assignee._id,
      assignedToName: getUserDisplayName(assignee),
      assignedBy: req.user.id,
      assignedByName: req.user.name,
      note,
      assignedAt: now,
    });

    query.timeline.push({
      type: "assignment",
      message: `Assigned to ${getUserDisplayName(assignee)}${meetingLink ? " (meeting link updated)" : ""}`,
      createdAt: now,
      createdBy: {
        id: req.user.id,
        name: req.user.name,
        role: req.user.role,
      },
      metadata: new Map(
        Object.entries({
          assigneeId: assignee._id.toString(),
          note: note || "",
          meetingLink: meetingLink || query.meetingLink || "",
        }).filter(([, value]) => value)
      ),
    });

    await query.save();
    await query.populate("assignedTo", "firstName lastName displayName email role");

    res.json({ success: true, data: formatQueryResponse(query, req.user) });
  } catch (error) {
    console.error("Error assigning query:", error);
    res.status(500).json({ success: false, message: "Failed to assign query" });
  }
});

router.post("/:id/meeting", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { subject, startDateTime, endDateTime, attendees = [], organizerEmail } = req.body || {};

    if (!startDateTime || !endDateTime) {
      return res.status(400).json({ success: false, message: "startDateTime and endDateTime are required" });
    }

    ensureObjectId(id);
    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const meetingResult = await createTeamsMeeting({
      subject: subject || `Consultation with ${getCustomerName(query.customer)}`,
      startDateTime,
      endDateTime,
      attendees,
      organizer: organizerEmail,
    });

    const joinUrlCandidate =
      meetingResult.joinUrl ||
      meetingResult.meeting?.joinUrl ||
      meetingResult.meeting?.onlineMeeting?.joinUrl ||
      meetingResult.meeting?.onlineMeetingUrl ||
      meetingResult.meeting?.joinWebUrl ||
      (meetingResult.meeting?.fallback ? meetingResult.meeting.joinUrl : null);
    const joinUrl = joinUrlCandidate;

    if (!joinUrl) {
      return res.status(500).json({ success: false, message: "Failed to create meeting link" });
    }

    query.meetingLink = joinUrl;
    query.flags.superAdminUnread = false;
    if (query.assignedTo) {
      query.flags.assigneeUnread = true;
    }

    if (attendees.length) {
      query.watchers = uniqueEmails([...(query.watchers || []), ...attendees]);
    }

    query.timeline.push({
      type: "system",
      message: meetingResult.success ? "Microsoft Teams meeting created" : "Fallback meeting link generated",
      createdAt: new Date(),
      createdBy: {
        id: req.user.id,
        name: req.user.name,
        role: req.user.role,
      },
      metadata: {
        joinUrl,
        organizerEmail: organizerEmail || process.env.MS_GRAPH_DEFAULT_ORGANIZER || process.env.MS_GRAPH_SENDER || "",
        attendeeCount: attendees.length,
        usedFallback: meetingResult.success === false,
      },
    });

    await query.save();

    res.json({
      success: true,
      data: {
        meetingLink: joinUrl,
        meeting: meetingResult.meeting,
        usingFallback: meetingResult.success === false,
        message: meetingResult.message,
      },
    });
  } catch (error) {
    console.error("Error creating meeting for query:", error);
    res.status(500).json({ success: false, message: "Failed to create meeting link" });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body || {};

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    ensureObjectId(id);
    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const user = req.user;
    const isSuperAdmin = ensureAdminAccess(user);
    const isAssignee = query.assignedTo && query.assignedTo._id?.toString() === user.id;

    if (!isSuperAdmin && !isAssignee) {
      return res.status(403).json({ success: false, message: "You do not have permission to update this query" });
    }

    const previousStatus = query.status;
    query.status = status;
    if (note) {
      query.timeline.push({
        type: "status_change",
        message: note,
        createdAt: new Date(),
        createdBy: {
          id: user.id,
          name: user.name,
          role: user.role,
        },
        metadata: new Map([
          ["from", previousStatus],
          ["to", status],
        ]),
      });
    }

    if (isSuperAdmin) {
      query.flags.superAdminUnread = false;
    }
    if (isAssignee) {
      query.flags.assigneeUnread = false;
    }

    await query.save();
    res.json({ success: true, data: formatQueryResponse(query, user) });
  } catch (error) {
    console.error("Error updating query status:", error);
    res.status(500).json({ success: false, message: "Failed to update query status" });
  }
});

router.patch("/:id/meeting-link", authorize("superadmin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { meetingLink } = req.body || {};
    ensureObjectId(id);

    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    query.meetingLink = meetingLink || null;
    query.timeline.push({
      type: "note",
      message: meetingLink ? "Meeting link added/updated" : "Meeting link removed",
      createdAt: new Date(),
      createdBy: {
        id: req.user.id,
        name: req.user.name,
        role: req.user.role,
      },
      metadata: meetingLink ? new Map([["meetingLink", meetingLink]]) : undefined,
    });

    await query.save();
    res.json({ success: true, data: formatQueryResponse(query, req.user) });
  } catch (error) {
    console.error("Error updating meeting link:", error);
    res.status(500).json({ success: false, message: "Failed to update meeting link" });
  }
});

router.post("/:id/notes", async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body || {};
    if (!message) {
      return res.status(400).json({ success: false, message: "Note message is required" });
    }

    ensureObjectId(id);
    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const user = req.user;
    const isSuperAdmin = ensureAdminAccess(user);
    const isAssignee = query.assignedTo && query.assignedTo._id?.toString() === user.id;

    if (!isSuperAdmin && !isAssignee) {
      return res.status(403).json({ success: false, message: "You do not have permission to add notes" });
    }

    query.timeline.push({
      type: "note",
      message,
      createdAt: new Date(),
      createdBy: {
        id: user.id,
        name: user.name,
        role: user.role,
      },
    });

    await query.save();
    res.json({ success: true, data: formatQueryResponse(query, user) });
  } catch (error) {
    console.error("Error adding query note:", error);
    res.status(500).json({ success: false, message: "Failed to add note" });
  }
});

router.patch("/:id/mark-read", async (req, res) => {
  try {
    const { id } = req.params;
    ensureObjectId(id);

    const query = await Query.findById(id).populate("assignedTo", "firstName lastName displayName email role");
    if (!query) {
      return res.status(404).json({ success: false, message: "Query not found" });
    }

    const user = req.user;
    const isSuperAdmin = ensureAdminAccess(user);
    const isAssignee = query.assignedTo && query.assignedTo._id?.toString() === user.id;

    if (!isSuperAdmin && !isAssignee) {
      return res.status(403).json({ success: false, message: "You do not have permission to update read state" });
    }

    if (isSuperAdmin) {
      query.flags.superAdminUnread = false;
    }
    if (isAssignee) {
      query.flags.assigneeUnread = false;
    }

    await query.save();
    res.json({ success: true, data: formatQueryResponse(query, user) });
  } catch (error) {
    console.error("Error marking query as read:", error);
    res.status(500).json({ success: false, message: "Failed to update read state" });
  }
});

module.exports = router;
