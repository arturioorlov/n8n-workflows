CREATE TABLE IF NOT EXISTS lab_messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  body TEXT NOT NULL,
  parent_id INT UNSIGNED DEFAULT NULL,
  title VARCHAR(200),
  topic VARCHAR(100),
  community VARCHAR(100),
  KEY thread_replies (parent_id, processed_at, id),
  FOREIGN KEY (parent_id) REFERENCES lab_messages(id),
  processed_at DATETIME(6) DEFAULT NULL,
  KEY pending (processed_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lab_signals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  body VARCHAR(600) NOT NULL,
  details JSON NOT NULL,
  processed_at DATETIME(6) DEFAULT NULL,
  KEY pending (processed_at, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lab_processed (
  stream VARCHAR(32) NOT NULL,
  source_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (stream, source_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
