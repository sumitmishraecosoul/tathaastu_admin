const fetchWrapper =
  typeof global.fetch === "function"
    ? global.fetch.bind(global)
    : (...args) => import("node-fetch").then(({ default: fetch }) => fetch(...args));

const { acquireToken, isConfigured, getMissingVariables } = require("./graphAuth");

const { MS_GRAPH_SENDER, ADMIN_NOTIFICATION_EMAILS } = process.env;

function logConfigurationWarning() {
  const missing = getMissingVariables();
  if (!MS_GRAPH_SENDER) {
    missing.push("MS_GRAPH_SENDER");
  }

  console.warn(
    "📧 Microsoft Graph email service is not fully configured. Missing:",
    missing.length ? missing.join(", ") : "Unknown"
  );
}

async function sendEmail({ to, subject, html }) {
  const recipients = Array.isArray(to) ? to : [to];
  if (!recipients.length) {
    return;
  }

  const messagePayload = {
    message: {
      subject,
      body: {
        contentType: "HTML",
        content: html,
      },
      toRecipients: recipients.map((address) => ({
        emailAddress: { address },
      })),
    },
    saveToSentItems: false,
  };

  if (!isConfigured() || !MS_GRAPH_SENDER) {
    logConfigurationWarning();
    console.log("📧 [Email skipped - Microsoft Graph not configured]", JSON.stringify(messagePayload, null, 2));
    return;
  }

  try {
    const tokenResult = await acquireToken();
    if (!tokenResult || !tokenResult.accessToken) {
      console.warn("📧 Unable to acquire Microsoft Graph token, logging email payload instead.");
      console.log("📧 [Email skipped - Token unavailable]", JSON.stringify(messagePayload, null, 2));
      return;
    }

    const response = await fetchWrapper(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(MS_GRAPH_SENDER)}/sendMail`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenResult.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messagePayload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Failed to send email via Microsoft Graph:", errorText);
      throw new Error(`Graph sendMail error: ${response.status}`);
    }
  } catch (error) {
    console.error("❌ Microsoft Graph email error:", error);
    console.log("📧 [Email fallback]", JSON.stringify(messagePayload, null, 2));
  }
}

function getAdminRecipients(additionalEmails = []) {
  const envEmails = (ADMIN_NOTIFICATION_EMAILS || "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  const combined = [...envEmails, ...additionalEmails];
  return Array.from(new Set(combined));
}

function buildAdminEmailTemplate(query) {
  const topicsLine = query.enquiryTopics?.length ? query.enquiryTopics.join(", ") : "—";
  const name = query.customer?.fullName || [query.customer?.firstName, query.customer?.lastName].filter(Boolean).join(" ") || query.customer?.email || "Prospect";
  return `
    <p>New customer enquiry received from <strong>${name}</strong>.</p>
    <p>
      <strong>Enquiry Type:</strong> ${query.enquiryType}<br />
      <strong>Topics:</strong> ${topicsLine}<br />
      <strong>Priority:</strong> ${query.priority}<br />
      <strong>Submitted at:</strong> ${new Date(query.createdAt).toLocaleString()}
    </p>
    <p>
      <strong>Contact</strong><br />
      Name: ${name}<br />
      Email: ${query.customer?.email || "—"}<br />
      Phone: ${query.customer?.phone || "—"}
    </p>
    ${query.message ? `<p><strong>Message:</strong><br />${query.message.replace(/\n/g, "<br />")}</p>` : ""}
    <p>
      View this query in the admin dashboard to assign it to an astrologer.<br />
      <strong>Query ID:</strong> ${query._id}
    </p>
  `;
}

function buildCustomerEmailTemplate(query) {
  return `
    <p>Hi ${query.customer?.firstName || "there"},</p>
    <p>Thank you for contacting Tathasstu! We’ve received your enquiry regarding <strong>${query.enquiryType}</strong>.</p>
    ${query.enquiryTopics?.length ? `<p><strong>Selected areas:</strong> ${query.enquiryTopics.join(", ")}</p>` : ""}
    <p>Our team will review your request and connect you with the right astrologer shortly.</p>
    <p>In the meantime, feel free to reply to this email if you have more details to share.</p>
    <p>Warm regards,<br />Team Tathasstu</p>
  `;
}

exports.notifyAdminsOfNewQuery = async function notifyAdminsOfNewQuery(query, extraRecipients = []) {
  const recipients = getAdminRecipients(extraRecipients);
  if (!recipients.length) {
    return;
  }

  await sendEmail({
    to: recipients,
    subject: `New enquiry from ${query.customer?.fullName || query.customer?.email || "Prospect"}`,
    html: buildAdminEmailTemplate(query),
  });
};

exports.acknowledgeCustomerQuery = async function acknowledgeCustomerQuery(query) {
  if (!query.customer?.email) {
    return;
  }

  await sendEmail({
    to: query.customer.email,
    subject: "We received your enquiry - Tathasstu",
    html: buildCustomerEmailTemplate(query),
  });
};

