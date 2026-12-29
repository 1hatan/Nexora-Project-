const { pool } = require('../config/db');
const AppError = require('../utils/AppError');
const { sendSuccess, slugify } = require('../utils/response');
const { cleanStr, parsePositiveInt } = require('../utils/validators');
const { logActivity } = require('../services/activityService');

async function listCategories(req, res, next) {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const [rows] = await pool.execute(
      `SELECT sc.id, sc.name, sc.slug, sc.description, sc.is_active, sc.created_at,
              (SELECT COUNT(*) FROM projects p WHERE p.service_category_id = sc.id AND p.service_status <> 'archived') AS project_count
       FROM service_categories sc
       ${includeInactive ? '' : 'WHERE sc.is_active = 1'}
       ORDER BY sc.name ASC`
    );
    return sendSuccess(res, { data: rows });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const name = cleanStr(req.body.name, 120);
    const description = cleanStr(req.body.description, 255) || null;
    if (!name || name.length < 2) {
      throw new AppError('Service category name must be at least 2 characters.', 400, {
        name: 'Enter a valid category name.'
      });
    }
    const slug = slugify(name);

    const [result] = await pool.execute(
      'INSERT INTO service_categories (name, slug, description, is_active) VALUES (?, ?, ?, 1)',
      [name, slug, description]
    );
    const [[created]] = await pool.execute('SELECT * FROM service_categories WHERE id = ?', [result.insertId]);

    await logActivity({
      adminId: req.admin.id,
      action: 'CATEGORY_CREATED',
      entityType: 'service_category',
      entityId: result.insertId,
      description: `Added service category "${name}".`,
      req
    });

    return sendSuccess(res, {
      status: 201,
      message: 'Service category added successfully.',
      data: created
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) throw new AppError('Invalid category ID.', 400);

    const name = cleanStr(req.body.name, 120);
    const description = cleanStr(req.body.description, 255) || null;
    const isActive = req.body.is_active === false || req.body.is_active === 0 ? 0 : 1;
    if (!name || name.length < 2) {
      throw new AppError('Service category name must be at least 2 characters.', 400, {
        name: 'Enter a valid category name.'
      });
    }

    const [existing] = await pool.execute('SELECT id FROM service_categories WHERE id = ? LIMIT 1', [id]);
    if (!existing.length) throw new AppError('Service category not found.', 404);

    await pool.execute(
      'UPDATE service_categories SET name = ?, slug = ?, description = ?, is_active = ? WHERE id = ?',
      [name, slugify(name), description, isActive, id]
    );
    const [[updated]] = await pool.execute('SELECT * FROM service_categories WHERE id = ?', [id]);

    await logActivity({
      adminId: req.admin.id,
      action: 'CATEGORY_UPDATED',
      entityType: 'service_category',
      entityId: id,
      description: `Updated service category "${name}".`,
      req
    });

    return sendSuccess(res, {
      message: 'Service category updated successfully.',
      data: updated
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listCategories, createCategory, updateCategory };
