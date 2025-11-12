const fetchWrapper =
  typeof global.fetch === "function"
    ? global.fetch.bind(global)
    : (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

const { acquireToken, isConfigured } = require("./graphAuth");

const { MS_GRAPH_SENDER, MS_GRAPH_DEFAULT_ORGANIZER } = process.env;

const FALLBACK_HOST = "https://teams.microsoft.com/l/meetup-join";

function buildFallbackMeeting(subject) {
  const meetingId = Math.random().toString(36).slice(2);
  return {
    id: meetingId,
    joinUrl: `${FALLBACK_HOST}/${meetingId}`,
    subject,
    fallback: true,
  };
}

function normalizeAttendees(attendees = []) {
  const unique = new Set(
    attendees
      .filter(Boolean)
      .map((email) => String(email).trim().toLowerCase())
      .filter((email) => /\S+@\S+\.\S+/.test(email))
  );
  return Array.from(unique);
}

async function createTeamsMeeting({
  subject,
  startDateTime,
  endDateTime,
  attendees = [],
  organizer,
}) {
  const normalizedAttendees = normalizeAttendees(attendees);
  const meetingSubject = subject || "Tathasstu Consultation";
  const organizerEmail = organizer || MS_GRAPH_DEFAULT_ORGANIZER || MS_GRAPH_SENDER;

  if (!isConfigured() || !organizerEmail) {
    console.warn("⚠️ Microsoft Graph not fully configured. Returning fallback meeting link.");
    const meeting = buildFallbackMeeting(meetingSubject);
    return {
      success: false,
      meeting,
      message: "Microsoft Graph not configured; using fallback meeting link.",
    };
  }

  try {
    const tokenResult = await acquireToken();
    if (!tokenResult || !tokenResult.accessToken) {
      console.warn("⚠️ Unable to acquire Microsoft Graph token. Using fallback meeting link.");
      const meeting = buildFallbackMeeting(meetingSubject);
      return {
        success: false,
        meeting,
        message: "Unable to acquire Microsoft Graph token; using fallback link.",
      };
    }

    const payload = {
      subject: meetingSubject,
      startDateTime,
      endDateTime,
      participants: {
        attendees: normalizedAttendees.map((email) => ({
          emailAddress: { address: email },
          role: "attendee",
        })),
      },
    };

    const response = await fetchWrapper(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(organizerEmail)}/onlineMeetings`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenResult.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Failed to create Microsoft Teams meeting:", errorText);
      const meeting = buildFallbackMeeting(meetingSubject);
      return {
        success: false,
        meeting,
        message: "Failed to create Teams meeting; using fallback link.",
      };
    }

    const meeting = await response.json();
    return {
      success: true,
      meeting,
      joinUrl: meeting.joinUrl || meeting.onlineMeeting?.joinUrl,
    };
  } catch (error) {
    console.error("❌ Microsoft Teams meeting creation error:", error);
    const meeting = buildFallbackMeeting(meetingSubject);
    return {
      success: false,
      meeting,
      message: "Encountered error creating Teams meeting; using fallback link.",
    };
  }
}

module.exports = {
  createTeamsMeeting,
};

