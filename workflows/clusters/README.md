# Cluster problem signals into opportunities

Combine signals from reviews, discussions and job postings. Interpret recurring problems with a proposed experiment for each cluster, retaining computed metrics and source links.

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **OpenAI chat model** and **Embed texts**. Keep API keys in n8n Credentials. The account needs access to `gpt-5-mini` for structured responses and `text-embedding-3-small` for embeddings.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. A parent can also call this workflow after adding rows. The trigger starts a database read and ignores the incoming payload.

The agent uses the connected structured output parser to format results. No external tool connection is required. If switching models, choose one that supports tool calling.

## Data and behavior

Use [feedback](../feedback/README.md), [threads](../threads/README.md), [job-skills](../job-skills/README.md) or insert a problem statement into `lab_signals.body` with JSON metadata in `details`. Missing severity and frequency default to one. Source excerpts stay in the database.

One page clusters up to 50 signals using `text-embedding-3-small`. The target count scales with the square root of half the page size, bounded between 2 and 30. A seeded, distance-weighted choice of initial centers and a 20-iteration limit keep runs reproducible for fixed inputs. Identical directions can yield one group.

Inspect `SELECT body, details FROM lab_opportunities`. Each record contains a hypothesis, experiment, limitations, source signal IDs, means of reported severity and frequency, and distinct topics, regions and source types. Clusters are local to each page. A high frequency can include overlapping sources across signals.

## Retry and limits

- Only rows with a null `processed_at` enter the queue. An empty queue stops at the read. Each execution handles up to five pages. Check `pending` in **Run summary** and rerun to drain a backlog.
- **Save results and mark sources** uses a single MySQL transaction and array query parameters. The `lab_processed` primary key blocks duplicate claims. Keep the source IDs stable, never recycle them and run one worker per stream to avoid duplicate model charges.
- Each cluster requires one interpretation. Invalid results fail before writes. After a failed run, fix the input or model configuration and retry. Earlier committed pages remain complete.
- Model output can vary. Check the evidence before using a result. The tests do not contact MySQL or OpenAI.
