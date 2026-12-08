import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from '../middleware/auth.js';
import { isValidEmail, isValidNewPassword, normalizeEmail } from '../auth/passwordPolicy.js';
import { PUBLIC_BRANDING_SETTING_KEYS } from '../settings/brandingPolicy.js';
import { uploadBrandingAsset } from '../controllers/brandingController.js';
import { getWebsitePageTemplate } from '../controllers/pageTemplatesController.js';
import { mockAuthStore } from '../mock/mockAuthStore.js';
import {
  HomepageValidationError,
  PublishedPageDraftConflictError,
  homepageStore,
  normalizeContactPage,
  normalizeHomepage,
  normalizePrivacyPolicy,
  normalizePhotosVideos,
  normalizeConsultationPage
} from '../mock/homepageStore.js';

const router = Router();

const isSuperAdmin = (req, res, next) => {
  if (req.user?.role !== 'superadmin') {
    return res.status(403).json({ error: 'Permission denied: Only Super Admin can perform this action.' });
  }
  next();
};

const isAdmin = (req, res, next) => {
  if (!['admin', 'superadmin'].includes(req.user?.role)) {
    return res.status(403).json({ error: 'Permission denied' });
  }
  next();
};

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const PUBLIC_SETTING_KEYS = [
  'contact_phone',
  'whatsapp_number',
  'contact_email',
  'office_address',
  'social_linkedin_url',
  'social_instagram_url',
  'social_facebook_url',
  'social_youtube_url',
  ...PUBLIC_BRANDING_SETTING_KEYS
];
export const selectPublicSettings = (settings) => Object.fromEntries(
  PUBLIC_SETTING_KEYS
    .filter((key) => Object.hasOwn(settings, key))
    .map((key) => [key, settings[key]])
);

router.post('/auth/login', asyncRoute(async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  const user = await mockAuthStore.authenticate(email, password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(user, process.env.CMS_MOCK_JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
}));

router.get('/auth/me', authenticateToken, (req, res) => {
  res.json({ ...req.user, mockMode: true });
});

router.put('/auth/profile', authenticateToken, asyncRoute(async (req, res) => {
  const { name: submittedName, email: submittedEmail, current_password: currentPassword, new_password: newPassword } = req.body || {};
  const name = typeof submittedName === 'string' ? submittedName.trim() : '';
  const email = normalizeEmail(submittedEmail);

  if (req.user?.id !== 'local-admin') {
    return res.status(403).json({ error: 'Profile updates are only available for the local Admin account.' });
  }
  if (!name || name.length > 255 || !isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid name and email address are required.' });
  }
  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    return res.status(400).json({ error: 'Enter your current password to confirm profile changes.' });
  }
  if (newPassword !== undefined && !isValidNewPassword(newPassword)) {
    return res.status(400).json({
      error: 'New password must be at least 12 characters and no more than 72 UTF-8 bytes.'
    });
  }
  if (!await mockAuthStore.authenticate(req.user.email, currentPassword)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  const user = await mockAuthStore.updateAccount({ name, email, newPassword });
  const token = jwt.sign(user, process.env.CMS_MOCK_JWT_SECRET, { expiresIn: '7d' });
  res.json({ message: 'Profile updated successfully', token, user });
}));

router.get('/pages/slug/:slug', asyncRoute(async (req, res) => {
  const page = await homepageStore.getPageBySlug(req.params.slug);
  if (!page || page.status !== 'published') {
    return res.status(404).json({ error: 'Page not found' });
  }
  if (page.slug === 'homepage') {
    try {
      return res.json(normalizeHomepage(page, { requirePublishable: true }));
    } catch (error) {
      return res.status(404).json({ error: 'Page not found' });
    }
  }
  if (page.slug === 'contact-us') {
    try {
      return res.json(normalizeContactPage(page, { requirePublishable: true }));
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }
  }
  if (page.slug === 'privacy-policy') {
    try {
      return res.json(normalizePrivacyPolicy(page, { requirePublishable: true }));
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }
  }
  if (page.slug === 'photos-videos') {
    try {
      return res.json(normalizePhotosVideos(page, { requirePublishable: true }));
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }
  }
  if (page.slug === 'consultation') {
    try {
      return res.json(normalizeConsultationPage(page, { requirePublishable: true }));
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }
  }
  res.json(page);
}));

router.get('/settings/public', asyncRoute(async (_req, res) => {
  const settings = await homepageStore.getSettings();
  res.json(selectPublicSettings(settings));
}));

router.get('/admin/pages', authenticateToken, asyncRoute(async (req, res) => {
  res.json(await homepageStore.listPages({ includeTrash: req.user?.role === 'superadmin' }));
}));

router.get('/admin/pages/templates/:slug', authenticateToken, getWebsitePageTemplate);

router.get('/admin/pages/slug/:slug', authenticateToken, isAdmin, asyncRoute(async (req, res) => {
  const page = await homepageStore.getPageBySlug(req.params.slug, {
    includeTrash: req.user?.role === 'superadmin'
  });
  if (!page) return res.status(404).json({ error: 'Page not found' });
  res.json(page);
}));

router.get('/admin/settings', authenticateToken, asyncRoute(async (_req, res) => {
  res.json(await homepageStore.getSettings({ includeOfficeAddressFields: true }));
}));

router.put('/admin/settings', authenticateToken, asyncRoute(async (req, res, next) => {
  try {
    const settings = await homepageStore.updateSettings(req.body || {});
    res.json({ message: 'Global settings updated successfully', settings });
  } catch (error) {
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}));
router.post('/admin/media/branding', authenticateToken, uploadBrandingAsset);

router.post('/admin/pages', authenticateToken, asyncRoute(async (req, res, next) => {
  try {
    const result = await homepageStore.createPage(req.body);
    res.status(201).json({ message: 'Page created successfully', ...result });
  } catch (error) {
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}));

router.put('/admin/pages/:id', authenticateToken, asyncRoute(async (req, res, next) => {
  try {
    const page = await homepageStore.updatePage(req.params.id, req.body || {});
    if (!page) return res.status(404).json({ error: 'Page not found' });
    res.json({ message: 'Page updated successfully' });
  } catch (error) {
    if (error instanceof PublishedPageDraftConflictError) {
      return res.status(409).json({ error: error.message });
    }
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}));

router.patch('/admin/pages/:id/archive', authenticateToken, asyncRoute(async (req, res) => {
  const archived = await homepageStore.archivePage(req.params.id);
  if (!archived) return res.status(404).json({ error: 'Active page not found' });
  res.json({ message: 'Page moved to Trash.' });
}));

router.patch('/admin/pages/:id/restore', authenticateToken, isSuperAdmin, asyncRoute(async (req, res) => {
  const restored = await homepageStore.restorePage(req.params.id);
  if (!restored) return res.status(404).json({ error: 'Trashed page not found' });
  res.json({ message: 'Page restored.' });
}));

router.delete('/admin/pages/:id', authenticateToken, isSuperAdmin, asyncRoute(async (req, res, next) => {
  try {
    const deleted = await homepageStore.deletePage(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Page not found' });
    res.json({ message: 'Page deleted successfully' });
  } catch (error) {
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
}));

router.post('/admin/homepage/reset', authenticateToken, isSuperAdmin, asyncRoute(async (_req, res) => {
  res.json({
    message: 'Homepage sample content restored successfully',
    page: await homepageStore.resetHomepage()
  });
}));

export const initializeMockApi = () => homepageStore.initialize();
export default router;
