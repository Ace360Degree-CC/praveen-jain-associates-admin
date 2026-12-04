# Praveen Jain & Associates – Admin Panel

The central content management and administration application for the Praveen Jain & Associates website.

This application allows authorized administrators to manage website content, pages, blogs, navigation menus, settings, and client enquiries.

## Key Features

- Admin authentication and dashboard
- Dynamic website page management
- Page builder and content block management
- Blog management
- Client enquiry management
- Navigation menu management
- Global website settings

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite

**Backend**
- Node.js
- Express.js
- MySQL

## Project Structure

```text
pjaa-admin/
├── client/                 # Admin frontend
│   └── src/
│       ├── components/
│       ├── pages/
│       └── api/
│
├── server/                 # Backend application
│   └── src/
│       ├── controllers/
│       ├── routes/
│       ├── middleware/
│       └── db/
│
├── api/                    # Deployment API entry point
└── vercel.json
```

## Database

The backend uses MySQL to store application data, including:

- Users
- Website pages
- Blogs
- Enquiries
- Navigation menus
- Global settings

### Existing cPanel database deployment

The current CMS is compatible with the existing `praveenj_mainadmin` database. It must contain the `users`, `pages`, `enquiries`, `blogs`, `navigation_menus`, and `global_settings` tables with the columns used by this API. JSON content columns may be MySQL `JSON` or text columns containing valid JSON; the API handles both formats.

Database mode now fails during startup if the database settings are missing, `DB_NAME` is not `praveenj_mainadmin`, the connection is unavailable, or required CMS columns are absent. The health endpoint returns HTTP 503 when the configured database becomes unavailable. No schema initialization or migration is required for the supplied schema.
Both Vercel API entry points in this repository apply these checks.

For the deployed Admin API, configure these server-side environment variables in the hosting project:

```dotenv
CMS_MOCK_MODE=false
DB_HOST=<reachable-cPanel-MySQL-host>
DB_PORT=3306
DB_USER=<least-privilege-cPanel-database-user>
DB_PASSWORD=<database-password>
DB_NAME=praveenj_mainadmin
JWT_SECRET=<unique-random-secret-at-least-32-bytes>
```

For Vercel, `DB_HOST` must be a reachable cPanel MySQL hostname, not `localhost`; cPanel remote MySQL access and any required network allowlisting must also be configured. Keep database credentials only in the backend deployment environment. Do not run `npm run db:init` against this existing database.

Local development should continue using `CMS_MOCK_MODE=true`; do not point local applications at production MySQL.

## Related Repository

**Main Website:** `praveen-jain-associates-website`

The admin panel provides the CMS API consumed by the main public website.

## Purpose

This repository contains the administration frontend and backend. It is the central application for managing website content and related CMS operations.

## Homepage CMS and Local Mock Mode

The Pages screen includes dedicated Homepage, Contact Us, Privacy Policy, Photos & Videos, and Consultation editors. These use the existing `pages` contract (`title`, `slug`, `meta_title`, `meta_description`, `status`, `template`, and `blocks_json`); no database migration is required. The Consultation editor manages all content on the `/consultation` hub while preserving its existing layout, callback form workflow, and fixed service-detail destinations; those detail pages remain code-managed. Photos & Videos items use hosted image URLs, YouTube/Vimeo embed URLs, or direct MP4/WebM/OGG URLs; the editor does not upload files. The `homepage`, `contact-us`, `privacy-policy`, `photos-videos`, and `consultation` slugs are reserved. The local mock store initializes Contact Us, Privacy Policy, Photos & Videos, and Consultation as drafts, so publishing those pages requires an Admin action; the homepage sample remains published.

Contact phone, WhatsApp number, email, office address, and social links are managed from Global Site Settings. Existing contact values continue to use `contact_phone`, `whatsapp_number`, `contact_email`, and `office_address`; social profiles use `social_linkedin_url`, `social_instagram_url`, `social_facebook_url`, and `social_youtube_url`. The Admin WhatsApp number controls the Website's floating button and WhatsApp links, while preserving any page-specific prefilled message. Social URLs are restricted to HTTPS profiles on their matching platform domains and are returned by the public settings API. The office address editor exposes business name, address lines, locality, city, state, PIN/postal code, and country, while storing them in the existing `office_address` setting and returning a formatted multiline string to public consumers. These settings reuse the existing `global_settings` key-value table; no database schema change is required. Map embed/directions, working hours, page copy, and SEO remain in the Contact Us page record. The Website uses its existing static Contact Us and Footer values whenever public settings are missing or invalid.

### Website Branding

Global Site Settings can manage the public site name, header and footer logo images, favicon, desktop/mobile logo display sizes, and social media profile links. Branding and social values are stored as keys in the existing `global_settings` table; no database schema migration is required. The Website loads only approved public contact, branding, and social-link keys from `/settings/public`; empty social profiles are omitted from the footer.

Logo images can be entered as existing HTTPS URLs or uploaded through the authenticated Admin branding upload endpoint. Uploads accept PNG, JPEG, WebP, or ICO images up to 2 MB. To enable uploads, configure these variables in the backend environment (locally in the ignored `server/.env`, or in the deployment platform's server-side environment settings):

```dotenv
CMS_CPANEL_API_URL=https://your-cpanel-host:2083
CMS_CPANEL_USERNAME=your-cpanel-account
CMS_CPANEL_API_TOKEN=your-cpanel-api-token
CMS_CPANEL_UPLOAD_DIRECTORY=public_html/assets/branding
CMS_CPANEL_PUBLIC_BASE_URL=https://www.example.com/assets/branding
```

Create a restricted cPanel API token for the account that owns the target directory. The API URL must use HTTPS. The upload directory is relative to the cPanel account's home directory, and the public base URL must map to that directory. Keep the token exclusively in the backend environment; never put it in frontend variables, source files, or commit it. If upload settings are absent, the Admin returns an explicit service-unavailable error and administrators can still use an existing hosted HTTPS image URL. The server generates unique filenames and does not delete older assets when a logo is replaced.

For local development without MySQL, configure the root `server/.env` file (ignored by Git) with:

```dotenv
CMS_MOCK_MODE=true
CMS_MOCK_ADMIN_EMAIL=your-local-admin-email
CMS_MOCK_ADMIN_PASSWORD=your-local-admin-password
CMS_MOCK_JWT_SECRET=a-local-secret-of-at-least-32-characters
```

The mock server refuses to run in production or on Vercel. It does not import the MySQL-backed routes. The local login uses the configured email and password and issues a JWT signed with `CMS_MOCK_JWT_SECRET`; protected Admin endpoints still require that bearer token. The CMS content file contains no credentials. After a mock Profile update, a separate ignored `server/local-data/mock-admin-auth.json` stores the account details and bcrypt password hash (not the plaintext password) with owner-only file permissions. It overrides the initial `.env` login after restart. For local recovery, set a new `CMS_MOCK_ADMIN_EMAIL` and `CMS_MOCK_ADMIN_PASSWORD`, remove only that account file, then restart the mock server.

Database mode now requires the current password for Profile changes. New passwords must contain at least 12 characters and be no more than 72 UTF-8 bytes; the API hashes them with bcrypt. There is no email-based password-reset flow, so a forgotten database password requires recovery by an authorized database operator. New database installations no longer receive shared hard-coded Admin passwords. Configure `CMS_INITIAL_SUPERADMIN_EMAIL` and `CMS_INITIAL_SUPERADMIN_PASSWORD` before `npm run db:init` to create the first account; the password must meet the same policy. Existing accounts are not overwritten by database initialization, so existing databases may still contain accounts created with the former default passwords; rotate those before exposing the Admin publicly. Production database mode requires a unique, non-placeholder `JWT_SECRET` of at least 32 bytes. Generate it securely and keep it outside source control.

Mock page content and global settings are persisted in the ignored `server/local-data/cms-data.json` file. The store initializes sample Homepage and draft Contact Us, Privacy Policy, Photos & Videos, and Consultation records only when those slugs do not already exist, and preserves other page records. Restoring the Homepage sample replaces only the homepage record.

### Admin roles and content deletion

Regular Admins can manage and hide/unpublish pages and blog posts. They can archive leads, which removes them from the regular Admin lead list without deleting the data. Super Admins can view and restore archived leads and are the only role allowed to permanently delete page, blog, or lead records. Reserved CMS pages (Homepage, Contact Us, Privacy Policy, Photos & Videos, and Consultation) cannot be permanently deleted. These restrictions are enforced by the API as well as the Admin interface.

### Homepage API

All paths below are relative to `/api`.

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /admin/pages/slug/homepage` | Admin JWT | Returns the homepage page record, including drafts, for editing. |
| `PUT /admin/pages/:id` | Admin JWT | Updates the existing page record; use `slug: "homepage"` and `blocks` for homepage changes. `status` may be `draft` or `published`. |
| `POST /admin/pages` | Super Admin JWT | Creates a page using the existing page request shape; used to initialize a homepage when one does not exist in database mode. |
| `POST /admin/homepage/reset` | Super Admin JWT; local mock mode only | Restores sample homepage content without changing other stored pages. No request body is required. |
| `GET /pages/slug/homepage` | Public | Returns a valid published homepage only. Draft, missing, or invalid homepage content returns `404`. |
| `GET /admin/pages/slug/contact-us` | Admin JWT | Returns the Contact Us page record, including drafts, for editing. |
| `GET /pages/slug/contact-us` | Public | Returns a valid published Contact Us page only. Draft, missing, or invalid content returns `404`. |
| `GET /admin/pages/slug/consultation` | Admin JWT | Returns the Consultation hub page record, including drafts, for editing. |
| `GET /pages/slug/consultation` | Public | Returns a valid published Consultation hub page only. Draft, missing, or invalid content returns `404`. |
| `GET /admin/settings` / `PUT /admin/settings` | Admin JWT | Reads or updates existing Global Site Settings keys. |
| `GET /settings/public` | Public | Returns contact details, approved HTTPS social profile URLs, and approved branding keys (site name, logo/favicon URLs, and display dimensions); protected or unrelated settings are not included. |

Homepage create/update requests use the existing page fields:

```json
{
  "title": "Homepage",
  "slug": "homepage",
  "meta_title": "Page title for search engines",
  "meta_description": "Page description for search engines",
  "status": "draft",
  "template": "homepage",
  "blocks": [
    {
      "id": "hero",
      "type": "hero",
      "data": {},
      "visibility": true,
      "order": 0
    }
  ]
}
```

Page updates retain the existing response `{ "message": "Page updated successfully" }`. The reset response is `{ "message": "Homepage sample content restored successfully", "page": <page record> }`. Public and Admin page records retain the existing database field names; the public route never returns a draft.
