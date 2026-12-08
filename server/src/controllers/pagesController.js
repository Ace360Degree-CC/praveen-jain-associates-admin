import pool from '../db/connection.js';
import {
  HomepageValidationError,
  normalizeContactPage,
  normalizeHomepage,
  normalizePrivacyPolicy,
  normalizePhotosVideos,
  normalizeConsultationPage
} from '../mock/homepageStore.js';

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
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }

    if (page.slug === 'homepage') {
      try {
        return res.json(normalizeHomepage(page, { requirePublishable: true }));
      } catch {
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

    const { slug } = req.params;
    const [pages] = await pool.query(
      `SELECT * FROM pages
       WHERE slug = ? AND (deleted_at IS NULL OR ? = 'superadmin')`,
      [slug, req.user?.role || 'admin']
    );
    if (pages.length === 0) {
      return res.status(404).json({ error: 'Page not found' });
    }

    const page = pages[0];
    if (typeof page.blocks_json === 'string') {
      try {
        page.blocks_json = JSON.parse(page.blocks_json);
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    if (page.slug === 'homepage') {
      try {
        return res.json(normalizeHomepage(page, { requirePublishable: page.status === 'published' }));
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    if (page.slug === 'contact-us') {
      try {
        return res.json(normalizeContactPage(page, { requirePublishable: page.status === 'published' }));
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    if (page.slug === 'privacy-policy') {
      try {
        return res.json(normalizePrivacyPolicy(page, { requirePublishable: page.status === 'published' }));
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    if (page.slug === 'photos-videos') {
      try {
        return res.json(normalizePhotosVideos(page, { requirePublishable: page.status === 'published' }));
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    if (page.slug === 'consultation') {
      try {
        return res.json(normalizeConsultationPage(page, { requirePublishable: page.status === 'published' }));
      } catch {
        return res.status(500).json({ error: 'Page content is invalid' });
      }
    }
    res.json(page);
  } catch (error) {
    console.error('Error fetching admin page:', error);
    res.status(500).json({ error: 'Failed to fetch page' });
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
    if (cleanSlug === 'homepage') {
      const homepage = normalizeHomepage({
        id: 'database-homepage',
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: status || 'draft',
        template: 'homepage',
        blocks_json: blocks || []
      }, { requirePublishable: (status || 'draft') === 'published' });
      blocksJson = JSON.stringify(homepage.blocks_json);
      pageTemplate = 'homepage';
    } else if (cleanSlug === 'contact-us') {
      const contactPage = normalizeContactPage({
        id: 'database-contact-us',
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: status || 'draft',
        template: 'contact-us',
        blocks_json: blocks || []
      }, { requirePublishable: (status || 'draft') === 'published' });
      blocksJson = JSON.stringify(contactPage.blocks_json);
      pageTemplate = 'contact-us';
    } else if (cleanSlug === 'privacy-policy') {
      const privacyPolicy = normalizePrivacyPolicy({
        id: 'database-privacy-policy',
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: status || 'draft',
        template: 'privacy-policy',
        blocks_json: blocks || []
      }, { requirePublishable: (status || 'draft') === 'published' });
      blocksJson = JSON.stringify(privacyPolicy.blocks_json);
      pageTemplate = 'privacy-policy';
    } else if (cleanSlug === 'photos-videos') {
      const photosVideos = normalizePhotosVideos({
        id: 'database-photos-videos',
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: status || 'draft',
        template: 'photos-videos',
        blocks_json: blocks || []
      }, { requirePublishable: (status || 'draft') === 'published' });
      blocksJson = JSON.stringify(photosVideos.blocks_json);
      pageTemplate = 'photos-videos';
    } else if (cleanSlug === 'consultation') {
      const consultationPage = normalizeConsultationPage({
        id: 'database-consultation',
        title,
        slug: cleanSlug,
        meta_title: meta_title || title,
        meta_description: meta_description || '',
        status: status || 'draft',
        template: 'consultation',
        blocks_json: blocks || []
      }, { requirePublishable: (status || 'draft') === 'published' });
      blocksJson = JSON.stringify(consultationPage.blocks_json);
      pageTemplate = 'consultation';
    }

    const [result] = await pool.query(
      `INSERT INTO pages (title, slug, meta_title, meta_description, status, template, blocks_json) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        cleanSlug,
        meta_title || title,
        meta_description || '',
        status || 'draft',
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
    if (['homepage', 'contact-us', 'privacy-policy', 'photos-videos', 'consultation'].includes(existing[0].slug) &&
      status !== 'published' &&
      existing[0].status === 'published') {
      return res.status(409).json({
        error: 'Published page updates require an explicit publish or separate draft storage.'
      });
    }
    if (existing[0].slug === 'homepage' && req.body.slug !== undefined && req.body.slug !== 'homepage') {
      return res.status(400).json({ error: 'The reserved homepage slug cannot be changed.' });
    }
    if (existing[0].slug === 'contact-us' && req.body.slug !== undefined && req.body.slug !== 'contact-us') {
      return res.status(400).json({ error: 'The reserved contact-us slug cannot be changed.' });
    }
    if (existing[0].slug === 'privacy-policy' && req.body.slug !== undefined && req.body.slug !== 'privacy-policy') {
      return res.status(400).json({ error: 'The reserved privacy-policy slug cannot be changed.' });
    }
    if (existing[0].slug === 'photos-videos' && req.body.slug !== undefined && req.body.slug !== 'photos-videos') {
      return res.status(400).json({ error: 'The reserved photos-videos slug cannot be changed.' });
    }
    if (existing[0].slug === 'consultation' && req.body.slug !== undefined && req.body.slug !== 'consultation') {
      return res.status(400).json({ error: 'The reserved consultation slug cannot be changed.' });
    }

    const cleanSlug = slug ? slug.toLowerCase().trim().replace(/[^a-z0-9-/]/g, '-').replace(/-+/g, '-') : undefined;
    if (existing[0].slug !== 'contact-us' && cleanSlug === 'contact-us') {
      return res.status(400).json({ error: 'The reserved contact-us slug cannot be reassigned.' });
    }
    if (existing[0].slug !== 'privacy-policy' && cleanSlug === 'privacy-policy') {
      return res.status(400).json({ error: 'The reserved privacy-policy slug cannot be reassigned.' });
    }
    if (existing[0].slug !== 'photos-videos' && cleanSlug === 'photos-videos') {
      return res.status(400).json({ error: 'The reserved photos-videos slug cannot be reassigned.' });
    }
    if (existing[0].slug !== 'consultation' && cleanSlug === 'consultation') {
      return res.status(400).json({ error: 'The reserved consultation slug cannot be reassigned.' });
    }
    let blocksJson = blocks !== undefined ? JSON.stringify(blocks) : undefined;

    if (existing[0].slug === 'homepage') {
      let existingBlocks = existing[0].blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch {
          return res.status(500).json({ error: 'Page content is invalid' });
        }
      }
      const homepage = normalizeHomepage({
        ...existing[0],
        ...req.body,
        slug: 'homepage',
        status: status ?? existing[0].status,
        meta_title: meta_title ?? existing[0].meta_title,
        meta_description: meta_description ?? existing[0].meta_description,
        blocks_json: blocks ?? existingBlocks
      }, { requirePublishable: (status ?? existing[0].status) === 'published' });
      blocksJson = JSON.stringify(homepage.blocks_json);
    } else if (existing[0].slug === 'contact-us') {
      let existingBlocks = existing[0].blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch {
          return res.status(500).json({ error: 'Page content is invalid' });
        }
      }
      const contactPage = normalizeContactPage({
        ...existing[0],
        ...req.body,
        slug: 'contact-us',
        status: status ?? existing[0].status,
        meta_title: meta_title ?? existing[0].meta_title,
        meta_description: meta_description ?? existing[0].meta_description,
        blocks_json: blocks ?? existingBlocks
      }, { requirePublishable: (status ?? existing[0].status) === 'published' });
      blocksJson = JSON.stringify(contactPage.blocks_json);
    } else if (existing[0].slug === 'privacy-policy') {
      let existingBlocks = existing[0].blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch {
          return res.status(500).json({ error: 'Page content is invalid' });
        }
      }
      const privacyPolicy = normalizePrivacyPolicy({
        ...existing[0],
        ...req.body,
        slug: 'privacy-policy',
        status: status ?? existing[0].status,
        meta_title: meta_title ?? existing[0].meta_title,
        meta_description: meta_description ?? existing[0].meta_description,
        blocks_json: blocks ?? existingBlocks
      }, { requirePublishable: (status ?? existing[0].status) === 'published' });
      blocksJson = JSON.stringify(privacyPolicy.blocks_json);
    } else if (existing[0].slug === 'photos-videos') {
      let existingBlocks = existing[0].blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch {
          return res.status(500).json({ error: 'Page content is invalid' });
        }
      }
      const photosVideos = normalizePhotosVideos({
        ...existing[0],
        ...req.body,
        slug: 'photos-videos',
        status: status ?? existing[0].status,
        meta_title: meta_title ?? existing[0].meta_title,
        meta_description: meta_description ?? existing[0].meta_description,
        blocks_json: blocks ?? existingBlocks
      }, { requirePublishable: (status ?? existing[0].status) === 'published' });
      blocksJson = JSON.stringify(photosVideos.blocks_json);
    } else if (existing[0].slug === 'consultation') {
      let existingBlocks = existing[0].blocks_json;
      if (typeof existingBlocks === 'string') {
        try {
          existingBlocks = JSON.parse(existingBlocks);
        } catch {
          return res.status(500).json({ error: 'Page content is invalid' });
        }
      }
      const consultationPage = normalizeConsultationPage({
        ...existing[0],
        ...req.body,
        slug: 'consultation',
        status: status ?? existing[0].status,
        meta_title: meta_title ?? existing[0].meta_title,
        meta_description: meta_description ?? existing[0].meta_description,
        blocks_json: blocks ?? existingBlocks
      }, { requirePublishable: (status ?? existing[0].status) === 'published' });
      blocksJson = JSON.stringify(consultationPage.blocks_json);
    }

    const updates = [];
    const params = [];

    if (title !== undefined) { updates.push('title = ?'); params.push(title); }
    if (cleanSlug !== undefined) { updates.push('slug = ?'); params.push(cleanSlug); }
    if (meta_title !== undefined) { updates.push('meta_title = ?'); params.push(meta_title); }
    if (meta_description !== undefined) { updates.push('meta_description = ?'); params.push(meta_description); }
    if (status !== undefined) { updates.push('status = ?'); params.push(status); }
    if (template !== undefined) { updates.push('template = ?'); params.push(template); }
    if (blocksJson !== undefined) { updates.push('blocks_json = ?'); params.push(blocksJson); }
    if (existing[0].slug === 'homepage' && template === undefined) {
      updates.push('template = ?');
      params.push('homepage');
    }
    if (existing[0].slug === 'contact-us') {
      const templateIndex = updates.indexOf('template = ?');
      if (templateIndex >= 0) {
        params[templateIndex] = 'contact-us';
      } else if (updates.length > 0) {
        updates.push('template = ?');
        params.push('contact-us');
      }
    }
    if (existing[0].slug === 'privacy-policy') {
      const templateIndex = updates.indexOf('template = ?');
      if (templateIndex >= 0) {
        params[templateIndex] = 'privacy-policy';
      } else if (updates.length > 0) {
        updates.push('template = ?');
        params.push('privacy-policy');
      }
    }
    if (existing[0].slug === 'photos-videos') {
      const templateIndex = updates.indexOf('template = ?');
      if (templateIndex >= 0) {
        params[templateIndex] = 'photos-videos';
      } else if (updates.length > 0) {
        updates.push('template = ?');
        params.push('photos-videos');
      }
    }
    if (existing[0].slug === 'consultation') {
      const templateIndex = updates.indexOf('template = ?');
      if (templateIndex >= 0) {
        params[templateIndex] = 'consultation';
      } else if (updates.length > 0) {
        updates.push('template = ?');
        params.push('consultation');
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id);
    await pool.query(`UPDATE pages SET ${updates.join(', ')} WHERE id = ?`, params);

    res.json({ message: 'Page updated successfully' });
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
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Active page not found' });
    }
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
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Trashed page not found' });
    }
    return res.json({ message: 'Page restored.' });
  } catch (error) {
    console.error('Error restoring page:', error);
    return res.status(500).json({ error: 'Failed to restore page.' });
  }
};
