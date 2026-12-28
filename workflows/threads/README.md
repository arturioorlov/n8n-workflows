# Extract signals from discussion threads

Group root posts with replies, extract evidence-backed signals, and keep a link to each message that supports the finding.

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **OpenAI chat model**. Keep API keys in n8n Credentials. The account needs access to `gpt-5-mini` for structured responses.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. A parent can also call this workflow after adding rows. The trigger starts a database read and ignores the incoming payload.

The agent uses the connected structured output parser to format results. No external tool connection is required. If switching models, choose one that supports tool calling.

## Data and behavior

Load posts in `lab_messages` with `parent_id` null. Set each reply's `parent_id` to its root post, including nested replies. Titles, topics and community labels are optional. Supply approved text from your own ingestion pipeline. This workflow starts from stored discussions.

One page holds up to 25 roots and eight pending replies per root. The model sees up to 600 characters from each post and 300 per reply. Extra replies stay queued. If a new reply arrives later, the previously processed post returns as context only. The workflow rejects references to old posts and unrelated threads.

Inspect `SELECT id, body, details FROM lab_signals ORDER BY id`. Each row includes severity, distinct source count, topic and region sets, solution gaps and up to three short source excerpts. IDs are scoped to the source type. Use [clusters](../clusters/README.md) against the same database to analyze these rows. This handoff avoids storing a deployment-specific workflow ID.

## Retry and limits

- Only rows with a null `processed_at` enter the queue. An empty queue stops at the read. Each execution handles up to five pages. Check `pending` in **Run summary** and rerun to drain a backlog.
- **Save results and mark sources** uses a single MySQL transaction and array query parameters. The `lab_processed` primary key blocks duplicate claims. Keep the source IDs stable, never recycle them and run one worker per stream to avoid duplicate model charges.
- A valid empty results array can acknowledge reviewed sources when no finding applies. Invalid results fail before writes. After a failed run, fix the input or model configuration and retry. Earlier committed pages remain complete.
- Model output can vary. Check the evidence before using a result. The tests do not contact MySQL or OpenAI.
