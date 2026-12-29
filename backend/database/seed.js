require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

function addDays(base, days) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    allowPublicKeyRetrieval: true
  });

  try {
    console.log('1. Applying schema.sql...');
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);

    const dbName = process.env.DB_NAME || 'nexora_db';
    await connection.changeUser({ database: dbName });

    console.log('2. Seeding default admin user...');
    const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@nexora.io').toLowerCase();
    const adminName = process.env.SEED_ADMIN_NAME || 'System Administrator';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@2026!';
    const passwordHash = await bcrypt.hash(adminPassword, 12);

    await connection.execute(
      `INSERT INTO admins (full_name, email, password_hash, role, phone, is_active)
       VALUES (?, ?, ?, 'super_admin', '+1 555-0100', 1)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)`,
      [adminName, adminEmail, passwordHash]
    );
    const [[admin]] = await connection.execute('SELECT id FROM admins WHERE email = ?', [adminEmail]);

    console.log('3. Seeding service categories...');
    const categories = [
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
    for (const [name, slug, description] of categories) {
      await connection.execute(
        `INSERT IGNORE INTO service_categories (name, slug, description, is_active) VALUES (?, ?, ?, 1)`,
        [name, slug, description]
      );
    }

    const [catRows] = await connection.query('SELECT id, slug FROM service_categories');
    const catMap = Object.fromEntries(catRows.map((c) => [c.slug, c.id]));

    const [[{ clientCount }]] = await connection.query('SELECT COUNT(*) AS clientCount FROM clients');
    if (clientCount > 0) {
      console.log('Sample clients already exist; skipping sample operational records.');
      console.log(`Seed complete. Admin login: ${adminEmail}`);
      return;
    }

    console.log('4. Seeding sample clients...');
    const sampleClients = [
      ['NX-C1001', 'Aarav Mehta', 'Apex Technologies', '+1 415-555-0142', 'aarav@apextech.example', 'Enterprise SaaS partner requiring annual web & cloud maintenance.'],
      ['NX-C1002', 'Priya Nair', 'Veritas Retail Group', '+1 212-555-0188', 'priya@veritasretail.example', 'Multi-store ecommerce and digital marketing retainer client.'],
      ['NX-C1003', 'Daniel Brooks', 'Northstar Logistics', '+1 312-555-0194', 'dbrooks@northstarlog.example', 'Fleet web portal, domain portfolio, and hosting infrastructure.'],
      ['NX-C1004', 'Sofia Alvarez', 'Lumina Health Clinics', '+1 650-555-0127', 'sofia@luminahealth.example', 'Patient booking mobile application and ongoing SLA support.'],
      ['NX-C1005', 'Liam O’Connor', 'Cobalt Studio Labs', '+1 512-555-0163', 'liam@cobaltstudio.example', 'Creative agency partnering on custom web builds and hosting.'],
      ['NX-C1006', 'Maya Kapoor', 'FinEdge Advisory', '+1 646-555-0175', 'maya@finedge.example', 'Financial consulting firm with corporate site and maintenance plan.']
    ];

    for (const row of sampleClients) {
      await connection.execute(
        `INSERT INTO clients (client_code, client_name, organization_name, phone, email, description, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`,
        [...row, admin.id]
      );
    }

    const [clientRows] = await connection.query('SELECT id, client_code FROM clients');
    const cMap = Object.fromEntries(clientRows.map((c) => [c.client_code, c.id]));

    const today = new Date();
    console.log('5. Seeding sample projects across active, upcoming, due-today, and expired states...');
    const sampleProjects = [
      ['NX-P2001', cMap['NX-C1001'], catMap['website-maintenance'], 'Apex Corporate Site Care', 'Monthly updates, security hardening, and backups.', addDays(today, -358), addDays(today, 7), 2400.00, 'active'],
      ['NX-P2002', cMap['NX-C1001'], catMap['hosting-services'], 'Apex Managed Cloud Cluster', 'High-availability cloud VPS hosting and SSL renewal.', addDays(today, -364), addDays(today, 1), 1850.00, 'active'],
      ['NX-P2003', cMap['NX-C1002'], catMap['digital-marketing'], 'Veritas Q1 Growth & SEO', 'Technical SEO, paid search management, and monthly analytics.', addDays(today, -90), addDays(today, 0), 3200.00, 'active'],
      ['NX-P2004', cMap['NX-C1003'], catMap['web-application-development'], 'Northstar Dispatch Portal', 'Real-time shipment tracking web application.', addDays(today, -120), addDays(today, 95), 8500.00, 'active'],
      ['NX-P2005', cMap['NX-C1003'], catMap['domain-services'], 'Northstar Domain Portfolio', 'Annual renewal for 6 regional corporate domains.', addDays(today, -372), addDays(today, -7), 420.00, 'expired'],
      ['NX-P2006', cMap['NX-C1004'], catMap['mobile-application-development'], 'Lumina Patient App Support', 'iOS & Android release support and bug-fix SLA.', addDays(today, -60), addDays(today, 120), 5600.00, 'active'],
      ['NX-P2007', cMap['NX-C1005'], catMap['website-development'], 'Cobalt Portfolio Redesign', 'Headless CMS corporate showcase and landing system.', addDays(today, -180), addDays(today, 5), 4100.00, 'active'],
      ['NX-P2008', cMap['NX-C1006'], catMap['software-support'], 'FinEdge CRM Support Plan', 'Priority ticketing, reporting tweaks, and quarterly audits.', addDays(today, -200), addDays(today, 45), 2950.00, 'active']
    ];

    for (const p of sampleProjects) {
      await connection.execute(
        `INSERT INTO projects (project_code, client_id, service_category_id, project_name, description, start_date, renewal_date, renewal_price, currency, service_status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'INR', ?, ?)`,
        [...p, admin.id]
      );
    }

    const [projRows] = await connection.query('SELECT id, project_code, client_id, start_date, renewal_date, renewal_price FROM projects');
    const pMap = Object.fromEntries(projRows.map((p) => [p.project_code, p]));

    for (const p of projRows) {
      await connection.execute(
        `INSERT INTO renewal_history (project_id, client_id, action_type, previous_start_date, previous_renewal_date, new_start_date, new_renewal_date, previous_amount, renewal_amount, notes, renewed_by)
         VALUES (?, ?, 'initial', ?, ?, ?, ?, ?, ?, 'Initial agreed service period', ?)`,
        [p.id, p.client_id, p.start_date, p.renewal_date, p.start_date, p.renewal_date, p.renewal_price, p.renewal_price, admin.id]
      );
    }

    console.log('6. Seeding sample payments (paid, partial, pending)...');
    const samplePayments = [
      ['NX-PAY3001', pMap['NX-P2001'].client_id, pMap['NX-P2001'].id, 2400.00, addDays(today, -140), 'bank_transfer', 'TXN-884210', 'paid', 'Annual maintenance settlement'],
      ['NX-PAY3002', pMap['NX-P2002'].client_id, pMap['NX-P2002'].id, 1850.00, addDays(today, -110), 'card', 'CH-912044', 'paid', 'Cloud cluster hosting fee'],
      ['NX-PAY3003', pMap['NX-P2003'].client_id, pMap['NX-P2003'].id, 1600.00, addDays(today, -45), 'upi', 'UPI-552198', 'partial', 'First milestone for Q1 marketing retainer'],
      ['NX-PAY3004', pMap['NX-P2004'].client_id, pMap['NX-P2004'].id, 5000.00, addDays(today, -80), 'bank_transfer', 'TXN-773105', 'partial', 'Phase 1 & 2 web portal delivery'],
      ['NX-PAY3005', pMap['NX-P2004'].client_id, pMap['NX-P2004'].id, 3500.00, addDays(today, -20), 'bank_transfer', 'TXN-901233', 'paid', 'Final portal launch payment'],
      ['NX-PAY3006', pMap['NX-P2006'].client_id, pMap['NX-P2006'].id, 5600.00, addDays(today, -35), 'bank_transfer', 'TXN-663412', 'paid', 'Annual mobile app SLA contract'],
      ['NX-PAY3007', pMap['NX-P2007'].client_id, pMap['NX-P2007'].id, 2000.00, addDays(today, -12), 'cheque', 'CHQ-44109', 'pending', 'Awaiting clearing for redesign phase'],
      ['NX-PAY3008', pMap['NX-P2008'].client_id, pMap['NX-P2008'].id, 2950.00, addDays(today, -6), 'card', 'CH-998120', 'paid', 'CRM support plan renewal payment']
    ];

    for (const pay of samplePayments) {
      await connection.execute(
        `INSERT INTO payments (payment_code, client_id, project_id, amount, payment_date, payment_method, transaction_reference, payment_status, description, recorded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...pay, admin.id]
      );
    }

    await connection.execute(
      `INSERT INTO activity_logs (admin_id, action, entity_type, entity_id, description)
       VALUES (?, 'SYSTEM_SEEDED', 'system', NULL, 'Initialized NEXORA database with sample development records.')`,
      [admin.id]
    );

    console.log('Seed complete.');
    console.log(`Admin Email: ${adminEmail}`);
    console.log(`Admin Password: ${adminPassword}`);
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
