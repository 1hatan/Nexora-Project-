function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateOnly(dateStr) {
  if (!dateStr) return null;
  const clean = String(dateStr).slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

function calculateDaysRemaining(renewalDateStr, baseDateStr = getTodayDateString()) {
  const target = parseDateOnly(renewalDateStr);
  const today = parseDateOnly(baseDateStr);
  if (!target || !today) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function deriveRenewalState(serviceStatus, renewalDateStr, baseDateStr = getTodayDateString()) {
  const daysRemaining = calculateDaysRemaining(renewalDateStr, baseDateStr);
  if (serviceStatus === 'archived') {
    return { daysRemaining, displayStatus: 'archived', reminderStage: 'none' };
  }
  if (daysRemaining === null) {
    return { daysRemaining: null, displayStatus: serviceStatus, reminderStage: 'none' };
  }
  if (serviceStatus === 'expired' || daysRemaining < 0) {
    return { daysRemaining, displayStatus: 'expired', reminderStage: 'expired' };
  }
  if (daysRemaining === 0) {
    return { daysRemaining, displayStatus: 'due_today', reminderStage: 'due_today' };
  }
  if (daysRemaining === 1) {
    return { daysRemaining, displayStatus: 'upcoming', reminderStage: 'final_1d' };
  }
  if (daysRemaining <= 7) {
    return { daysRemaining, displayStatus: 'upcoming', reminderStage: 'upcoming_7d' };
  }
  if (serviceStatus === 'renewed') {
    return { daysRemaining, displayStatus: 'renewed', reminderStage: 'none' };
  }
  return { daysRemaining, displayStatus: 'active', reminderStage: 'none' };
}

module.exports = { getTodayDateString, parseDateOnly, calculateDaysRemaining, deriveRenewalState };
