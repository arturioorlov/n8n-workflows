INSERT INTO lab_signals (body, details) VALUES
('CSV exports fail on large reports', JSON_OBJECT('severity', 4, 'frequency', 3, 'source_type', 'review')),
('Search results take too long', JSON_OBJECT('severity', 2, 'frequency', 4, 'source_type', 'discussion')),
('Search times out after filtering', JSON_OBJECT('severity', 3, 'frequency', 2, 'source_type', 'review')),
('Large downloads freeze', JSON_OBJECT('severity', 5, 'frequency', 1, 'source_type', 'discussion')),
('CSV downloads lose rows', JSON_OBJECT('severity', 4, 'frequency', 3, 'source_type', 'review'));
