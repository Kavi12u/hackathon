# GreenPulse — UI Spec

Reflects the current backend implementation (`server/src/routes/*`, API base `/api/v1`).

## Global

- **Layout** (`src/components/Layout.jsx`): top nav with links — Map, Feed, Dashboard (org only), Admin (admin only). Notification bell polls `GET /notifications` every 30s, shows unread badge; click marks read via `PATCH /notifications/:id/read` and navigates to `notification.link`.
- **Auth state**: JWT stored in `localStorage.token`, axios interceptor attaches `Authorization: Bearer <token>` to every request. 401 responses clear token. User object cached in `localStorage.user`.
- **Reactions**: emoji set `like 👍 / celebrate 🎉 / insightful 💡` on posts and comments via `POST /posts/:id/react` and `POST /comments/:id/react`. Toggling same type removes it.
- **Uploads**: images posted as multipart `files[]` (max 4) to `POST /uploads`; jpg/png/webp only, ≤5MB each. Returned URLs rendered from `/uploads/...`.

## Pages

### `/` — Map Home (`HomeMap.jsx`)
- Leaflet map (OpenStreetMap tiles), green pin markers for events.
- Filters: status select (upcoming/ongoing/completed → query param `status`), "Nearby me" button uses browser geolocation, radius slider 1–50 km.
- Query: `GET /events?status=...&lat=...&lng=...&radius=...`.
- Marker popup: title, date, filled quota, link to event detail.
- Below map: event cards (title, org name, description excerpt, date, participant count/quota).

### `/events/:id` — Event Detail (`EventDetail.jsx`)
- Header: title, org name, target date, status. Volunteer sees Join / Leave button when status is `upcoming` (`POST /events/:id/join`, `DELETE /events/:id/leave`). Button disabled + "Full" when quota reached.
- Quota progress bar: participants/quota percentage.
- Three tabs:
  - **About**: description + static map of pinned location.
  - **Discussion**: event thread — `GET/POST /events/:id/comments`, one-level replies (reply sets `parentId`), reactions per comment.
  - **Progress**: visible after joining. Form: note text, metric number (hours or items per event's `metricType`), photo upload → `POST /events/:id/progress`.

### `/create-event` — Create Event (`CreateEvent.jsx`)
- Org-only; blocked unless `orgInfo.approvalStatus === 'approved'` (shows pending/rejected notice otherwise).
- Form: title, description, datetime-local target date, quota number, tags (comma separated), metricType select (hours/items), address text.
- Location: click-to-pin Leaflet map component (`onPick`) capturing `{lat, lng}` — required before submit.
- Submits `POST /events`.

### `/feed` — Community Feed (`Feed.jsx`)
- Composer (logged in): caption, optional linked event (dropdown of events the user joined), photo upload (≤4) → `POST /posts`.
- Post cards: author name, timestamp, linked-event chip linking to event page, photos grid, reaction bar.
- Newest first from `GET /posts`.

### `/profile` — Profile (`Profile.jsx`)
- Stats cards computed client-side from `GET /events` + `GET /posts`: events joined, completed participations, posts shared.
- My Events list with per-event participation status badge (joined/in_progress/completed).
- My Posts list with reaction counts.

### `/org` — Organization Dashboard (`OrgDashboard.jsx`)
- Org-role gated. Pending/unapproved orgs see yellow approval-status banner; Create Event button still links but page blocks unapproved.
- Table of own events (filtered by `createdBy === user.id`): title, date, status, volunteers count, Manage action.
- Manage modal: `GET /events/:id/progress` entries — participant name, note, photos, metric value; Verify button → `PATCH /events/participations/:eventId/:userId/status {status:'completed'}` (marks entry verified server-side).

### `/admin` — Admin Panel (`AdminPanel.jsx`)
- Admin-role gated. Sections:
  - **Pending Org Approvals**: `GET /admin/orgs/pending`; Approve / Reject buttons.
  - **Users**: list with role badge; Suspend/Unsuspend toggle.
  - **Moderate Events**: all events with Delete.

### `/login` & `/register`
- Login: email/password → `POST /auth/login`.
- Register: role toggle (Volunteer / Organization). Org adds orgName, orgType select (Forestry Dept / City Committee / NGO / Other), description → `POST /auth/register`. Note shown that orgs need admin approval before creating events.

## Role → Page Access Matrix

| Page | Visitor | Volunteer | Org (pending) | Org (approved) | Admin |
|---|---|---|---|---|---|
| Map Home | view | view | view | view | view |
| Event Detail | view+discussion read | join/post/progress | view | view | view |
| Create Event | — | — | blocked banner | full | n/a |
| Feed | read | post/react | post/react | post/react | post/react |
| Profile | — | stats | stats | stats | stats |
| Org Dashboard | — | — | banner only | manage/verify | n/a |
| Admin Panel | — | — | — | — | full |
