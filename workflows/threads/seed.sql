INSERT INTO lab_messages (title, topic, community, body)
VALUES ('Exports', 'Data exchange', 'Tools', 'The CSV export times out every Friday.');
SET @exports = LAST_INSERT_ID();
INSERT INTO lab_messages (parent_id, body) VALUES
(@exports, 'Same issue when I export more than 500 rows.'),
(@exports, 'I currently split the report by week.');
INSERT INTO lab_messages (title, topic, community, body)
VALUES ('Search', 'Discovery', 'Tools', 'How can I save my filters?');
SET @search = LAST_INSERT_ID();
INSERT INTO lab_messages (parent_id, body) VALUES (@search, 'I save a browser bookmark as a workaround.');
