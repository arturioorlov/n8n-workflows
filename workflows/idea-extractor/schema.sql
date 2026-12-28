CREATE TABLE IF NOT EXISTS lab_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  body TEXT NOT NULL,
  title VARCHAR(200) NOT NULL,
  summary TEXT,
  tags VARCHAR(300),
  processed_at DATETIME(6) DEFAULT NULL,
  KEY pending (processed_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lab_ideas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  body VARCHAR(600) NOT NULL,
  details JSON NOT NULL,
  UNIQUE KEY unique_idea (body),
  processed_at DATETIME(6) DEFAULT NULL,
  KEY pending (processed_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lab_processed (
  stream VARCHAR(32) NOT NULL,
  source_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (stream, source_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
