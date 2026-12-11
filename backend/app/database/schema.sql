-- ============================================================================
-- Smart Agriculture Assistant - MySQL 8.0 Database Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS smart_agriculture
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_agriculture;

-- 1. Users
CREATE TABLE IF NOT EXISTS Users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  hashed_password VARCHAR(255) NOT NULL,
  location VARCHAR(150) NULL,
  farm_size_acres DECIMAL(8, 2) NULL,
  primary_crops VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. Disease_Reports
CREATE TABLE IF NOT EXISTS Disease_Reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  image_filename VARCHAR(255) NOT NULL,
  crop_name VARCHAR(100) NULL,
  predicted_disease VARCHAR(160) NOT NULL,
  confidence FLOAT NOT NULL,
  is_healthy BOOLEAN NOT NULL DEFAULT FALSE,
  is_uncertain BOOLEAN NOT NULL DEFAULT FALSE,
  quality_warning TEXT NULL,
  guidance TEXT NOT NULL,
  model_version VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_disease_user FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_disease_user_created (user_id, created_at)
) ENGINE=InnoDB;

-- 3. Crop_Recommendations
CREATE TABLE IF NOT EXISTS Crop_Recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  nitrogen FLOAT NOT NULL,
  phosphorus FLOAT NOT NULL,
  potassium FLOAT NOT NULL,
  ph FLOAT NOT NULL,
  temperature FLOAT NOT NULL,
  humidity FLOAT NOT NULL,
  rainfall FLOAT NOT NULL,
  recommended_crop VARCHAR(100) NOT NULL,
  confidence FLOAT NOT NULL,
  top_alternatives_json TEXT NULL,
  cultivation_guidance TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_crop_user FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_crop_user_created (user_id, created_at)
) ENGINE=InnoDB;

-- 4. Weather_Reports
CREATE TABLE IF NOT EXISTS Weather_Reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  location VARCHAR(180) NOT NULL,
  latitude FLOAT NULL,
  longitude FLOAT NULL,
  temperature_c FLOAT NOT NULL,
  humidity FLOAT NOT NULL,
  rainfall_mm FLOAT NOT NULL DEFAULT 0.0,
  condition_text VARCHAR(120) NOT NULL,
  advisory TEXT NOT NULL,
  provider VARCHAR(60) NOT NULL,
  fetched_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_weather_user FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_weather_user_fetched (user_id, fetched_at)
) ENGINE=InnoDB;

-- 5. Chat_History
CREATE TABLE IF NOT EXISTS Chat_History (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  user_message TEXT NOT NULL,
  bot_response TEXT NOT NULL,
  sources_json TEXT NULL,
  llm_provider VARCHAR(60) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE,
  INDEX idx_chat_user_created (user_id, created_at)
) ENGINE=InnoDB;
