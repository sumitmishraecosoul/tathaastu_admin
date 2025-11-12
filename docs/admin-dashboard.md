# Tathaastu Admin Dashboard Documentation

## 1. Mission & Scope
- Central platform to manage users, courses, blogs, pricing plans, testimonials, events, queries, payments, documents, and notifications powering the Tathaastu website and client dashboard.
- Enforce role-based access (`admin`, `content-manager`, `support`, etc.) with full audit trails.

## 2. Shared Platform Context
- **Backend**: Node.js/Express REST APIs under `/api`, JWT authentication with role claims, MongoDB persistence via Mongoose, Razorpay integration for payments, Nodemailer (or email provider) for transactional mail.
- **Frontends**: Next.js applications (public site + dashboards) sharing Tailwind design tokens, protected routes using stored JWT, centralized API helper for authenticated requests.
- **Core Collections**: `User`, `Course`, `Order`, `Subscription`, `Query`, `Payment`, `BlogPost`, `Testimonial`, `PricingPlan`, `Event`, `Notification`, `Document`, `AuditLog`.

## 3. Data Contracts Overview

| Domain | Key Fields | Relationships | Consumed By |
| --- | --- | --- | --- |
| `User` | profile, contact, astrology profile, billing, notification prefs, roles | linked to `Order`, `Query`, `Document`, `Notification` | Client dashboard (self), Admin dashboard, Public testimonials |
| `Course` | title, category, pricing, modules, media, `published` flag | referenced by `Order`, `Event` | Public site, Client dashboard, Admin CMS |
| `Order` / `Payment` | Razorpay ids, status history, plan/course items, totals | belongs to `User` | Client orders view, Admin financials |
| `Query` | contact details, topic, message, status, assignee, notes | optional `User` link | Admin support queue, Client query history |
| `BlogPost` | hero, content blocks/markdown, tags, SEO meta, publish date | authored by `User` | Public blog, Admin CMS |
| `PricingPlan` | tier, price, frequency, features, display order | — | Public pricing page, Admin |
| `Testimonial` | author info, quote, rating, featured flag | optional `User` link | Public site, Admin |
| `Event` | schedule, instructors, participants, assets, join link | related to `Course`/`User` | Client upcoming events, Admin |
| `Notification` | type, message, payload, read status | belongs to `User` | Client topbar, Admin alerts |
| `Document` | owner, storage key/url, type, status | — | Client settings, Admin verification |
| `AuditLog` | entity, action, actor, timestamp, diff | — | Admin compliance |

## 4. Lifecycle Flows
1. **Visitor → Lead**: Website form posts to `/api/queries`; backend validates, stores record, sends admin alert + optional acknowledgement email; dashboards receive notification.
2. **Visitor → Customer**: Pricing/course checkout creates Razorpay order (`/api/payments/create-order`); payment verification persists `Payment`, `Order`, and provisions `User`; confirmation + credential emails sent.
3. **Customer → Client Dashboard**: Authenticated via `/api/auth/login` (JWT); modules consume shared collections (`/api/dashboard/overview`, `/api/courses/my`, `/api/orders`, etc.).
4. **Admin Operations**: Admin dashboard consumes `/api/admin/*` endpoints to manage queries, payments, users, content, and system settings; actions emit events/notifications for other surfaces.

## 5. Admin Dashboard Modules
1. **Authentication & Access Control**
   - Admin login with JWT tokens issued by `/api/auth/login`; tokens embed `role` and `status`.
   - Registration guarded by `ADMIN_REGISTRATION_CODE` to control creation of privileged accounts.
- Protected routes (`/admin/*`) gated via middleware (`authenticate`, `authorize`) with support for granular roles.
   - Track sign-ins (`lastLoginAt`) and account states (`active`, `suspended`, `invited`); surface audit logs for changes.
- Developer-only signup screen (`/signup`) available when `NODE_ENV !== "production"` to bootstrap admin accounts locally; allows selecting between `superadmin` (global access) and `admin` (partner-limited) roles, then calls `/api/auth/register` and logs in.

### Role Definitions
- **Super Admin**: full visibility across all partners, courses, orders, payments, analytics, and settings. Can invite/manage other admins.
- **Partner Admin** (`admin` role): scoped to their own partner account—only sees their courses, enrolled clients, and related financials. Future modules must enforce this scoping in queries and UI filters.
2. **Overview & Analytics**
   - Metrics endpoint `/api/admin/metrics` for revenue, subscriptions, queries, course performance.
   - Visualizations (charts, KPIs) with time-range filters.
3. **Lead & Support Center**
   - Queries grid (filters: status, priority, assignee) with unread badges for super admins and partners.
   - Detail drawer: contact info, enquiry metadata, meeting link, assignment history, timeline of internal notes.
   - Actions: log notes, change status, assign to astrologer, update meeting link, manage notification recipients.
   - Microsoft Graph email notifications: customer acknowledgement + multi-recipient admin alerts, configurable via env.
4. **Payments & Orders**
   - Orders list with Razorpay IDs, amounts, plan/course, status.
   - Detail view for receipts, refunds, webhook logs, resend communications.
   - Exports for accounting.
5. **Customers**
   - User list with filters (plan, activity).
   - Profile view: personal info, documents, orders, courses, notifications, roles.
   - Admin actions: reset password, toggle status, assign roles.
6. **Courses & Catalog**
   - Catalog management (draft/publish, modules, pricing, assets).
   - Media uploads via storage service (S3/Cloudinary).
   - Preview links for public site validation.
7. **Partners & Astrologers**
   - Super admins can create, edit, suspend/activate, and delete partner admin accounts (role `admin`, account type `partner`).
   - Dedicated `/partners` screen (visible only to super admins) lists partner profiles, expertise, pricing, packages, availability notes, contact info, and provides inline management actions.
   - Partners remain limited to viewing their own courses, orders, and enrolled students; super admins retain global visibility.
   - API: `GET /api/partners` (role-aware filtering), `POST /api/partners`, `PUT /api/partners/:id`, `PATCH /api/partners/:id/reset-password`, `DELETE /api/partners/:id`.
8. **Blogs & Content**
   - Blog post lifecycle: draft, schedule, publish, SEO metadata.
   - Rich text/Markdown editor with live preview.
   - Tag/category management.
9. **Pricing Plans**
   - CRUD for weekly/monthly/yearly plans, feature lists, display order.
   - Optional linking to Razorpay product/plan IDs.
10. **Testimonials & Social Proof**
   - Create/approve testimonials, mark featured, attach imagery.
11. **Events & Sessions**
    - Calendar view, scheduling, instructor assignment, attendee list, reminder emails.
12. **Documents & Certificates**
    - Review uploaded documents, approve/reject, track certificates issuance/downloads.
13. **Notifications & Messaging**
    - Compose push notifications, manage email templates, configure channels per user.
14. **Settings & System**
    - Manage admin users, permissions, integration keys, feature flags, maintenance mode, view audit logs.

## 6. API Surface Planning
- Namespace admin endpoints under `/api/admin/*` protected by role middleware.
- Support pagination, sorting, and filtering across list endpoints.
- Provide aggregate endpoints (e.g., `/api/admin/orders/:id` returning payment + user info).
- Document APIs via Swagger/Postman; maintain shared contracts for public site and client dashboard teams.

## 7. Synchronization Across Products
- Admin changes emit events to invalidate caches or revalidate ISR pages on the public site.
- Client dashboard consumes the same datasets; ensure endpoints return consistent shapes.
- Notification service broadcasts updates (e.g., new course available) across dashboards.

## 8. Infrastructure & Operations
- `.env` management for Razorpay keys, SMTP credentials, storage buckets, JWT secrets.
- Background jobs (Agenda/BullMQ) for emails, retries, webhook processing.
- Logging and monitoring (Winston + centralized log aggregation, Sentry for error tracking).
- Security: rate limits, validation, signed URLs for file downloads, password policy, role auditing.
- Testing: unit tests for services, integration tests for flows (query intake, payment capture, content publish), Postman/Newman collections for manual QA.

## 9. Delivery Roadmap
1. **Foundation**: Role-based auth, admin layout shell, metrics endpoint.
2. **Support & Payments**: Queries module, email workflows, orders/payments with Razorpay webhook handling.
3. **Customer & Content**: Users module, course & pricing CRUD, blog/testimonial management.
4. **Enhancements**: Events scheduling, notifications center, document verification, certificates.
5. **Polish & Integrations**: Advanced analytics, exports, audit logs, performance optimizations, documentation updates.

## 10. Documentation Maintenance
- Update this file with every schema change, new endpoint, or workflow decision.
- Mirror relevant sections into public site and client dashboard documentation where impacts occur.
- Keep changelog entries (`/docs/changelog.md`) to inform other teams of updates.


