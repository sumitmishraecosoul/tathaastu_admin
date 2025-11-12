## Tathasstu Website → Admin API Guide

This note captures the JSON contracts and URLs you need when wiring the public-facing site and follow-up tooling to the new query workflow.

### Base URL

- Local development: `http://localhost:5000/api`
- Replace the host when deploying (e.g., `https://admin.tathasstu.com/api`)

All endpoints below are relative to that base path.

### 1. Fetch Enquiry Options

```
GET /queries/meta/enquiry-options
```

**Response**

```json
{
  "success": true,
  "data": [
    "Career & Business",
    "Relationship",
    "Education",
    "Finance & Legal Case",
    "Foreign Travel",
    "Health",
    "Compatibility",
    "Kundli Reading",
    "Child's Future",
    "Spiritual Healing",
    "Vastu Reading",
    "Tarot Reading",
    "Horoscope Report",
    "Numerology Report",
    "Gemstone Suggestion",
    "Other"
  ]
}
```

Use this to hydrate the checkbox grid on the marketing form.

### 2. Submit a Public Query

```
POST /queries/public
Content-Type: application/json
```

**Request Body**

```json
{
  "firstName": "Priya",
  "lastName": "Sharma",
  "email": "priya@example.com",
  "phone": "+91-9876543210",
  "enquiryType": "Compatibility",
  "enquiryTopics": ["Compatibility", "Kundli Reading"],
  "message": "We are looking for a detailed compatibility reading.",
  "priority": "normal",
  "source": "website",
  "notifyEmails": ["team@tathasstu.com"],
  "tags": ["landing-page"]
}
```

- `firstName`, `email`, `enquiryType` are required.
- `enquiryTopics` can be an array or a comma-separated string. Values outside the predefined list are still stored.
- `priority` defaults to `"normal"` and can be `"high"` or `"urgent"` if you want to flag leads.
- `notifyEmails` lets you CC additional recipients beyond the addresses configured via `ADMIN_NOTIFICATION_EMAILS` in the backend environment.

**Success Response (201)**

```json
{
  "success": true,
  "data": {
    "id": "6790b2a5fb3f4b69b879de43",
    "enquiryType": "Compatibility",
    "enquiryTopics": ["Compatibility", "Kundli Reading"],
    "message": "We are looking for a detailed compatibility reading.",
    "source": "website",
    "priority": "normal",
    "status": "new",
    "meetingLink": null,
    "customer": {
      "firstName": "Priya",
      "lastName": "Sharma",
      "email": "priya@example.com",
      "phone": "+91-9876543210",
      "fullName": "Priya Sharma"
    },
    "assignedTo": null,
    "assignedAt": null,
    "assignedBy": null,
    "flags": {
      "superAdminUnread": true,
      "assigneeUnread": false,
      "customerAcknowledged": false
    },
    "watchers": ["team@tathasstu.com"],
    "tags": ["landing-page"],
    "timeline": [
      {
        "type": "system",
        "message": "Enquiry submitted via website form",
        "createdAt": "2025-01-20T10:12:45.123Z",
        "createdBy": { "id": null, "name": "System", "role": "system" }
      }
    ],
    "assignmentHistory": [],
    "createdAt": "2025-01-20T10:12:45.123Z",
    "updatedAt": "2025-01-20T10:12:45.123Z",
    "unreadForCurrentUser": false
  }
}
```

**Email flow**

- Customer receives an acknowledgement (via Microsoft Graph).
- Every address in `ADMIN_NOTIFICATION_EMAILS` plus `notifyEmails` receives the detailed lead alert.

If Microsoft Graph is not configured, the API still returns `success: true` but logs the email payload so you can monitor delivery.

### 3. (Admin only) Create / Update Meeting Link

The website submits the enquiry; the meeting is scheduled later from the admin portal. For automation or integrations you can programmatically call:

```
POST /queries/:id/meeting
Authorization: Bearer <admin-jwt>
```

**Request Body**

```json
{
  "subject": "Compatibility Consultation",
  "startDateTime": "2025-01-22T10:00:00+05:30",
  "endDateTime": "2025-01-22T10:30:00+05:30",
  "attendees": ["priya@example.com", "astro.guru@tathasstu.com"],
  "organizerEmail": "admin@tathasstu.com"
}
```

- Requires a super admin JWT.
- Creates a Microsoft Teams meeting (Graph credentials must be configured) and stores the join link on the query.
- If Graph is unavailable, a deterministic fallback link is generated so the assignee still sees a URL.

**Response**

```json
{
  "success": true,
  "data": {
    "meetingLink": "https://teams.microsoft.com/l/meetup-join/19:meeting_abc123",
    "meeting": { "...full graph payload..." },
    "usingFallback": false,
    "message": null
  }
}
```

The link appears in the admin & astrologer dashboards’ query detail view.

### 4. Unread Badge & Assignment (Admin UI)

For completeness (not used on the public site):

- `GET /queries/unread-count` – shows the badge number for the logged-in user.
- `PATCH /queries/:id/assign` – super admin assigns a query to an astrologer and optionally drops a meeting link/note.
- `PATCH /queries/:id/status` – update progress (`new`, `in_progress`, `awaiting_customer`, `resolved`, `closed`).

### Environment Checklist

Add the following to `.env` and supply real values:

```
MS_GRAPH_TENANT_ID=
MS_GRAPH_CLIENT_ID=
MS_GRAPH_CLIENT_SECRET=
MS_GRAPH_SENDER=notifications@yourdomain.com
MS_GRAPH_DEFAULT_ORGANIZER=organizer@yourdomain.com
ADMIN_NOTIFICATION_EMAILS=admin@yourdomain.com,support@yourdomain.com
```

Run `npm install` (or `pnpm install`) inside `backend/` to pick up `@azure/msal-node`.

### Example cURL (Website Form)

```bash
curl -X POST http://localhost:5000/api/queries/public \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Priya",
    "lastName": "Sharma",
    "email": "priya@example.com",
    "phone": "+91-9876543210",
    "enquiryType": "Compatibility",
    "enquiryTopics": ["Compatibility", "Kundli Reading"],
    "message": "We are looking for a detailed compatibility reading.",
    "notifyEmails": ["team@tathasstu.com"]
  }'
```

Keep this file close when you hook the marketing site into the admin backend—the payloads and endpoints above are all you need to deliver new enquiries straight into the CRM flow.***

