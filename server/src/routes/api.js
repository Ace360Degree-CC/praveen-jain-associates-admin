import express from 'express';
import { login, getMe, updateProfile } from '../controllers/authController.js';
import { getAllPages, getPageBySlug, getAdminPageBySlug, createPage, updatePage, deletePage, archivePage, restorePage } from '../controllers/pagesController.js';
import { submitEnquiry, getAllEnquiries, updateEnquiryStatus, deleteEnquiry } from '../controllers/enquiriesController.js';
import { getAllBlogs, getAdminBlogById, getPublicBlogs, getBlogBySlug, createBlog, updateBlog, deleteBlog, archiveBlog, restoreBlog } from '../controllers/blogsController.js';
import { getNavigation, updateNavigation } from '../controllers/navigationController.js';
import { getSettings, getPublicSettings, updateSettings } from '../controllers/settingsController.js';
import { uploadBrandingAsset } from '../controllers/brandingController.js';
import { getWebsitePageTemplate } from '../controllers/pageTemplatesController.js';
import { authenticateToken, requireSuperAdmin } from '../middleware/auth.js';

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/login', login);
router.get('/auth/me', authenticateToken, getMe);
router.put('/auth/profile', authenticateToken, updateProfile);
router.put('/admin/profile', authenticateToken, updateProfile);

// --- Public Form Endpoint ---
router.post('/enquiries', submitEnquiry);

// --- Public Dynamic Page Fetch ---
router.get('/pages/slug/:slug', getPageBySlug);
router.get('/blogs/slug/:slug', getBlogBySlug);
router.get('/blogs/public', getPublicBlogs);
router.get('/navigation/:key', getNavigation);
router.get('/settings/public', getPublicSettings);

// --- Protected Admin Routes ---

// Page Builder CRUD
router.get('/admin/pages', authenticateToken, getAllPages);
router.get('/admin/pages/templates/:slug', authenticateToken, getWebsitePageTemplate);
router.get('/admin/pages/slug/:slug', authenticateToken, getAdminPageBySlug);
router.post('/admin/pages', authenticateToken, createPage);
router.put('/admin/pages/:id', authenticateToken, updatePage);
router.patch('/admin/pages/:id/archive', authenticateToken, archivePage);
router.patch('/admin/pages/:id/restore', authenticateToken, requireSuperAdmin, restorePage);
router.delete('/admin/pages/:id', authenticateToken, requireSuperAdmin, deletePage);

// Enquiries / Leads Management
router.get('/admin/enquiries', authenticateToken, getAllEnquiries);
router.patch('/admin/enquiries/:id/status', authenticateToken, updateEnquiryStatus);
router.delete('/admin/enquiries/:id', authenticateToken, requireSuperAdmin, deleteEnquiry);

// Blog Management
router.get('/admin/blogs', authenticateToken, getAllBlogs);
router.get('/admin/blogs/:id', authenticateToken, getAdminBlogById);
router.post('/admin/blogs', authenticateToken, createBlog);
router.put('/admin/blogs/:id', authenticateToken, updateBlog);
router.patch('/admin/blogs/:id/archive', authenticateToken, archiveBlog);
router.patch('/admin/blogs/:id/restore', authenticateToken, requireSuperAdmin, restoreBlog);
router.delete('/admin/blogs/:id', authenticateToken, requireSuperAdmin, deleteBlog);

// Navigation & Settings
router.put('/admin/navigation/:key', authenticateToken, updateNavigation);
router.get('/admin/settings', authenticateToken, getSettings);
router.put('/admin/settings', authenticateToken, updateSettings);
router.post('/admin/media/branding', authenticateToken, uploadBrandingAsset);

export default router;
