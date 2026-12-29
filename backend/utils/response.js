function sendSuccess(res, { status = 200, message = 'Success', data = null, meta = null } = {}) {
  const payload = { success: true, message };
  if (data !== null) payload.data = data;
  if (meta !== null) payload.meta = meta;
  return res.status(status).json(payload);
}

function sendError(res, { status = 500, message = 'Something went wrong.', errors = null } = {}) {
  const payload = { success: false, message };
  if (errors) payload.errors = errors;
  return res.status(status).json(payload);
}

function generateCode(prefix) {
  const stamp = Date.now().toString(36).toUpperCase().slice(-4);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${stamp}${rand}`;
}

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

module.exports = { sendSuccess, sendError, generateCode, slugify };
