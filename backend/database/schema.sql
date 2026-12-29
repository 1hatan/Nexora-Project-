-- ============================================================================
-- NEXORA – Smart Business & Service Management Platform
-- Complete MySQL 8+ Relational Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS nexora_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexora_db;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. ADMINS
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  phone VARCHAR(30) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email),
  INDEX idx_admins_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. CLIENTS
CREATE TABLE IF NOT EXISTS clients (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  client_code VARCHAR(32) NOT NULL,
  client_name VARCHAR(150) NOT NULL,
  organization_name VARCHAR(180) NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(160) NOT NULL,
  description TEXT NULL,
  status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clients_code (client_code),
  UNIQUE KEY uq_clients_email (email),
  INDEX idx_clients_status (status),
  INDEX idx_clients_name (client_name),
  INDEX idx_clients_org (organization_name),
  CONSTRAINT fk_clients_created_by
    FOREIGN KEY (created_by) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. SERVICE CATEGORIES (configurable for future expansion)
CREATE TABLE IF NOT EXISTS service_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_service_categories_name (name),
  UNIQUE KEY uq_service_categories_slug (slug),
  INDEX idx_service_categories_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. PROJECTS (and subscribed services)
CREATE TABLE IF NOT EXISTS projects (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_code VARCHAR(32) NOT NULL,
  client_id INT UNSIGNED NOT NULL,
  service_category_id INT UNSIGNED NOT NULL,
  project_name VARCHAR(180) NOT NULL,
  description TEXT NULL,
  start_date DATE NOT NULL,
  renewal_date DATE NOT NULL,
  renewal_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  service_status ENUM('active', 'due_today', 'expired', 'renewed', 'archived') NOT NULL DEFAULT 'active',
  last_renewed_at DATETIME NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_projects_code (project_code),
  INDEX idx_projects_client (client_id),
  INDEX idx_projects_category (service_category_id),
  INDEX idx_projects_status (service_status),
  INDEX idx_projects_renewal_date (renewal_date),
  INDEX idx_projects_status_renewal (service_status, renewal_date),
  CONSTRAINT fk_projects_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_projects_category
    FOREIGN KEY (service_category_id) REFERENCES service_categories(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_projects_created_by
    FOREIGN KEY (created_by) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. PAYMENTS (DECIMAL for monetary precision; never auto-deleted)
CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_code VARCHAR(32) NOT NULL,
  client_id INT UNSIGNED NOT NULL,
  project_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_date DATE NOT NULL,
  payment_method ENUM('bank_transfer', 'upi', 'card', 'cash', 'cheque', 'other') NOT NULL DEFAULT 'bank_transfer',
  transaction_reference VARCHAR(120) NULL,
  payment_status ENUM('paid', 'pending', 'partial', 'refunded') NOT NULL DEFAULT 'paid',
  description VARCHAR(500) NULL,
  recorded_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_code (payment_code),
  INDEX idx_payments_client (client_id),
  INDEX idx_payments_project (project_id),
  INDEX idx_payments_date (payment_date),
  INDEX idx_payments_status (payment_status),
  INDEX idx_payments_ref (transaction_reference),
  CONSTRAINT fk_payments_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_payments_project
    FOREIGN KEY (project_id) REFERENCES projects(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_payments_recorded_by
    FOREIGN KEY (recorded_by) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. RENEWAL HISTORY (preserves every previous and renewed period)
CREATE TABLE IF NOT EXISTS renewal_history (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id INT UNSIGNED NOT NULL,
  client_id INT UNSIGNED NOT NULL,
  action_type ENUM('renewed', 'extended', 'expired', 'initial') NOT NULL DEFAULT 'renewed',
  previous_start_date DATE NOT NULL,
  previous_renewal_date DATE NOT NULL,
  new_start_date DATE NOT NULL,
  new_renewal_date DATE NOT NULL,
  previous_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  renewal_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  notes VARCHAR(500) NULL,
  renewed_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_renewal_history_project (project_id),
  INDEX idx_renewal_history_client (client_id),
  INDEX idx_renewal_history_created (created_at),
  CONSTRAINT fk_renewal_history_project
    FOREIGN KEY (project_id) REFERENCES projects(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_renewal_history_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_renewal_history_admin
    FOREIGN KEY (renewed_by) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. NOTIFICATIONS (deduplicated per project + reminder_stage + target date)
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id INT UNSIGNED NULL,
  client_id INT UNSIGNED NULL,
  type ENUM('upcoming_renewal', 'due_today', 'expired', 'payment', 'activity', 'system') NOT NULL DEFAULT 'system',
  reminder_stage ENUM('upcoming_7d', 'final_1d', 'due_today', 'expired', 'none') NOT NULL DEFAULT 'none',
  target_renewal_date DATE NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  channel ENUM('in_app', 'email', 'whatsapp') NOT NULL DEFAULT 'in_app',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notif_dedupe (project_id, reminder_stage, target_renewal_date),
  INDEX idx_notifications_read (is_read),
  INDEX idx_notifications_type (type),
  INDEX idx_notifications_client (client_id),
  INDEX idx_notifications_created (created_at),
  CONSTRAINT fk_notifications_project
    FOREIGN KEY (project_id) REFERENCES projects(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notifications_client
    FOREIGN KEY (client_id) REFERENCES clients(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. ACTIVITY LOGS (audit trail for admin actions)
CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id INT UNSIGNED NULL,
  description VARCHAR(500) NOT NULL,
  metadata JSON NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_activity_admin (admin_id),
  INDEX idx_activity_entity (entity_type, entity_id),
  INDEX idx_activity_created (created_at),
  CONSTRAINT fk_activity_admin
    FOREIGN KEY (admin_id) REFERENCES admins(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
