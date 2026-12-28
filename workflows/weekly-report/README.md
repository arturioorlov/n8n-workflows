# Weekly highlights from MySQL

Each Monday at 09:00 UTC, rank the preceding complete Monday–Sunday period, build a Markdown brief and store it with a JSON count. The fetch, Markdown loop and persistence stages use an explicit UTC window and a unique key. Manual retries update that same week.

## Set up

1. Run [schema.sql](schema.sql) in a dedicated MySQL 8 database. Use [seed.sql](seed.sql) once for a sample. Supply your own rows in `report_items` with UTC timestamps.
2. Import [workflow.json](workflow.json). Select a MySQL credential in **Fetch** and **Store**. Give it read access on the input table and insert/update access on the output.
3. Run manually and inspect **Return saved report**. With the seed alone the count is two. Rerun and check that `weekly_reports` has a single row for the week. Activate the schedule only when ready.

The report includes up to 20 highest scores, ties ordered by ID. The count covers displayed items. Empty periods write an explicit empty report. To change the ranking, edit **Fetch**. Review titles before distributing the report.
