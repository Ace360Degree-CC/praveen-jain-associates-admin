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

## Related Repository

**Main Website:** `praveen-jain-associates-website`

The admin panel provides the CMS API consumed by the main public website.

## Purpose

This repository contains the administration frontend and backend. It is the central application for managing website content and related CMS operations.
