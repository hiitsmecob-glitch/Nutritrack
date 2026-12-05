-- =============================================================================
-- NutriTrack: Complete DDL + Sample Data + Analytical Queries + Indexing
-- Scope: Barangay Pugay, San Jose, Camarines Sur (single-barangay deployment)
-- MySQL 8.0.16+ (InnoDB) - Executable script
-- =============================================================================

CREATE DATABASE IF NOT EXISTS nutritrack
  CHARACTER SET UTF8MB4
  COLLATE utf8mb4_unicode_ci;

USE nutritrack;

-- Drop tables in reverse dependency order (for clean re-runs)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS follow_up;
DROP TABLE IF EXISTS feeding_attendance;
DROP TABLE IF EXISTS feeding_program;
DROP TABLE IF EXISTS measurement;
DROP TABLE IF EXISTS assessment;
DROP TABLE IF EXISTS nutrition_status;
DROP TABLE IF EXISTS child_guardian;
DROP TABLE IF EXISTS guardian;
DROP TABLE IF EXISTS child;
DROP TABLE IF EXISTS user_account;
DROP TABLE IF EXISTS barangay;
SET FOREIGN_KEY_CHECKS = 1;

-- =============================================================================
-- 3.1 DATABASE AND TABLE CREATION (BCNF Schema)
-- NOTE: The barangay table is retained to preserve normalization (3NF/BCNF)
-- and to allow future expansion, but the current deployment contains exactly
-- one row: Barangay Pugay, San Jose, Camarines Sur.
-- =============================================================================

CREATE TABLE barangay (
  barangay_id   CHAR(36)     PRIMARY KEY,
  barangay_name VARCHAR(100) NOT NULL,
  municipality  VARCHAR(100) NOT NULL,
  province      VARCHAR(100) NOT NULL,
  CONSTRAINT uq_barangay_location
    UNIQUE (barangay_name, municipality, province)
) ENGINE = InnoDB;

CREATE TABLE user_account (
  user_id       CHAR(36)     PRIMARY KEY,
  barangay_id   CHAR(36)     NOT NULL,
  username      VARCHAR(50)  NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(30)  NOT NULL,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_user_username UNIQUE (username),
  CONSTRAINT uq_user_email    UNIQUE (email),
  CONSTRAINT fk_user_barangay
    FOREIGN KEY (barangay_id) REFERENCES barangay(barangay_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_user_role
    CHECK (role IN ('BNS', 'HEALTH_WORKER', 'ADMIN'))
) ENGINE = InnoDB;

CREATE TABLE child (
  child_id    CHAR(36)     PRIMARY KEY,
  barangay_id CHAR(36)     NOT NULL,
  first_name  VARCHAR(80)  NOT NULL,
  middle_name VARCHAR(80),
  last_name   VARCHAR(80)  NOT NULL,
  birth_date  DATE         NOT NULL,
  sex         CHAR(1)      NOT NULL,
  address     VARCHAR(255) NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_child_barangay
    FOREIGN KEY (barangay_id) REFERENCES barangay(barangay_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_child_sex
    CHECK (sex IN ('M', 'F')),
  CONSTRAINT chk_child_birth_date
CHECK (birth_date IS NOT NULL)
) ENGINE = InnoDB;

CREATE TABLE guardian (
  guardian_id    CHAR(36)     PRIMARY KEY,
  first_name     VARCHAR(80)  NOT NULL,
  last_name      VARCHAR(80)  NOT NULL,
  contact_number VARCHAR(30),
  address        VARCHAR(255) NOT NULL
) ENGINE = InnoDB;

CREATE TABLE child_guardian (
  child_id          CHAR(36)    NOT NULL,
  guardian_id       CHAR(36)    NOT NULL,
  relationship_type VARCHAR(40) NOT NULL,
  is_primary        BOOLEAN     NOT NULL DEFAULT FALSE,
  CONSTRAINT pk_child_guardian PRIMARY KEY (child_id, guardian_id),
  CONSTRAINT fk_child_guardian_child
    FOREIGN KEY (child_id) REFERENCES child(child_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_child_guardian_guardian
    FOREIGN KEY (guardian_id) REFERENCES guardian(guardian_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_guardian_relationship
    CHECK (relationship_type IN (
      'MOTHER', 'FATHER', 'GRANDPARENT', 'RELATIVE', 'FOSTER_PARENT', 'OTHER'
    ))
) ENGINE = InnoDB;

CREATE TABLE nutrition_status (
  status_id   SMALLINT AUTO_INCREMENT PRIMARY KEY,
  status_name VARCHAR(50) NOT NULL,
  description TEXT,
  CONSTRAINT uq_status_name UNIQUE (status_name)
) ENGINE = InnoDB;

CREATE TABLE assessment (
  assessment_id   CHAR(36)  PRIMARY KEY,
  child_id        CHAR(36)  NOT NULL,
  recorded_by     CHAR(36)  NOT NULL,
  status_id       SMALLINT  NOT NULL,
  assessment_date DATE      NOT NULL,
  notes           TEXT,
  CONSTRAINT fk_assessment_child
    FOREIGN KEY (child_id) REFERENCES child(child_id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_assessment_user
    FOREIGN KEY (recorded_by) REFERENCES user_account(user_id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_assessment_status
    FOREIGN KEY (status_id) REFERENCES nutrition_status(status_id)
    ON DELETE RESTRICT,
  CONSTRAINT uq_child_assessment_date
    UNIQUE (child_id, assessment_date)
) ENGINE = InnoDB;

CREATE TABLE measurement (
  assessment_id CHAR(36)     PRIMARY KEY,
  weight_kg     DECIMAL(5,2) NOT NULL,
  height_cm     DECIMAL(5,2) NOT NULL,
  muac_cm       DECIMAL(5,2),
  CONSTRAINT fk_measurement_assessment
    FOREIGN KEY (assessment_id) REFERENCES assessment(assessment_id)
    ON DELETE CASCADE,
  CONSTRAINT chk_weight_positive
    CHECK (weight_kg > 0 AND weight_kg <= 200),
  CONSTRAINT chk_height_positive
    CHECK (height_cm > 0 AND height_cm <= 250),
  CONSTRAINT chk_muac_valid
    CHECK (muac_cm IS NULL OR (muac_cm > 0 AND muac_cm <= 100))
) ENGINE = InnoDB;

CREATE TABLE feeding_program (
  program_id     CHAR(36)     PRIMARY KEY,
  barangay_id    CHAR(36)     NOT NULL,
  program_name   VARCHAR(150) NOT NULL,
  start_date     DATE         NOT NULL,
  end_date       DATE,
  program_status VARCHAR(20)  NOT NULL DEFAULT 'PLANNED',
  CONSTRAINT fk_program_barangay
    FOREIGN KEY (barangay_id) REFERENCES barangay(barangay_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_program_dates
    CHECK (end_date IS NULL OR end_date >= start_date),
  CONSTRAINT chk_program_status
    CHECK (program_status IN ('PLANNED', 'ONGOING', 'COMPLETED', 'CANCELLED'))
) ENGINE = InnoDB;

CREATE TABLE feeding_attendance (
  program_id         CHAR(36)    NOT NULL,
  child_id           CHAR(36)    NOT NULL,
  attendance_date    DATE        NOT NULL,
  attendance_status  VARCHAR(20) NOT NULL,
  remarks            TEXT,
  CONSTRAINT pk_feeding_attendance
    PRIMARY KEY (program_id, child_id, attendance_date),
  CONSTRAINT fk_attendance_program
    FOREIGN KEY (program_id) REFERENCES feeding_program(program_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_attendance_child
    FOREIGN KEY (child_id) REFERENCES child(child_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_attendance_status
    CHECK (attendance_status IN ('PRESENT', 'ABSENT', 'EXCUSED'))
) ENGINE = InnoDB;

CREATE TABLE follow_up (
  follow_up_id   CHAR(36)    PRIMARY KEY,
  child_id       CHAR(36)    NOT NULL,
  assessment_id  CHAR(36),
  recorded_by    CHAR(36)    NOT NULL,
  follow_up_date DATE        NOT NULL,
  action_type    VARCHAR(50) NOT NULL,
  outcome        TEXT,
  CONSTRAINT fk_followup_child
    FOREIGN KEY (child_id) REFERENCES child(child_id)
    ON DELETE RESTRICT,
  CONSTRAINT fk_followup_assessment
    FOREIGN KEY (assessment_id) REFERENCES assessment(assessment_id)
    ON DELETE SET NULL,
  CONSTRAINT fk_followup_user
    FOREIGN KEY (recorded_by) REFERENCES user_account(user_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_followup_action
    CHECK (action_type IN (
      'HOME_VISIT', 'REFERRAL', 'FEEDING_SUPPORT', 'REASSESSMENT', 'OTHER'
    ))
) ENGINE = InnoDB;

-- =============================================================================
-- 3.2 SAMPLE DATA (Barangay Pugay, San Jose, Camarines Sur)
-- =============================================================================

-- Barangay (single record: the deployment scope of NutriTrack)
INSERT INTO barangay (barangay_id, barangay_name, municipality, province) VALUES
('b1111111-1111-1111-1111-111111111111', 'Pugay', 'San Jose', 'Camarines Sur');

-- Users (all belong to Barangay Pugay)
INSERT INTO user_account (user_id, barangay_id, username, email, password_hash, role) VALUES
('u1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111',
 'bns_pugay1', 'bns.pugay1@example.org', 'sample_hash_bns1', 'BNS'),
('u2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111',
 'hw_pugay', 'hw.pugay@example.org', 'sample_hash_hw1', 'HEALTH_WORKER'),
('u3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111',
 'bns_pugay2', 'bns.pugay2@example.org', 'sample_hash_bns2', 'BNS');

-- Children (all residents of Barangay Pugay)
INSERT INTO child (child_id, barangay_id, first_name, middle_name, last_name, birth_date, sex, address) VALUES
('c1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111',
 'Juan', 'Dela', 'Cruz', '2023-04-10', 'M', 'Purok 1, Pugay, San Jose, Camarines Sur'),
('c2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111',
 'Maria', 'Santos', 'Reyes', '2022-08-15', 'F', 'Purok 2, Pugay, San Jose, Camarines Sur'),
('c3333333-3333-3333-3333-333333333333', 'b1111111-1111-1111-1111-111111111111',
 'Pedro', NULL, 'Garcia', '2024-01-20', 'M', 'Purok 3, Pugay, San Jose, Camarines Sur'),
('c4444444-4444-4444-4444-444444444444', 'b1111111-1111-1111-1111-111111111111',
 'Ana', 'Lopez', 'Mendoza', '2023-11-05', 'F', 'Purok 4, Pugay, San Jose, Camarines Sur');

-- Guardians
INSERT INTO guardian (guardian_id, first_name, last_name, contact_number, address) VALUES
('g1111111-1111-1111-1111-111111111111', 'Maria', 'Dela Cruz', '09123456789', 'Purok 1, Pugay, San Jose, Camarines Sur'),
('g2222222-2222-2222-2222-222222222222', 'Jose', 'Reyes', '09187654321', 'Purok 2, Pugay, San Jose, Camarines Sur'),
('g3333333-3333-3333-3333-333333333333', 'Elena', 'Garcia', '09234567890', 'Purok 3, Pugay, San Jose, Camarines Sur'),
('g4444444-4444-4444-4444-444444444444', 'Rosa', 'Mendoza', '09345678901', 'Purok 4, Pugay, San Jose, Camarines Sur');

-- Child-Guardian relationships
INSERT INTO child_guardian (child_id, guardian_id, relationship_type, is_primary) VALUES
('c1111111-1111-1111-1111-111111111111', 'g1111111-1111-1111-1111-111111111111', 'MOTHER', TRUE),
('c2222222-2222-2222-2222-222222222222', 'g2222222-2222-2222-2222-222222222222', 'FATHER', TRUE),
('c3333333-3333-3333-3333-333333333333', 'g3333333-3333-3333-3333-333333333333', 'MOTHER', TRUE),
('c4444444-4444-4444-4444-444444444444', 'g4444444-4444-4444-4444-444444444444', 'MOTHER', TRUE),
('c1111111-1111-1111-1111-111111111111', 'g2222222-2222-2222-2222-222222222222', 'RELATIVE', FALSE);

-- Nutrition Statuses
INSERT INTO nutrition_status (status_name, description) VALUES
('NORMAL', 'Within the expected nutrition classification'),
('UNDERWEIGHT', 'Weight-for-age below normal range'),
('STUNTED', 'Height-for-age below normal range'),
('WASTED', 'Weight-for-height below normal range'),
('OVERWEIGHT', 'Weight-for-height above normal range');

-- Assessments
INSERT INTO assessment (assessment_id, child_id, recorded_by, status_id, assessment_date, notes) VALUES
('a1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111',
 'u1111111-1111-1111-1111-111111111111', 1, '2025-06-15', 'Routine nutrition assessment'),
('a2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222',
 'u1111111-1111-1111-1111-111111111111', 2, '2025-06-20', 'Initial assessment - underweight noted'),
('a3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333',
 'u2222222-2222-2222-2222-222222222222', 1, '2025-07-01', 'Well-nourished infant'),
('a4444444-4444-4444-4444-444444444444', 'c2222222-2222-2222-2222-222222222222',
 'u1111111-1111-1111-1111-111111111111', 2, '2025-09-10', 'Follow-up assessment still underweight'),
('a5555555-5555-5555-5555-555555555555', 'c4444444-4444-4444-4444-444444444444',
 'u3333333-3333-3333-3333-333333333333', 3, '2025-08-05', 'Stunting observed');

-- Measurements
INSERT INTO measurement (assessment_id, weight_kg, height_cm, muac_cm) VALUES
('a1111111-1111-1111-1111-111111111111', 12.50, 88.40, 15.20),
('a2222222-2222-2222-2222-222222222222',  9.80, 85.00, 12.50),
('a3333333-3333-3333-3333-333333333333',  8.20, 72.00, 14.00),
('a4444444-4444-4444-4444-444444444444', 10.10, 87.50, 12.80),
('a5555555-5555-5555-5555-555555555555', 11.00, 82.00, 13.50);

-- Feeding Programs
INSERT INTO feeding_program (program_id, barangay_id, program_name, start_date, end_date, program_status) VALUES
('p1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111',
 'Supplementary Feeding Program 2025', '2025-07-01', '2025-12-31', 'ONGOING'),
('p2222222-2222-2222-2222-222222222222', 'b1111111-1111-1111-1111-111111111111',
 'Hot Meal Program Q3', '2025-07-15', '2025-09-30', 'COMPLETED');

-- Feeding Attendance
INSERT INTO feeding_attendance (program_id, child_id, attendance_date, attendance_status, remarks) VALUES
('p1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', '2025-07-05', 'PRESENT', NULL),
('p1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', '2025-07-12', 'PRESENT', NULL),
('p1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222', '2025-07-05', 'PRESENT', 'Priority underweight'),
('p1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222', '2025-07-12', 'ABSENT', 'Sick'),
('p1111111-1111-1111-1111-111111111111', 'c3333333-3333-3333-3333-333333333333', '2025-07-05', 'PRESENT', NULL),
('p2222222-2222-2222-2222-222222222222', 'c4444444-4444-4444-4444-444444444444', '2025-08-01', 'PRESENT', NULL),
('p2222222-2222-2222-2222-222222222222', 'c4444444-4444-4444-4444-444444444444', '2025-08-08', 'EXCUSED', 'Family emergency');

-- Follow-ups
INSERT INTO follow_up (follow_up_id, child_id, assessment_id, recorded_by, follow_up_date, action_type, outcome) VALUES
('f1111111-1111-1111-1111-111111111111', 'c2222222-2222-2222-2222-222222222222',
 'a2222222-2222-2222-2222-222222222222', 'u1111111-1111-1111-1111-111111111111',
 '2025-07-05', 'HOME_VISIT', 'Counseled mother on complementary feeding'),
('f2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222',
 'a4444444-4444-4444-4444-444444444444', 'u2222222-2222-2222-2222-222222222222',
 '2025-09-15', 'FEEDING_SUPPORT', 'Enrolled in supplementary feeding'),
('f3333333-3333-3333-3333-333333333333', 'c4444444-4444-4444-4444-444444444444',
 'a5555555-5555-5555-5555-555555555555', 'u3333333-3333-3333-3333-333333333333',
 '2025-08-20', 'REFERRAL', 'Referred to RHU for further evaluation');

-- =============================================================================
-- 3.3 ANALYTICAL QUERIES
-- =============================================================================

-- Query 1: Child Assessment Record (latest measurements + status)
-- Purpose: Display each child’s assessment date, nutrition status, weight, height, MUAC
SELECT
  c.child_id,
  CONCAT(c.first_name, ' ', COALESCE(c.middle_name, ''), ' ', c.last_name) AS child_name,
  c.birth_date,
  a.assessment_date,
  ns.status_name,
  m.weight_kg,
  m.height_cm,
  m.muac_cm
FROM child AS c
JOIN assessment AS a ON a.child_id = c.child_id
JOIN nutrition_status AS ns ON ns.status_id = a.status_id
JOIN measurement AS m ON m.assessment_id = a.assessment_id
ORDER BY a.assessment_date DESC;

-- Query 2: Count children by nutrition status (distinct children)
SELECT
  ns.status_name,
  COUNT(DISTINCT a.child_id) AS child_count
FROM assessment AS a
JOIN nutrition_status AS ns ON ns.status_id = a.status_id
GROUP BY ns.status_name
ORDER BY child_count DESC;

-- Query 3: Children currently classified as UNDERWEIGHT, STUNTED or WASTED (latest assessment)
SELECT
  c.child_id,
  CONCAT(c.first_name, ' ', c.last_name) AS child_name,
  TIMESTAMPDIFF(MONTH, c.birth_date, CURDATE()) AS age_months,
  ns.status_name,
  a.assessment_date,
  m.weight_kg,
  m.height_cm
FROM child c
JOIN assessment a ON a.child_id = c.child_id
JOIN nutrition_status ns ON ns.status_id = a.status_id
JOIN measurement m ON m.assessment_id = a.assessment_id
WHERE ns.status_name IN ('UNDERWEIGHT', 'STUNTED', 'WASTED')
  AND a.assessment_date = (
    SELECT MAX(a2.assessment_date)
    FROM assessment a2
    WHERE a2.child_id = c.child_id
  )
ORDER BY ns.status_name, c.last_name;

-- Query 4: Feeding program attendance rate per program
SELECT
  fp.program_name,
  fp.program_status,
  COUNT(*) AS total_records,
  SUM(CASE WHEN fa.attendance_status = 'PRESENT' THEN 1 ELSE 0 END) AS present_count,
  ROUND(
    100.0 * SUM(CASE WHEN fa.attendance_status = 'PRESENT' THEN 1 ELSE 0 END) / COUNT(*),
    2
  ) AS attendance_rate_pct
FROM feeding_program fp
JOIN feeding_attendance fa ON fa.program_id = fp.program_id
GROUP BY fp.program_id, fp.program_name, fp.program_status
ORDER BY attendance_rate_pct DESC;

-- Query 5: Follow-up actions summary by type and outcome presence
SELECT
  action_type,
  COUNT(*) AS total_followups,
  SUM(CASE WHEN outcome IS NOT NULL AND outcome <> '' THEN 1 ELSE 0 END) AS with_outcome
FROM follow_up
GROUP BY action_type
ORDER BY total_followups DESC;

-- Query 6: Children with no assessment in the last 90 days (monitoring gap)
-- NOTE: barangay_name is constant in the single-barangay deployment; the join is
-- kept so the query still works if more barangays are added later.
SELECT
  c.child_id,
  CONCAT(c.first_name, ' ', c.last_name) AS child_name,
  b.barangay_name,
  MAX(a.assessment_date) AS last_assessment_date,
  DATEDIFF(CURDATE(), MAX(a.assessment_date)) AS days_since_last
FROM child c
JOIN barangay b ON b.barangay_id = c.barangay_id
LEFT JOIN assessment a ON a.child_id = c.child_id
GROUP BY c.child_id, c.first_name, c.last_name, b.barangay_name
HAVING last_assessment_date IS NULL
    OR days_since_last > 90
ORDER BY days_since_last DESC;

-- Query 7: Primary guardian contact list for children needing follow-up
SELECT
  CONCAT(c.first_name, ' ', c.last_name) AS child_name,
  ns.status_name,
  CONCAT(g.first_name, ' ', g.last_name) AS primary_guardian,
  g.contact_number,
  cg.relationship_type
FROM child c
JOIN assessment a ON a.child_id = c.child_id
JOIN nutrition_status ns ON ns.status_id = a.status_id
JOIN child_guardian cg ON cg.child_id = c.child_id AND cg.is_primary = TRUE
JOIN guardian g ON g.guardian_id = cg.guardian_id
WHERE ns.status_name IN ('UNDERWEIGHT', 'STUNTED', 'WASTED')
  AND a.assessment_date = (
    SELECT MAX(a2.assessment_date) FROM assessment a2 WHERE a2.child_id = c.child_id
  )
ORDER BY ns.status_name, child_name;

-- =============================================================================
-- PHASE 4. PERFORMANCE TUNING - INDEXES
-- =============================================================================

-- NOTE: InnoDB automatically indexes every FOREIGN KEY column, and the
-- UNIQUE (child_id, assessment_date) constraint already creates an index that
-- serves "latest assessment per child" lookups. Indexes on those columns are
-- therefore NOT repeated here. Only indexes that add new access paths are created.

-- 1. Date-range reports and ORDER BY assessment_date (Query 1, monthly reports)
CREATE INDEX idx_assessment_date
  ON assessment (assessment_date);

-- 2. Attendance reports by date and status (Query 4, daily attendance sheets)
CREATE INDEX idx_attendance_date_status
  ON feeding_attendance (attendance_date, attendance_status);

-- 3. Follow-up history of one child, newest first
CREATE INDEX idx_followup_child_date
  ON follow_up (child_id, follow_up_date DESC);

-- 4. Searching for a child by name (search function of the system)
CREATE INDEX idx_child_name
  ON child (last_name, first_name);

-- =============================================================================
-- PHASE 4. EXPLAIN / PERFORMANCE CHECK (run these after loading data)
-- =============================================================================

-- Example A: Before/After for Query 3 style (latest assessment + status filter)
-- To compare plans: run this EXPLAIN BEFORE executing the index statements above
-- (or DROP the indexes), then run it again AFTER they exist.

EXPLAIN
SELECT
  c.child_id,
  CONCAT(c.first_name, ' ', c.last_name) AS child_name,
  ns.status_name,
  a.assessment_date
FROM child c
JOIN assessment a ON a.child_id = c.child_id
JOIN nutrition_status ns ON ns.status_id = a.status_id
WHERE ns.status_name IN ('UNDERWEIGHT', 'STUNTED')
  AND a.assessment_date = (
    SELECT MAX(a2.assessment_date)
    FROM assessment a2
    WHERE a2.child_id = c.child_id
  );

-- Example B: Attendance aggregation
EXPLAIN
SELECT
  fp.program_name,
  COUNT(*) AS total_records,
  SUM(CASE WHEN fa.attendance_status = 'PRESENT' THEN 1 ELSE 0 END) AS present_count
FROM feeding_program fp
JOIN feeding_attendance fa ON fa.program_id = fp.program_id
GROUP BY fp.program_id, fp.program_name;

-- For actual runtime measurements (MySQL 8.0.18+):
-- EXPLAIN ANALYZE
-- SELECT ... (same queries as above);

-- =============================================================================
-- END OF SCRIPT
-- =============================================================================
