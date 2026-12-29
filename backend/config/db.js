const bcrypt = require('bcryptjs');

// ============================================================================
// In-Memory Mock Database (replaces mysql2 for zero-dependency startup)
// Seeded with the same initial data as backend/database/seed.js.
// Data persists for the lifetime of the server process.
// ============================================================================

function pad(n) {
  return String(n).padStart(2, '0');
}

function addDays(base, days) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function nowSql() {
  const d = new Date();
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function dateDiffDays(aStr, bStr) {
  const a = new Date(`${String(aStr).slice(0, 10)}T00:00:00Z`);
  const b = new Date(`${String(bStr).slice(0, 10)}T00:00:00Z`);
  return Math.round((a.getTime() - b.getTime()) / 86400000);
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthKey(dateStr) {
  return String(dateStr).slice(0, 7);
}

function formatMonthLabel(dateStr) {
  const s = String(dateStr).slice(0, 7);
  const [y, m] = s.split('-');
  return `${MONTH_NAMES[Number(m) - 1] || m} ${y}`;
}

function dupError(msg) {
  const err = new Error(msg || 'Duplicate entry');
  err.code = 'ER_DUP_ENTRY';
  return err;
}

function createSeedState() {
  const today = new Date();
  const ts = nowSql();
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@nexora.io').toLowerCase();
  const adminName = process.env.SEED_ADMIN_NAME || 'System Administrator';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@2026!';
  const passwordHash = bcrypt.hashSync(adminPassword, 10);

  const admins = [
    {
      id: 1,
      full_name: adminName,
      email: adminEmail,
      password_hash: passwordHash,
      role: 'super_admin',
      phone: '+1 555-0100',
      is_active: 1,
      last_login_at: null,
      created_at: ts,
      updated_at: ts
    }
  ];

  const categoryDefs = [
    ['Website Development', 'website-development', 'Custom corporate websites, landing pages, and CMS builds'],
    ['Web Application Development', 'web-application-development', 'Full-stack SaaS platforms, portals, and internal web apps'],
    ['Mobile Application Development', 'mobile-application-development', 'iOS, Android, and cross-platform mobile applications'],
    ['Website Maintenance', 'website-maintenance', 'Ongoing security updates, backups, content changes, and uptime monitoring'],
    ['Hosting Services', 'hosting-services', 'Managed cloud hosting, VPS, SSL, and server administration'],
    ['Domain Services', 'domain-services', 'Domain registration, DNS management, and annual renewals'],
    ['Digital Marketing', 'digital-marketing', 'SEO, paid campaigns, analytics, and conversion optimization'],
    ['Software Support', 'software-support', 'SLA technical support, bug fixes, and performance tuning'],
    ['Other Services', 'other-services', 'Consulting, audits, training, and custom digital services']
  ];

  const service_categories = categoryDefs.map(([name, slug, description], idx) => ({
    id: idx + 1,
    name,
    slug,
    description,
    is_active: 1,
    created_at: ts,
    updated_at: ts
  }));
  const catMap = Object.fromEntries(service_categories.map((c) => [c.slug, c.id]));

  const clientDefs = [
    ['NX-C1001', 'Aarav Mehta', 'Apex Technologies', '+1 415-555-0142', 'aarav@apextech.example', 'Enterprise SaaS partner requiring annual web & cloud maintenance.'],
    ['NX-C1002', 'Priya Nair', 'Veritas Retail Group', '+1 212-555-0188', 'priya@veritasretail.example', 'Multi-store ecommerce and digital marketing retainer client.'],
    ['NX-C1003', 'Daniel Brooks', 'Northstar Logistics', '+1 312-555-0194', 'dbrooks@northstarlog.example', 'Fleet web portal, domain portfolio, and hosting infrastructure.'],
    ['NX-C1004', 'Sofia Alvarez', 'Lumina Health Clinics', '+1 650-555-0127', 'sofia@luminahealth.example', 'Patient booking mobile application and ongoing SLA support.'],
    ['NX-C1005', "Liam O'Connor", 'Cobalt Studio Labs', '+1 512-555-0163', 'liam@cobaltstudio.example', 'Creative agency partnering on custom web builds and hosting.'],
    ['NX-C1006', 'Maya Kapoor', 'FinEdge Advisory', '+1 646-555-0175', 'maya@finedge.example', 'Financial consulting firm with corporate site and maintenance plan.']
  ];

  const clients = clientDefs.map(([client_code, client_name, organization_name, phone, email, description], idx) => ({
    id: idx + 1,
    client_code,
    client_name,
    organization_name,
    phone,
    email,
    description,
    status: 'active',
    created_by: 1,
    created_at: ts,
    updated_at: ts
  }));
  const cMap = Object.fromEntries(clients.map((c) => [c.client_code, c.id]));

  const projectDefs = [
    ['NX-P2001', cMap['NX-C1001'], catMap['website-maintenance'], 'Apex Corporate Site Care', 'Monthly updates, security hardening, and backups.', addDays(today, -358), addDays(today, 7), 2400.00, 'active'],
    ['NX-P2002', cMap['NX-C1001'], catMap['hosting-services'], 'Apex Managed Cloud Cluster', 'High-availability cloud VPS hosting and SSL renewal.', addDays(today, -364), addDays(today, 1), 1850.00, 'active'],
    ['NX-P2003', cMap['NX-C1002'], catMap['digital-marketing'], 'Veritas Q1 Growth & SEO', 'Technical SEO, paid search management, and monthly analytics.', addDays(today, -90), addDays(today, 0), 3200.00, 'active'],
    ['NX-P2004', cMap['NX-C1003'], catMap['web-application-development'], 'Northstar Dispatch Portal', 'Real-time shipment tracking web application.', addDays(today, -120), addDays(today, 95), 8500.00, 'active'],
    ['NX-P2005', cMap['NX-C1003'], catMap['domain-services'], 'Northstar Domain Portfolio', 'Annual renewal for 6 regional corporate domains.', addDays(today, -372), addDays(today, -7), 420.00, 'expired'],
    ['NX-P2006', cMap['NX-C1004'], catMap['mobile-application-development'], 'Lumina Patient App Support', 'iOS & Android release support and bug-fix SLA.', addDays(today, -60), addDays(today, 120), 5600.00, 'active'],
    ['NX-P2007', cMap['NX-C1005'], catMap['website-development'], 'Cobalt Portfolio Redesign', 'Headless CMS corporate showcase and landing system.', addDays(today, -180), addDays(today, 5), 4100.00, 'active'],
    ['NX-P2008', cMap['NX-C1006'], catMap['software-support'], 'FinEdge CRM Support Plan', 'Priority ticketing, reporting tweaks, and quarterly audits.', addDays(today, -200), addDays(today, 45), 2950.00, 'active']
  ];

  const projects = projectDefs.map(([project_code, client_id, service_category_id, project_name, description, start_date, renewal_date, renewal_price, service_status], idx) => ({
    id: idx + 1,
    project_code,
    client_id,
    service_category_id,
    project_name,
    description,
    start_date,
    renewal_date,
    renewal_price,
    currency: 'INR',
    service_status,
    last_renewed_at: null,
    created_by: 1,
    created_at: ts,
    updated_at: ts
  }));
  const pMap = Object.fromEntries(projects.map((p) => [p.project_code, p]));

  const renewal_history = projects.map((p, idx) => ({
    id: idx + 1,
    project_id: p.id,
    client_id: p.client_id,
    action_type: 'initial',
    previous_start_date: p.start_date,
    previous_renewal_date: p.renewal_date,
    new_start_date: p.start_date,
    new_renewal_date: p.renewal_date,
    previous_amount: p.renewal_price,
    renewal_amount: p.renewal_price,
    notes: 'Initial agreed service period',
    renewed_by: 1,
    created_at: ts
  }));

  const paymentDefs = [
    ['NX-PAY3001', pMap['NX-P2001'].client_id, pMap['NX-P2001'].id, 2400.00, addDays(today, -140), 'bank_transfer', 'TXN-884210', 'paid', 'Annual maintenance settlement'],
    ['NX-PAY3002', pMap['NX-P2002'].client_id, pMap['NX-P2002'].id, 1850.00, addDays(today, -110), 'card', 'CH-912044', 'paid', 'Cloud cluster hosting fee'],
    ['NX-PAY3003', pMap['NX-P2003'].client_id, pMap['NX-P2003'].id, 1600.00, addDays(today, -45), 'upi', 'UPI-552198', 'partial', 'First milestone for Q1 marketing retainer'],
    ['NX-PAY3004', pMap['NX-P2004'].client_id, pMap['NX-P2004'].id, 5000.00, addDays(today, -80), 'bank_transfer', 'TXN-773105', 'partial', 'Phase 1 & 2 web portal delivery'],
    ['NX-PAY3005', pMap['NX-P2004'].client_id, pMap['NX-P2004'].id, 3500.00, addDays(today, -20), 'bank_transfer', 'TXN-901233', 'paid', 'Final portal launch payment'],
    ['NX-PAY3006', pMap['NX-P2006'].client_id, pMap['NX-P2006'].id, 5600.00, addDays(today, -35), 'bank_transfer', 'TXN-663412', 'paid', 'Annual mobile app SLA contract'],
    ['NX-PAY3007', pMap['NX-P2007'].client_id, pMap['NX-P2007'].id, 2000.00, addDays(today, -12), 'cheque', 'CHQ-44109', 'pending', 'Awaiting clearing for redesign phase'],
    ['NX-PAY3008', pMap['NX-P2008'].client_id, pMap['NX-P2008'].id, 2950.00, addDays(today, -6), 'card', 'CH-998120', 'paid', 'CRM support plan renewal payment']
  ];

  const payments = paymentDefs.map(([payment_code, client_id, project_id, amount, payment_date, payment_method, transaction_reference, payment_status, description], idx) => ({
    id: idx + 1,
    payment_code,
    client_id,
    project_id,
    amount,
    payment_date,
    payment_method,
    transaction_reference,
    payment_status,
    description,
    recorded_by: 1,
    created_at: ts,
    updated_at: ts
  }));

  const notifications = [];
  const activity_logs = [
    {
      id: 1,
      admin_id: 1,
      action: 'SYSTEM_SEEDED',
      entity_type: 'system',
      entity_id: null,
      description: 'Initialized NEXORA in-memory database with sample development records.',
      metadata: null,
      ip_address: null,
      created_at: ts
    }
  ];

  return {
    admins,
    service_categories,
    clients,
    projects,
    renewal_history,
    payments,
    notifications,
    activity_logs,
    nextIds: {
      admins: admins.length + 1,
      service_categories: service_categories.length + 1,
      clients: clients.length + 1,
      projects: projects.length + 1,
      renewal_history: renewal_history.length + 1,
      payments: payments.length + 1,
      notifications: 1,
      activity_logs: activity_logs.length + 1
    }
  };
}

const state = createSeedState();

function norm(sql) {
  return String(sql || '').replace(/\s+/g, ' ').trim();
}

function paidForProject(projectId) {
  return state.payments
    .filter((p) => p.project_id === projectId && (p.payment_status === 'paid' || p.payment_status === 'partial'))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

function paidForClient(clientId) {
  return state.payments
    .filter((p) => p.client_id === clientId && (p.payment_status === 'paid' || p.payment_status === 'partial'))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
}

function findClient(id) {
  return state.clients.find((c) => c.id === Number(id)) || null;
}

function findCategory(id) {
  return state.service_categories.find((c) => c.id === Number(id)) || null;
}

function findProject(id) {
  return state.projects.find((p) => p.id === Number(id)) || null;
}

function findAdmin(id) {
  return state.admins.find((a) => a.id === Number(id)) || null;
}

function likeToRegex(pattern) {
  const s = String(pattern || '').replace(/^%|%$/g, '');
  return s.toLowerCase();
}

function matchesLike(val, needle) {
  return String(val || '').toLowerCase().includes(needle);
}

function parseLimitOffset(sql) {
  const lm = sql.match(/LIMIT\s+(\d+)/i);
  const om = sql.match(/OFFSET\s+(\d+)/i);
  return {
    limit: lm ? Number(lm[1]) : null,
    offset: om ? Number(om[1]) : 0
  };
}

function sortByKey(arr, getVal, dir = 'ASC') {
  const mult = dir.toUpperCase() === 'DESC' ? -1 : 1;
  return [...arr].sort((a, b) => {
    const va = getVal(a);
    const vb = getVal(b);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mult;
    return String(va).localeCompare(String(vb)) * mult;
  });
}

function executeQuery(rawSql, params = []) {
  const sql = norm(rawSql);
  const s = sql.toLowerCase();
  const today = todayStr();

  // ---- ADMINS ----
  if (s.includes('from admins where email = ?')) {
    const row = state.admins.find((a) => a.email === String(params[0]).toLowerCase());
    return [row ? [{ ...row }] : []];
  }
  if (s.includes('from admins where id = ?')) {
    const row = findAdmin(params[0]);
    return [row ? [{ ...row }] : []];
  }
  if (s.startsWith('update admins set last_login_at = now()')) {
    const row = findAdmin(params[0]);
    if (row) {
      row.last_login_at = nowSql();
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith('update admins set full_name = ?, phone = ?')) {
    const row = findAdmin(params[2]);
    if (row) {
      row.full_name = params[0];
      row.phone = params[1];
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith('update admins set password_hash = ?')) {
    const row = findAdmin(params[1]);
    if (row) {
      row.password_hash = params[0];
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }

  // ---- DASHBOARD KPIs & CHARTS ----
  if (s.includes('active_clients') && s.includes('from clients')) {
    return [[{
      active_clients: state.clients.filter((c) => c.status === 'active').length,
      total_clients: state.clients.length
    }]];
  }
  if (s.includes('active_services') && s.includes('from projects')) {
    const active = state.projects.filter((p) => p.service_status !== 'archived');
    return [[{
      total_projects: active.length,
      active_services: active.filter((p) => ['active', 'renewed', 'due_today'].includes(p.service_status)).length,
      expired_services: active.filter((p) => p.service_status === 'expired').length,
      renewed_services: active.filter((p) => p.service_status === 'renewed').length,
      upcoming_renewals: active.filter((p) => {
        if (!['active', 'renewed', 'due_today'].includes(p.service_status)) return false;
        const diff = dateDiffDays(p.renewal_date, today);
        return diff >= 0 && diff <= 7;
      }).length
    }]];
  }
  if (s.includes('total_revenue') && s.includes('from payments')) {
    return [[{
      total_revenue: state.payments
        .filter((p) => p.payment_status === 'paid' || p.payment_status === 'partial')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
      pending_amount: state.payments
        .filter((p) => p.payment_status === 'pending')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0)
    }]];
  }
  if (s.includes('total_contracted') && s.includes('from projects')) {
    return [[{
      total_contracted: state.projects
        .filter((p) => p.service_status !== 'archived')
        .reduce((sum, p) => sum + Number(p.renewal_price || 0), 0)
    }]];
  }
  if (s.includes('as month_key') && s.includes('from payments')) {
    const cutoff = addDays(new Date(), -183);
    const map = new Map();
    for (const pay of state.payments) {
      if (pay.payment_date < cutoff) continue;
      const key = formatMonthKey(pay.payment_date);
      if (!map.has(key)) {
        map.set(key, {
          month_key: key,
          month_label: formatMonthLabel(pay.payment_date),
          revenue: 0,
          pending: 0
        });
      }
      const entry = map.get(key);
      if (pay.payment_status === 'paid' || pay.payment_status === 'partial') {
        entry.revenue += Number(pay.amount || 0);
      } else if (pay.payment_status === 'pending') {
        entry.pending += Number(pay.amount || 0);
      }
    }
    return [[...map.values()].sort((a, b) => a.month_key.localeCompare(b.month_key))];
  }
  if (s.includes('as category') && s.includes('having count > 0')) {
    const rows = state.service_categories
      .map((sc) => {
        const projs = state.projects.filter((p) => p.service_category_id === sc.id && p.service_status !== 'archived');
        return {
          category: sc.name,
          count: projs.length,
          value: projs.reduce((sum, p) => sum + Number(p.renewal_price || 0), 0)
        };
      })
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count);
    return [rows];
  }

  // ---- REPORTS ----
  if (s.includes('as period') && s.includes('from payments pay')) {
    let idx = 0;
    let list = [...state.payments];
    if (s.includes('pay.payment_date >= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date >= d);
    }
    if (s.includes('pay.payment_date <= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date <= d);
    }
    const map = new Map();
    for (const pay of list) {
      const period = formatMonthKey(pay.payment_date);
      if (!map.has(period)) {
        map.set(period, {
          period,
          label: formatMonthLabel(pay.payment_date),
          collected: 0,
          pending: 0,
          refunded: 0,
          transactions: 0
        });
      }
      const entry = map.get(period);
      entry.transactions += 1;
      if (pay.payment_status === 'paid' || pay.payment_status === 'partial') entry.collected += Number(pay.amount || 0);
      else if (pay.payment_status === 'pending') entry.pending += Number(pay.amount || 0);
      else if (pay.payment_status === 'refunded') entry.refunded += Number(pay.amount || 0);
    }
    return [[...map.values()].sort((a, b) => a.period.localeCompare(b.period))];
  }
  if (s.includes('totalcollected') && s.includes('from payments pay')) {
    let idx = 0;
    let list = [...state.payments];
    if (s.includes('pay.payment_date >= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date >= d);
    }
    if (s.includes('pay.payment_date <= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date <= d);
    }
    return [[{
      totalCollected: list.filter((p) => p.payment_status === 'paid' || p.payment_status === 'partial').reduce((a, p) => a + Number(p.amount || 0), 0),
      totalPending: list.filter((p) => p.payment_status === 'pending').reduce((a, p) => a + Number(p.amount || 0), 0),
      totalTransactions: list.length
    }]];
  }
  if (s.includes('pay.payment_code, pay.payment_date, pay.amount, pay.payment_method, pay.payment_status')) {
    let idx = 0;
    let list = [...state.payments];
    if (s.includes('pay.payment_date >= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date >= d);
    }
    if (s.includes('pay.payment_date <= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date <= d);
    }
    const rows = list
      .map((pay) => {
        const c = findClient(pay.client_id);
        const p = findProject(pay.project_id);
        return {
          payment_code: pay.payment_code,
          payment_date: pay.payment_date,
          amount: pay.amount,
          payment_method: pay.payment_method,
          payment_status: pay.payment_status,
          transaction_reference: pay.transaction_reference,
          client_name: c?.client_name || '',
          organization_name: c?.organization_name || null,
          project_name: p?.project_name || ''
        };
      })
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date));
    return [rows];
  }
  if (s.includes('as total_projects') && s.includes('as contracted_value')) {
    const rows = state.service_categories
      .map((sc) => {
        const projs = state.projects.filter((p) => p.service_category_id === sc.id && p.service_status !== 'archived');
        return {
          id: sc.id,
          category: sc.name,
          total_projects: projs.length,
          active_projects: projs.filter((p) => ['active', 'renewed', 'due_today'].includes(p.service_status)).length,
          expired_projects: projs.filter((p) => p.service_status === 'expired').length,
          contracted_value: projs.reduce((sum, p) => sum + Number(p.renewal_price || 0), 0)
        };
      })
      .sort((a, b) => b.total_projects - a.total_projects || a.category.localeCompare(b.category));
    return [rows];
  }
  if (s.includes('c.client_code, c.client_name, c.organization_name, c.email, c.phone, c.status, c.created_at')) {
    const rows = state.clients
      .map((c) => ({
        client_code: c.client_code,
        client_name: c.client_name,
        organization_name: c.organization_name,
        email: c.email,
        phone: c.phone,
        status: c.status,
        created_at: c.created_at,
        project_count: state.projects.filter((p) => p.client_id === c.id && p.service_status !== 'archived').length,
        total_paid: paidForClient(c.id)
      }))
      .sort((a, b) => b.total_paid - a.total_paid || a.client_name.localeCompare(b.client_name));
    return [rows];
  }
  if (s.includes('p.project_code, p.project_name, p.start_date, p.renewal_date, p.renewal_price, p.currency, p.service_status')) {
    let list = state.projects.filter((p) => p.service_status !== 'archived');
    let idx = 0;
    if (s.includes('p.renewal_date >= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.renewal_date >= d);
    }
    if (s.includes('p.renewal_date <= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.renewal_date <= d);
    }
    const rows = list.map((p) => {
      const c = findClient(p.client_id);
      const sc = findCategory(p.service_category_id);
      return {
        id: p.id,
        project_code: p.project_code,
        project_name: p.project_name,
        start_date: p.start_date,
        renewal_date: p.renewal_date,
        renewal_price: p.renewal_price,
        currency: p.currency,
        service_status: p.service_status,
        client_name: c?.client_name || '',
        organization_name: c?.organization_name || null,
        service_category: sc?.name || ''
      };
    });
    if (s.includes('order by p.renewal_date asc')) {
      rows.sort((a, b) => a.renewal_date.localeCompare(b.renewal_date));
    } else {
      rows.sort((a, b) => b.project_code.localeCompare(a.project_code));
    }
    return [rows];
  }

  // ---- SERVICE CATEGORIES ----
  if (s.startsWith('insert into service_categories')) {
    const [name, slug, description] = params;
    if (state.service_categories.some((c) => c.name.toLowerCase() === String(name).toLowerCase() || c.slug === slug)) {
      throw dupError('Service category already exists.');
    }
    const row = {
      id: state.nextIds.service_categories++,
      name,
      slug,
      description,
      is_active: 1,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.service_categories.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith('update service_categories set name = ?')) {
    const [name, slug, description, isActive, id] = params;
    const row = findCategory(id);
    if (!row) return [{ affectedRows: 0 }];
    if (state.service_categories.some((c) => c.id !== row.id && (c.name.toLowerCase() === String(name).toLowerCase() || c.slug === slug))) {
      throw dupError('Service category already exists.');
    }
    row.name = name;
    row.slug = slug;
    row.description = description;
    row.is_active = Number(isActive);
    row.updated_at = nowSql();
    return [{ affectedRows: 1 }];
  }
  if (s.includes('from service_categories sc')) {
    let list = [...state.service_categories];
    if (s.includes('where sc.is_active = 1')) {
      list = list.filter((c) => c.is_active === 1);
    }
    const rows = list
      .map((sc) => ({
        ...sc,
        project_count: state.projects.filter((p) => p.service_category_id === sc.id && p.service_status !== 'archived').length
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return [rows];
  }
  if (s.includes('from service_categories where id = ?')) {
    const row = findCategory(params[0]);
    return [row ? [{ ...row }] : []];
  }

  // ---- CLIENTS ----
  if (s.startsWith('insert into clients')) {
    const [client_code, client_name, organization_name, phone, email, description, status, created_by] = params;
    if (state.clients.some((c) => c.email.toLowerCase() === String(email).toLowerCase())) {
      throw dupError('A client with this email already exists.');
    }
    const row = {
      id: state.nextIds.clients++,
      client_code,
      client_name,
      organization_name,
      phone,
      email,
      description,
      status: status || 'active',
      created_by,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.clients.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith("update clients set status = 'archived'")) {
    const row = findClient(params[0]);
    if (row) {
      row.status = 'archived';
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith('update clients set client_name = ?')) {
    const [client_name, organization_name, phone, email, description, status, id] = params;
    const row = findClient(id);
    if (!row) return [{ affectedRows: 0 }];
    if (state.clients.some((c) => c.id !== row.id && c.email.toLowerCase() === String(email).toLowerCase())) {
      throw dupError('A client with this email already exists.');
    }
    Object.assign(row, { client_name, organization_name, phone, email, description, status, updated_at: nowSql() });
    return [{ affectedRows: 1 }];
  }
  if (s.includes('from clients where id = ?')) {
    const row = findClient(params[0]);
    return [row ? [{ ...row }] : []];
  }
  if (s.includes('from clients c')) {
    let idx = 0;
    let list = [...state.clients];
    if (s.includes('c.status = ?')) {
      const st = params[idx++];
      list = list.filter((c) => c.status === st);
    }
    if (s.includes('c.client_name like ?')) {
      const needle = likeToRegex(params[idx]);
      idx += 5;
      list = list.filter(
        (c) =>
          matchesLike(c.client_name, needle) ||
          matchesLike(c.organization_name, needle) ||
          matchesLike(c.email, needle) ||
          matchesLike(c.phone, needle) ||
          matchesLike(c.client_code, needle)
      );
    }
    if (s.startsWith('select count(*) as total')) {
      return [[{ total: list.length }]];
    }
    let rows = list.map((c) => ({
      ...c,
      project_count: state.projects.filter((p) => p.client_id === c.id && p.service_status !== 'archived').length,
      total_paid: paidForClient(c.id)
    }));
    const orderMatch = sql.match(/ORDER BY\s+([\w.]+)\s+(ASC|DESC)/i);
    if (orderMatch) {
      const col = orderMatch[1].replace(/^c\./, '');
      const dir = orderMatch[2];
      rows = sortByKey(rows, (r) => r[col], dir);
    }
    const { limit, offset } = parseLimitOffset(sql);
    if (limit !== null) rows = rows.slice(offset, offset + limit);
    return [rows];
  }

  // ---- PROJECTS ----
  if (s.startsWith('insert into projects')) {
    const [project_code, client_id, service_category_id, project_name, description, start_date, renewal_date, renewal_price, currency, service_status, created_by] = params;
    const row = {
      id: state.nextIds.projects++,
      project_code,
      client_id: Number(client_id),
      service_category_id: Number(service_category_id),
      project_name,
      description,
      start_date,
      renewal_date,
      renewal_price: Number(renewal_price),
      currency: currency || 'INR',
      service_status: service_status || 'active',
      last_renewed_at: null,
      created_by,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.projects.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith("update projects set service_status = 'archived'")) {
    const row = findProject(params[0]);
    if (row) {
      row.service_status = 'archived';
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith("update projects set service_status = 'expired'")) {
    const row = findProject(params[0]);
    if (row && row.service_status !== 'expired') {
      row.service_status = 'expired';
      row.updated_at = nowSql();
      return [{ affectedRows: 1 }];
    }
    return [{ affectedRows: 0 }];
  }
  if (s.startsWith("update projects set service_status = 'due_today'")) {
    const row = findProject(params[0]);
    if (row) {
      row.service_status = 'due_today';
      row.updated_at = nowSql();
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith('update projects set start_date = ?, renewal_date = ?, renewal_price = ?, service_status = ?, last_renewed_at = now()')) {
    const [start_date, renewal_date, renewal_price, service_status, id] = params;
    const row = findProject(id);
    if (row) {
      Object.assign(row, {
        start_date,
        renewal_date,
        renewal_price: Number(renewal_price),
        service_status,
        last_renewed_at: nowSql(),
        updated_at: nowSql()
      });
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.startsWith('update projects set client_id = ?')) {
    const [client_id, service_category_id, project_name, description, start_date, renewal_date, renewal_price, currency, service_status, id] = params;
    const row = findProject(id);
    if (row) {
      Object.assign(row, {
        client_id: Number(client_id),
        service_category_id: Number(service_category_id),
        project_name,
        description,
        start_date,
        renewal_date,
        renewal_price: Number(renewal_price),
        currency: currency || 'INR',
        service_status,
        updated_at: nowSql()
      });
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.includes('from projects where id = ?')) {
    const row = findProject(params[0]);
    return [row ? [{ ...row }] : []];
  }
  if (s.includes('from projects p') && s.includes('where p.id = ? limit 1')) {
    const p = findProject(params[0]);
    if (!p) return [[]];
    const c = findClient(p.client_id);
    const sc = findCategory(p.service_category_id);
    return [[{
      ...p,
      client_name: c?.client_name || '',
      organization_name: c?.organization_name || null,
      client_email: c?.email || '',
      client_phone: c?.phone || '',
      service_category: sc?.name || '',
      paid_amount: paidForProject(p.id)
    }]];
  }
  if (s.includes('from projects p') && s.includes('where p.client_id = ?')) {
    const cid = Number(params[0]);
    const rows = state.projects
      .filter((p) => p.client_id === cid)
      .map((p) => {
        const sc = findCategory(p.service_category_id);
        return {
          ...p,
          service_category: sc?.name || '',
          paid_amount: paidForProject(p.id)
        };
      })
      .sort((a, b) => b.id - a.id);
    return [rows];
  }
  if (s.includes('from projects p')) {
    let idx = 0;
    let list = [...state.projects];
    if (s.includes("where p.service_status in ('active', 'renewed', 'due_today')")) {
      list = list.filter((p) => ['active', 'renewed', 'due_today'].includes(p.service_status));
    } else if (s.includes('p.service_status = ?')) {
      const st = params[idx++];
      list = list.filter((p) => p.service_status === st);
    } else if (s.includes("p.service_status <> 'archived'")) {
      list = list.filter((p) => p.service_status !== 'archived');
    }

    if (s.includes('p.client_id = ?')) {
      const cid = Number(params[idx++]);
      list = list.filter((p) => p.client_id === cid);
    }
    if (s.includes('p.service_category_id = ?')) {
      const scid = Number(params[idx++]);
      list = list.filter((p) => p.service_category_id === scid);
    }
    if (s.includes('between 0 and ?')) {
      const days = Number(params[idx++]);
      list = list.filter((p) => {
        const diff = dateDiffDays(p.renewal_date, today);
        return ['active', 'renewed', 'due_today'].includes(p.service_status) && diff >= 0 && diff <= days;
      });
    }
    if (s.includes('datediff(p.renewal_date, curdate()) < 0')) {
      list = list.filter((p) => p.service_status === 'expired' || dateDiffDays(p.renewal_date, today) < 0);
    }
    if (s.includes('p.project_name like ?')) {
      const needle = likeToRegex(params[idx]);
      idx += 5;
      list = list.filter((p) => {
        const c = findClient(p.client_id);
        const sc = findCategory(p.service_category_id);
        return (
          matchesLike(p.project_name, needle) ||
          matchesLike(p.project_code, needle) ||
          matchesLike(c?.client_name, needle) ||
          matchesLike(c?.organization_name, needle) ||
          matchesLike(sc?.name, needle)
        );
      });
    }
    if (s.startsWith('select count(*) as total')) {
      return [[{ total: list.length }]];
    }
    let rows = list.map((p) => {
      const c = findClient(p.client_id);
      const sc = findCategory(p.service_category_id);
      return {
        ...p,
        client_name: c?.client_name || '',
        organization_name: c?.organization_name || null,
        client_email: c?.email || '',
        client_phone: c?.phone || '',
        service_category: sc?.name || '',
        paid_amount: paidForProject(p.id)
      };
    });
    rows.sort((a, b) => a.renewal_date.localeCompare(b.renewal_date) || b.id - a.id);
    const { limit, offset } = parseLimitOffset(sql);
    if (limit !== null) rows = rows.slice(offset, offset + limit);
    return [rows];
  }

  // ---- PAYMENTS ----
  if (s.startsWith('insert into payments')) {
    const [payment_code, client_id, project_id, amount, payment_date, payment_method, transaction_reference, payment_status, description, recorded_by] = params;
    const row = {
      id: state.nextIds.payments++,
      payment_code,
      client_id: Number(client_id),
      project_id: Number(project_id),
      amount: Number(amount),
      payment_date,
      payment_method,
      transaction_reference,
      payment_status,
      description,
      recorded_by,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.payments.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith('update payments set amount = ?')) {
    const [amount, payment_date, payment_method, transaction_reference, payment_status, description, id] = params;
    const row = state.payments.find((p) => p.id === Number(id));
    if (row) {
      Object.assign(row, {
        amount: Number(amount),
        payment_date,
        payment_method,
        transaction_reference,
        payment_status,
        description,
        updated_at: nowSql()
      });
    }
    return [{ affectedRows: row ? 1 : 0 }];
  }
  if (s.includes('from payments where id = ?')) {
    const row = state.payments.find((p) => p.id === Number(params[0]));
    return [row ? [{ ...row }] : []];
  }
  if (s.includes('from payments where project_id = ?')) {
    const pid = Number(params[0]);
    const rows = state.payments
      .filter((p) => p.project_id === pid)
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id);
    return [rows];
  }
  if (s.includes('from payments pay') && s.includes('where pay.id = ? limit 1')) {
    const pay = state.payments.find((p) => p.id === Number(params[0]));
    if (!pay) return [[]];
    const c = findClient(pay.client_id);
    const p = findProject(pay.project_id);
    return [[{
      ...pay,
      client_name: c?.client_name || '',
      organization_name: c?.organization_name || null,
      project_name: p?.project_name || '',
      renewal_price: p?.renewal_price || 0,
      currency: p?.currency || 'INR'
    }]];
  }
  if (s.includes('from payments pay') && s.includes('where pay.client_id = ?')) {
    const cid = Number(params[0]);
    const rows = state.payments
      .filter((pay) => pay.client_id === cid)
      .map((pay) => {
        const p = findProject(pay.project_id);
        return { ...pay, project_name: p?.project_name || '' };
      })
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id);
    return [rows];
  }
  if (s.includes('from payments pay')) {
    let idx = 0;
    let list = [...state.payments];
    if (s.includes('pay.client_id = ?')) {
      const cid = Number(params[idx++]);
      list = list.filter((p) => p.client_id === cid);
    }
    if (s.includes('pay.project_id = ?')) {
      const pid = Number(params[idx++]);
      list = list.filter((p) => p.project_id === pid);
    }
    if (s.includes('pay.payment_status = ?')) {
      const st = params[idx++];
      list = list.filter((p) => p.payment_status === st);
    }
    if (s.includes('pay.payment_date >= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date >= d);
    }
    if (s.includes('pay.payment_date <= ?')) {
      const d = params[idx++];
      list = list.filter((p) => p.payment_date <= d);
    }
    if (s.includes('pay.payment_code like ?')) {
      const needle = likeToRegex(params[idx]);
      idx += 5;
      list = list.filter((pay) => {
        const c = findClient(pay.client_id);
        const p = findProject(pay.project_id);
        return (
          matchesLike(pay.payment_code, needle) ||
          matchesLike(pay.transaction_reference, needle) ||
          matchesLike(c?.client_name, needle) ||
          matchesLike(c?.organization_name, needle) ||
          matchesLike(p?.project_name, needle)
        );
      });
    }
    if (s.includes('total_collected')) {
      return [[{
        total: list.length,
        total_collected: list.filter((p) => p.payment_status === 'paid' || p.payment_status === 'partial').reduce((a, p) => a + Number(p.amount || 0), 0),
        total_pending: list.filter((p) => p.payment_status === 'pending').reduce((a, p) => a + Number(p.amount || 0), 0),
        total_partial: list.filter((p) => p.payment_status === 'partial').reduce((a, p) => a + Number(p.amount || 0), 0)
      }]];
    }
    let rows = list.map((pay) => {
      const c = findClient(pay.client_id);
      const p = findProject(pay.project_id);
      const a = findAdmin(pay.recorded_by);
      return {
        ...pay,
        client_name: c?.client_name || '',
        organization_name: c?.organization_name || null,
        project_name: p?.project_name || '',
        renewal_price: p?.renewal_price || 0,
        currency: p?.currency || 'INR',
        recorded_by_name: a?.full_name || null
      };
    });
    rows.sort((a, b) => b.payment_date.localeCompare(a.payment_date) || b.id - a.id);
    const { limit, offset } = parseLimitOffset(sql);
    if (limit !== null) rows = rows.slice(offset, offset + limit);
    return [rows];
  }

  // ---- RENEWAL HISTORY ----
  if (s.startsWith('insert into renewal_history')) {
    let row;
    if (s.includes("'initial'")) {
      const [project_id, client_id, prevStart, prevRen, newStart, newRen, prevAmt, renAmt, renewed_by] = params;
      row = {
        id: state.nextIds.renewal_history++,
        project_id: Number(project_id),
        client_id: Number(client_id),
        action_type: 'initial',
        previous_start_date: prevStart,
        previous_renewal_date: prevRen,
        new_start_date: newStart,
        new_renewal_date: newRen,
        previous_amount: Number(prevAmt),
        renewal_amount: Number(renAmt),
        notes: 'Initial agreed service period',
        renewed_by,
        created_at: nowSql()
      };
    } else if (s.includes("'expired'")) {
      const [project_id, client_id, prevStart, prevRen, newStart, newRen, prevAmt, renAmt] = params;
      row = {
        id: state.nextIds.renewal_history++,
        project_id: Number(project_id),
        client_id: Number(client_id),
        action_type: 'expired',
        previous_start_date: prevStart,
        previous_renewal_date: prevRen,
        new_start_date: newStart,
        new_renewal_date: newRen,
        previous_amount: Number(prevAmt),
        renewal_amount: Number(renAmt),
        notes: 'Automatically marked expired after end date without renewal',
        renewed_by: null,
        created_at: nowSql()
      };
    } else {
      const [project_id, client_id, action_type, prevStart, prevRen, newStart, newRen, prevAmt, renAmt, notes, renewed_by] = params;
      row = {
        id: state.nextIds.renewal_history++,
        project_id: Number(project_id),
        client_id: Number(client_id),
        action_type,
        previous_start_date: prevStart,
        previous_renewal_date: prevRen,
        new_start_date: newStart,
        new_renewal_date: newRen,
        previous_amount: Number(prevAmt),
        renewal_amount: Number(renAmt),
        notes,
        renewed_by,
        created_at: nowSql()
      };
    }
    state.renewal_history.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.includes('from renewal_history rh')) {
    const pid = Number(params[0]);
    const rows = state.renewal_history
      .filter((rh) => rh.project_id === pid)
      .map((rh) => {
        const a = findAdmin(rh.renewed_by);
        const p = findProject(rh.project_id);
        const c = findClient(rh.client_id);
        return {
          ...rh,
          renewed_by_name: a?.full_name || null,
          project_name: p?.project_name || '',
          client_name: c?.client_name || ''
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    return [rows];
  }

  // ---- NOTIFICATIONS ----
  if (s.includes('count(*) as unread_count from notifications')) {
    return [[{ unread_count: state.notifications.filter((n) => !n.is_read).length }]];
  }
  if (s.startsWith('insert ignore into notifications')) {
    const [project_id, client_id, type, reminder_stage, target_renewal_date, title, message] = params;
    const exists = state.notifications.some(
      (n) =>
        n.project_id === Number(project_id) &&
        n.reminder_stage === reminder_stage &&
        n.target_renewal_date === target_renewal_date
    );
    if (exists) return [{ insertId: 0, affectedRows: 0 }];
    const row = {
      id: state.nextIds.notifications++,
      project_id: project_id != null ? Number(project_id) : null,
      client_id: client_id != null ? Number(client_id) : null,
      type,
      reminder_stage,
      target_renewal_date,
      title,
      message,
      channel: 'in_app',
      is_read: 0,
      read_at: null,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.notifications.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith('insert into notifications')) {
    const [project_id, client_id, type, reminder_stage, target_renewal_date, title, message] = params;
    const row = {
      id: state.nextIds.notifications++,
      project_id: project_id != null ? Number(project_id) : null,
      client_id: client_id != null ? Number(client_id) : null,
      type,
      reminder_stage,
      target_renewal_date,
      title,
      message,
      channel: 'in_app',
      is_read: 0,
      read_at: null,
      created_at: nowSql(),
      updated_at: nowSql()
    };
    state.notifications.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.startsWith('update notifications set is_read = 1, read_at = now() where id = ?')) {
    const row = state.notifications.find((n) => n.id === Number(params[0]));
    if (!row) return [{ affectedRows: 0 }];
    row.is_read = 1;
    row.read_at = nowSql();
    row.updated_at = nowSql();
    return [{ affectedRows: 1 }];
  }
  if (s.startsWith('update notifications set is_read = 1, read_at = now() where is_read = 0')) {
    let count = 0;
    for (const n of state.notifications) {
      if (!n.is_read) {
        n.is_read = 1;
        n.read_at = nowSql();
        n.updated_at = nowSql();
        count += 1;
      }
    }
    return [{ affectedRows: count }];
  }
  if (s.includes('from notifications n')) {
    let idx = 0;
    let list = [...state.notifications];
    if (s.includes('n.is_read = 0')) list = list.filter((n) => !n.is_read);
    else if (s.includes('n.is_read = 1')) list = list.filter((n) => !!n.is_read);
    if (s.includes('n.type = ?')) {
      const t = params[idx++];
      list = list.filter((n) => n.type === t);
    }
    let rows = list
      .map((n) => {
        const p = n.project_id ? findProject(n.project_id) : null;
        const c = n.client_id ? findClient(n.client_id) : null;
        return {
          ...n,
          project_name: p?.project_name || null,
          project_code: p?.project_code || null,
          client_name: c?.client_name || null,
          organization_name: c?.organization_name || null
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    const { limit } = parseLimitOffset(sql);
    if (limit !== null) rows = rows.slice(0, limit);
    return [rows];
  }

  // ---- ACTIVITY LOGS ----
  if (s.startsWith('insert into activity_logs')) {
    const [admin_id, action, entity_type, entity_id, description, metadata, ip_address] = params;
    const row = {
      id: state.nextIds.activity_logs++,
      admin_id: admin_id != null ? Number(admin_id) : null,
      action,
      entity_type,
      entity_id: entity_id != null ? Number(entity_id) : null,
      description,
      metadata,
      ip_address,
      created_at: nowSql()
    };
    state.activity_logs.push(row);
    return [{ insertId: row.id, affectedRows: 1 }];
  }
  if (s.includes('from activity_logs al')) {
    let rows = state.activity_logs
      .map((al) => {
        const a = al.admin_id ? findAdmin(al.admin_id) : null;
        return { ...al, admin_name: a?.full_name || null };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    const { limit } = parseLimitOffset(sql);
    if (limit !== null) rows = rows.slice(0, limit);
    return [rows];
  }

  console.warn('[DB Mock] Unhandled query:', sql.slice(0, 120));
  return [[]];
}

function createConnection() {
  return {
    execute: async (sql, params = []) => executeQuery(sql, params),
    query: async (sql, params = []) => executeQuery(sql, params),
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
    ping: async () => true
  };
}

const pool = {
  execute: async (sql, params = []) => executeQuery(sql, params),
  query: async (sql, params = []) => executeQuery(sql, params),
  getConnection: async () => createConnection()
};

async function checkDatabaseConnection() {
  console.warn('[DB] Running with in-memory mock database (MySQL disabled). Provision Cloud SQL to connect a real database.');
  return true;
}

module.exports = { pool, checkDatabaseConnection };
