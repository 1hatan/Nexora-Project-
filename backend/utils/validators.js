const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_RE = /^[+\d][\d\s\-()]{6,25}$/;

function cleanStr(value, maxLen = 500) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, maxLen);
}

function isValidEmail(email) {
  return EMAIL_RE.test(cleanStr(email, 160));
}

function isValidDate(dateStr) {
  const s = cleanStr(dateStr, 10);
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function isValidPhone(phone) {
  return PHONE_RE.test(cleanStr(phone, 40));
}

function parsePositiveInt(val) {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parseMoney(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

function sanitizePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

module.exports = {
  cleanStr,
  isValidEmail,
  isValidDate,
  isValidPhone,
  parsePositiveInt,
  parseMoney,
  sanitizePagination
};
