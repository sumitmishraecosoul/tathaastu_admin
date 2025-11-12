# Query & Support APIs

This guide describes how the Tathasstu website, client dashboard, and admin dashboard should interact with the new query-management endpoints. All routes are served from the backend Express app (`/api/queries/*` unless otherwise noted).

## 1. Public Enquiry Submission

Use this endpoint from the marketing site’s contact/enquiry form.

```
POST /api/queries/public
Content-Type: application/json
```

**Payload**

```json
{
  "firstName": "Riya",
  "lastName": "Sharma",
  "email": "riya@example.com",
  "phone": "+91 9876543210",
  "enquiryType": "Consultation",
  "enquiryTopics": [
    "Career & Business",
    "Horoscope Report"
  ],
  "message": "I am looking for guidance on my career path.",
  "priority": "normal",
  "notifyEmails": ["support@tathasstu.com"],
  "tags": ["homepage-form"],
  "source": "website"
}
```

- `enquiryTopics` should be filled using the options from `/api/queries/meta/enquiry-options`.
- `notifyEmails` is optional and used to cc additional team members; the backend merges these with `ADMIN_NOTIFICATION_EMAILS`.
- Response returns the saved query object.
- Microsoft Graph emails are sent automatically:
  - Customer acknowledgement to `email`.
  - Admin alert to `ADMIN_NOTIFICATION_EMAILS` + `notifyEmails`.

## 2. Metadata

```
GET /api/queries/meta/enquiry-options
```

Returns the definitive list of enquiry topics for populating front-end drop-downs.

## 3. Admin & Partner Endpoints (JWT Protected)

All endpoints below require a valid admin JWT in `Authorization: Bearer <token>`.

### 3.1 List Queries

```
GET /api/queries
```

**Query Parameters**

- `status` (`new|in_progress|awaiting_customer|resolved|closed`)
- `priority` (`normal|high|urgent`)
- `assigned` (`assigned|unassigned`) – super admin only
- `enquiryType` – string match
- `search` – fuzzy search across name, email, phone, message, topics
- `unread` (`true`) – show only records flagged unread for current user
- `limit` – defaults to 100

Super admins see all queries; partner admins see only those assigned to them.

### 3.2 Unread Count Badge

```
GET /api/queries/unread-count
```

Returns `{ unreadCount: number }` scoped to the viewer (super admin global, partner = assigned to them).

### 3.3 Query Detail

```
GET /api/queries/:id
```

### 3.4 Assign / Reassign

```
PATCH /api/queries/:id/assign
```

**Body**

```json
{
  "assigneeId": "<userId>",
  "note": "Assigning to Guru Dev for follow-up",
  "meetingLink": "https://teams.microsoft.com/...",
  "additionalEmails": ["lead@tathasstu.com"]
}
```

- Super admin only.
- Adds entry to assignment history & timeline.
- Sets unread flag for the new assignee.
- `meetingLink` is optional and persisted for the astrologer/client dashboards.

### 3.5 Update Status

```
PATCH /api/queries/:id/status
```

**Body**

```json
{
  "status": "in_progress",
  "note": "Initial consultation scheduled for Friday evening."
}
```

- Allowed statuses: `new`, `in_progress`, `awaiting_customer`, `resolved`, `closed`.
- Super admin and assigned partner both may update.

### 3.6 Update Meeting Link Only

```
PATCH /api/queries/:id/meeting-link
```

**Body**

```json
{
  "meetingLink": "https://teams.microsoft.com/l/meetup-join/..."
}
```

- Super admin only.
- Stores/overwrites the link and logs timeline entry.

### 3.7 Add Internal Note

```
POST /api/queries/:id/notes
```

**Body**

```json
{
  "message": "Client prefers evening calls after 7 PM."
}
```

### 3.8 Mark as Read

```
PATCH /api/queries/:id/mark-read
```

Marks the query as read for the current user (super admin clears global unread flag; assignee clears their own badge).

## 4. Data Model Overview

- `Query.customer` records first/last name, email, phone.
- `enquiryTopics` stores the array of selections.
- `assignmentHistory` and `timeline` arrays track actions for audit purposes.
- `meetingLink` is attached to the query so the assigned astrologer can access it.
- `watchers` stores comma-separated emails gathered from `notifyEmails`.
- `flags.superAdminUnread` and `flags.assigneeUnread` drive badge counts.

## 5. Email Configuration

Set these environment variables in `backend/.env`:

```
MS_GRAPH_TENANT_ID=...
MS_GRAPH_CLIENT_ID=...
MS_GRAPH_CLIENT_SECRET=...
MS_GRAPH_SENDER=notifications@tathasstu.com
ADMIN_NOTIFICATION_EMAILS=ops@tathasstu.com,support@tathasstu.com
```

- `MS_GRAPH_SENDER` must be the UPN/email of the mailbox authorized to send via Graph.
- The backend falls back to logging email payloads if Graph credentials are incomplete.

## 6. Front-End Integration Notes

- Store the API base URL in `NEXT_PUBLIC_API_URL` (client/admin dashboards) and call the endpoints above.
- After login, super admins should poll `/api/queries/unread-count` or use websockets later.
- Client dashboard query tracker should call `/api/queries` with JWT of the partner/admin user to display assigned items.
- The marketing site should POST to `/api/queries/public` using the payload illustrated earlier.
- To display meeting links for astrologers, read `meetingLink` from the query detail.

Keep this document handy when wiring up the Tathasstu website forms and dashboards.

