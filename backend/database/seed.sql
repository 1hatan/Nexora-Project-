-- ============================================================================
-- NEXORA – Development Seed Data (SQL Reference)
-- NOTE: Prefer running `npm run seed` inside /backend so the admin password
-- hash is generated dynamically with bcrypt from your .env variables.
-- ============================================================================

USE nexora_db;

INSERT IGNORE INTO service_categories (name, slug, description) VALUES
  ('Website Development', 'website-development', 'Custom corporate websites, landing pages, and CMS builds'),
  ('Web Application Development', 'web-application-development', 'Full-stack SaaS platforms, portals, and internal web apps'),
  ('Mobile Application Development', 'mobile-application-development', 'iOS, Android, and cross-platform mobile applications'),
  ('Website Maintenance', 'website-maintenance', 'Ongoing security updates, backups, content changes, and uptime monitoring'),
  ('Hosting Services', 'hosting-services', 'Managed cloud hosting, VPS, SSL, and server administration'),
  ('Domain Services', 'domain-services', 'Domain registration, DNS management, and annual renewals'),
  ('Digital Marketing', 'digital-marketing', 'SEO, paid campaigns, analytics, and conversion optimization'),
  ('Software Support', 'software-support', 'SLA technical support, bug fixes, and performance tuning'),
  ('Other Services', 'other-services', 'Consulting, audits, training, and custom digital services');
