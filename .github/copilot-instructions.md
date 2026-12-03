# Existing System Preservation and CMS Development Rules

## 1. Core Development Principle

This is an enhancement of an existing application, NOT a rebuild.

Always inspect the existing implementation before making changes.

Preserve the existing architecture, functionality, database structures, API contracts, routes, component structures and visual design.

Do not replace existing functionality simply because a new implementation seems easier.

## 2. Existing Database and Data Structure Preservation

Before changing any database-related code:

- Inspect existing table definitions.
- Preserve existing table names.
- Preserve existing column names.
- Preserve existing JSON keys.
- Preserve existing relationships.
- Preserve existing data formats.
- Reuse existing tables and columns whenever possible.

Never rename, remove or change the meaning of existing keys without explicit approval.

If new fields are required:
- Prefer backward-compatible optional fields.
- Provide appropriate defaults.
- Document any required schema changes.
- Obtain approval before implementing database migrations.

Never execute migrations, seeds or initialization scripts without approval.

## 3. API Compatibility

Before modifying an API:

- Inspect its current route.
- Inspect its controller.
- Inspect its request structure.
- Inspect its response structure.
- Identify all existing frontend consumers.

Preserve existing endpoint URLs and field names wherever possible.

If the new CMS requires a different structure, introduce a compatibility adapter.

Do not break existing API consumers.

## 4. Frontend Compatibility

Preserve:
- Existing URLs and routes.
- Existing component behavior.
- Existing CSS and responsive layouts.
- Existing navigation.
- Existing forms and validations.
- Existing SEO metadata.
- Existing integrations.

Extend existing components instead of unnecessarily replacing them.

## 5. CMS Module Development

Develop one module at a time.

For each module:

1. Inspect the existing implementation.
2. Document existing files and data structures.
3. Identify existing keys and API contracts.
4. Identify missing functionality.
5. Prepare an implementation plan.
6. Wait for approval.
7. Implement only the approved module.
8. Test Admin and Website integration.
9. Verify existing functionality still works.
10. Document all changes.

Do not start the next module until the current module has been reviewed.

## 6. Shared Mock Development

Local mock mode must follow the same data contract as the real API.

Admin and Website must use the same mock content source.

Mock mode must be explicitly enabled for local development.

Never silently replace real API responses with mock data.

Never use browser localStorage as production persistence.

## 7. Website Static Fallback

When a CMS-managed page is available and published:
- Render CMS content.

When no published CMS page is available:
- Preserve and display the existing static page.

When a page is draft:
- Never expose draft content publicly.
- Use the approved static fallback where applicable.

Preserve existing SEO and page URLs.

## 8. Security

Preserve existing authentication and authorization.

Never bypass JWT authentication to make an interface work.

Never expose secrets or database credentials.

Public APIs must not expose unpublished content or private settings.

## 9. Scope Control

Do not refactor unrelated modules.

Do not remove existing code without approval.

Do not change deployment configuration.

Do not commit, push, merge or switch branches.

Do not install new dependencies without approval.

## 10. Completion Report

For every module, report:

- Files inspected.
- Files changed.
- Existing keys preserved.
- New keys introduced.
- Existing APIs reused.
- New APIs introduced.
- Database changes required.
- Mock tests performed.
- Admin tests performed.
- Website tests performed.
- Existing functionality verified.
- Outstanding issues.
