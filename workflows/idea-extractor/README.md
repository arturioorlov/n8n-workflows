# Extract ideas from research notes

Turn notes into testable ideas with references, a rationale and a next experiment. Outputs also feed [neighbors](../neighbors/README.md).

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **OpenAI chat model**. Keep API keys in n8n Credentials. The account needs access to `gpt-5-mini` for structured responses.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. The optional daily trigger runs at 07:00 UTC after activation.

## Data and behavior

Insert a title and body in `lab_notes`. Summary and tags are optional. **Prepare evidence** sends up to ten notes per page with at most 4,500 body characters and 800 summary code units per note.

Inspect `SELECT id, body, details FROM lab_ideas ORDER BY id`. The title is stored in `body`. The JSON contains `source_ids`, `rationale` and `experiment`. Duplicate titles within a page merge references. Across pages the database keeps the first record under its text collation. The run summary shows candidates before database deduplication. Semantic matches remain separate for review.

## Retry and limits

- Only rows with a null `processed_at` enter the queue. An empty queue stops at the read. Each execution handles up to five pages. Check `pending` in **Run summary** and rerun to drain a backlog.
- **Save results and mark sources** uses a single MySQL transaction and array query parameters. The `lab_processed` primary key blocks duplicate claims. Keep the source IDs stable, never recycle them and run one worker per stream to avoid duplicate model charges.
- A valid empty results array can acknowledge reviewed sources when no finding applies. Invalid results fail before writes. After a failed run, fix the input or model configuration and retry. Earlier committed pages remain complete.
- Model output can vary. Check the evidence before using a result. The tests do not contact MySQL or OpenAI.
