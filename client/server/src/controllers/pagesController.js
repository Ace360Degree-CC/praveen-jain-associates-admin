import pool from '../db/connection.js';
import {
  HomepageValidationError,
  isDedicatedPageSlug,
  normalizeDedicatedPage
} from '../mock/pageContentValidation.js';

// Get all pages (Admin List)
export const getAllPages = async (req, res) => {
  try {
    const includeTrash = req.user?.role === 'superadmin';
    const [pages] = await pool.query(
      `SELECT id, title, slug, status, template, deleted_at, created_at, updated_at
       FROM pages
       ${includeTrash ? '' : 'WHERE deleted_at IS NULL'}
       ORDER BY updated_at DESC`
    );
    res.json(pages);
  } catch (error) {
    console.error('Error fetching pages:', error);
    res.status(500).json({ error: 'Failed to fetch pages' });
  }
};

// Get single page by slug (Frontend dynamic rendering or Admin edit)
export const getPageBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const [pages] = await pool.query(
      `SELECT * FROM pages
       WHERE slug = ? AND status = 'published' AND deleted_at IS NULL`,
      [slug]
    );
    
    if (pages.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }

    const page = pages[0];
    if (typeof page.blocks_json === 'string') {
      try {
        page.blocks_json = JSON.parse(page.blocks_json);
      } catch (error) {
        console.error('Invalid page blocks JSON:', error);
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }

    try {
      return res.json(normalizeDedicatedPage(page, { requirePublishable: true }));
    } catch {
      return res.status(404).json({ error: 'Page not found' });
    }
  } catch (error) {
    console.error('Error fetching page:', error);
    res.status(500).json({ error: 'Failed to fetch page' });
  }
};

export const getAdminPageBySlug = async (req, res) => {
  try {
    if (!['admin', 'superadmin'].includes(req.user?.role)) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const [pages] = await pool.query(
      `SELECT id, title, slug, meta_title, meta_description, status, template,
              blocks_json, created_at, updated_at
       FROM pages
       WHERE slug = ? AND (deleted_at IS NULL OR ? = 'superadmin')
       LIMIT 1`,
      [req.params.slug, req.user.role]
    );
    if (pages.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }

    const page = pages[0];
    if (typeof page.blocks_json === 'string') {
      try {
        page.blocks_json = JSON.parse(page.blocks_json);
      } catch (error) {
        console.error('Invalid page blocks JSON:', error);
        return res.status(500).json({ error: 'Stored page content is invalid' });
      }
    }
    if (!Array.isArray(page.blocks_json)) {
      return res.status(500).json({ error: 'Stored page content is invalid' });
    }

    try {
      return res.json(normalizeDedicatedPage(page, {
        requirePublishable: page.status === 'published'
      }));
    } catch (error) {
      console.error('Admin page content validation failed:', error);
      return res.status(500).json({ error: 'Stored page content is invalid' });
    }
  } catch (error) {
    console.error('Admin page fetch failed:', error);
    return res.status(500).json({ error: 'Failed to load page content' });
  }
};

// Create new page (No-Code Page Creator - Super Admin Only)
export const createPage = async (req, res) => {
  try {
    const { title, slug, meta_title, meta_description, status, template, blocks } = req.body;

    if (!title || !slug) {
      return res.status(400).json({ error: 'Title and Slug are required' });
    }

    const cleanSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-');
    let blocksJson = JSON.stringify(blocks || []);
    let pageTemplate = template || 'builder';
    const pageStatus = status || 'draft';

    if (isDedicatedPageSlug(cleanSlug)) {
      const page = normalizeDedicatedPage({
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: pageStatus,
        template: pageTemplate,
        blocks_json: blocks || []
      }, { requirePublishable: pageStatus === 'published' });
      blocksJson = JSON.stringify(page.blocks_json);
      pageTemplate = page.template;
    }

    const [result] = await pool.query(
      `INSERT INTO pages (title, slug, meta_title, meta_description, status, template, blocks_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        cleanSlug,
        meta_title || title,
        meta_description || '',
        pageStatus,
        pageTemplate,
        blocksJson
      ]
    );

    res.status(201).json({
      message: 'Page created successfully',
      id: result.insertId,
      slug: cleanSlug
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'A page with this URL slug already exists.' });
    }
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error creating page:', error);
    res.status(500).json({ error: 'Failed to create page' });
  }
};

// Update existing page
export const updatePage = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, slug, meta_title, meta_description, status, template, blocks } = req.body;

    const [existing] = await pool.query(
      'SELECT * FROM pages WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }
    const existingPage = existing[0];
    const dedicatedPage = isDedicatedPageSlug(existingPage.slug);

    if (dedicatedPage && status !== undefined && !['draft', 'published'].includes(status)) {
      return res.status(400).json({ error: 'Page status must be draft or published.' });
    }
    if (dedicatedPage && existingPage.status === 'published' && status !== 'published') {
      return res.status(409).json({
        error: 'Published page updates require an explicit publish or separate draft storage.'
      });
    }

    const cleanSlug = slug ? slug.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-') : undefined;
    if (dedicatedPage && slug !== undefined && slug !== existingPage.slug) {
      return res.status(400).json({ error: `The reserved ${existingPage.slug} slug cannot be changed.` });
    }
    if (cleanSlug && isDedicatedPageSlug(cleanSlug) && cleanSlug !== existingPage.slug) {
      return res.status(400).json({ error: `The reserved ${cleanSlug} slug cannot be reassigned.` });
    }

    const updates = new Map();
    if (title !== undefined) updates.set('title', title);
    if (!dedicatedPage && cleanSlug !== undefined) updates.set('slug', cleanSlug);
    if (meta_title !== undefined) updates.set('meta_title', meta_title);
    if (meta_description !== undefined) updates.set('meta_description', meta_description);
    if (status !== undefined) updates.set('status', status);
    if (template !== undefined) updates.set('template', template);
    if (blocks !== undefined && blocks !== null) updates.set('blocks_json', JSON.stringify(blocks));

    if (updates.size === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    if (dedicatedPage) {
      let existingBlocks = existingPage.blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch (error) {
          console.error('Invalid page blocks JSON:', error);
          return res.status(500).json({ error: 'Stored page content is invalid' });
        }
      }

      const page = normalizeDedicatedPage({
        ...existingPage,
        title: title === undefined ? existingPage.title : title,
        slug: existingPage.slug,
        meta_title: meta_title === undefined ? existingPage.meta_title : meta_title,
        meta_description: meta_description === undefined ? existingPage.meta_description : meta_description,
        status: status === undefined ? existingPage.status : status,
        template: existingPage.slug,
        blocks_json: blocks === undefined ? existingBlocks : blocks
      }, { requirePublishable: (status === undefined ? existingPage.status : status) === 'published' });
      updates.set('template', page.template);
      updates.set('blocks_json', JSON.stringify(page.blocks_json));
    }

    const setClauses = [...updates.keys()].map((column) => `${column} = ?`);
    await pool.query(
      `UPDATE pages SET ${setClauses.join(', ')} WHERE id = ?`,
      [...updates.values(), id]
    );

    return res.json({ message: 'Page updated successfully' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Another page is already using this URL slug.' });
    }
    if (error instanceof HomepageValidationError) {
      return res.status(400).json({ error: error.message });
    }
    console.error('Error updating page:', error);
    res.status(500).json({ error: 'Failed to update page' });
  }
};

// Delete page (Super Admin Only)
export const deletePage = async (req, res) => {
  try {
    if (req.user?.role !== 'superadmin') {
      return res.status(403).json({ error: 'Permission denied: Only Super Admin can delete pages.' });
    }

    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM pages WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }
    res.json({ message: 'Page deleted successfully' });
  } catch (error) {
    console.error('Error deleting page:', error);
    res.status(500).json({ error: 'Failed to delete page' });
  }
};

export const archivePage = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE pages SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL',
      [req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Active page not found' });
    return res.json({ message: 'Page moved to Trash.' });
  } catch (error) {
    console.error('Error moving page to trash:', error);
    return res.status(500).json({ error: 'Failed to move page to Trash.' });
  }
};

export const restorePage = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE pages SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL',
      [req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Trashed page not found' });
    return res.json({ message: 'Page restored.' });
  } catch (error) {
    console.error('Error restoring page:', error);
    return res.status(500).json({ error: 'Failed to restore page.' });
  }
};
