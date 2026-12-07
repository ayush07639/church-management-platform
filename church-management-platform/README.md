# GracePoint — Church Management Platform

A responsive, frontend-only church administration demo built with **HTML5, CSS3, and Vanilla JavaScript**. No framework, backend, package installation, or build step is required.

## Project structure

```text
church-management-platform/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Run the application

1. Download or extract the project folder.
2. Open `index.html` directly in a modern browser (Chrome, Edge, Firefox, or Safari).
3. Use the sidebar to move between Dashboard, Members, Add Member, Registrations, Requests, Events & Activities, Attendance, Notifications, Reports, and Settings.
4. Add, edit, approve, search, filter, or delete sample records to try the interactions.

The app loads with realistic sample data the first time. Changes persist in the same browser through `localStorage`.

## Features

- Responsive dashboard with derived statistics and Canvas charts.
- Member directory with add, view, edit, delete, search, and status filtering.
- Registration workflow with approval and rejection actions.
- Request tracking with categories and statuses.
- Event creation and editing, participant lists, event registration, and attendance records.
- Notification dropdown, unread counts, and mark-as-read actions.
- Reports with CSV exports and a JSON backup export.
- Dark mode, collapsible sidebar, confirmation dialogs, and toast feedback.
- Basic input validation, duplicate checks, semantic controls, and accessible dialog labels.

## Data and privacy limitations

**LocalStorage is suitable for a demonstration, prototype, or single-browser test—not as a secure, shared database for real church operations.** Data stays in the browser profile on the current device and is not automatically synchronized with other administrators. It is not encrypted by this app, and anyone with access to the same browser profile may be able to inspect it. Browser data can also be cleared.

For production use, use a secure backend and database, authentication, role-based permissions, server-side validation, encrypted transport, backups, audit logs, and a privacy policy. Do not store sensitive pastoral, financial, health, or safeguarding information in this demo.

## Notes

- The application uses only local assets and browser APIs. The stylesheet imports Google Fonts for typography; if offline use is required, remove the `@import` line at the top of `style.css` and system fonts will be used.
- To reset the local sample dataset, open **Settings → Reset sample data**.
- Use **Settings → Export backup (JSON)** or **Reports → Export** to download records before clearing browser data.
