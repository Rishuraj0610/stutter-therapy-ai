-- ============================================
--  VoiceWell — Full Database Setup
--  Run: source setup.sql  (in MySQL terminal)
-- ============================================

CREATE DATABASE stutter_db;
USE stutter_db;

-- USERS
CREATE TABLE users (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(100) NOT NULL,
  email     VARCHAR(100) UNIQUE NOT NULL,
  password  VARCHAR(100) NOT NULL,
  age       INT,
  gender    VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DOCTORS
CREATE TABLE doctors (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(100) NOT NULL,
  specialization VARCHAR(150),
  experience     INT DEFAULT 0,
  rating         FLOAT DEFAULT 0.0,
  tags           VARCHAR(255) DEFAULT '',
  avatar_color   VARCHAR(50) DEFAULT '#0d9488'
);

-- APPOINTMENTS
CREATE TABLE appointments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  doctor_id  INT,
  date_time  DATETIME NOT NULL,
  mode       VARCHAR(50) DEFAULT 'Online',
  status     VARCHAR(20) DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)   REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
);

-- PROGRESS TRACKING
CREATE TABLE progress (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  fluency_score    INT DEFAULT 0,
  accuracy_score   INT DEFAULT 0,
  confidence_score INT DEFAULT 0,
  notes            TEXT,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- SEED DOCTORS
INSERT INTO doctors (name, specialization, experience, rating, tags, avatar_color) VALUES
('Dr. Sarah Kapoor',  'Speech-Language Pathologist',   12, 4.9, 'Stuttering,Fluency,Adults',      '#0d9488'),
('Dr. Rahul Verma',   'Clinical Speech Therapist',      8, 4.7, 'Children,Articulation,Anxiety',   '#8b5cf6'),
('Dr. Priya Singh',   'Fluency Disorder Specialist',   15, 4.8, 'Advanced,Group Therapy,CBT',      '#ec4899'),
('Dr. Arjun Mehta',   'Neurogenic Speech Therapist',   10, 4.6, 'Neurogenic,Teen,Confidence',      '#f59e0b');

SELECT 'VoiceWell DB ready! ✅' AS status;
SELECT * FROM doctors;
