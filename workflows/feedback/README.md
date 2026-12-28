# Find recurring issues in reviews

Embed customer reviews, group similar reports with cosine clustering and extract supported issues from each group. Keep evidence and solution gaps for further analysis.

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **OpenAI chat model** and **Embed texts**. Keep API keys in n8n Credentials. The account needs access to `gpt-5-mini` for structured responses and `text-embedding-3-small` for embeddings.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. The optional daily trigger runs at 07:00 UTC after activation.

## Data and behavior

Insert reviews into `lab_reviews`. Only `body` is required. Product, topic, region and a 1–5 rating provide context. The workflow embeds up to 40 reviews per page with `text-embedding-3-small`. It sends up to 1,400 characters per embedding and 1,200 review characters to the chat model.

**Cluster by cosine** targets one group per five reviews, rounded up. Repeated directions can reduce that count. It assigns items and recomputes centers for up to 20 iterations, then removes the vectors. Each group can yield several distinct findings. Frequencies count unique review IDs.

Inspect `SELECT id, body, details FROM lab_signals ORDER BY id`. Each row includes severity, distinct source count, topic and region sets, solution gaps and up to three short source excerpts. IDs are scoped to the source type. Use [clusters](../clusters/README.md) against the same database to analyze these rows. This handoff avoids storing a deployment-specific workflow ID.

## Retry and limits

- Only rows with a null `processed_at` enter the queue. An empty queue stops at the read. Each execution handles up to five pages. Check `pending` in **Run summary** and rerun to drain a backlog.
- **Save results and mark sources** uses a single MySQL transaction and array query parameters. The `lab_processed` primary key blocks duplicate claims. Keep the source IDs stable, never recycle them and run one worker per stream to avoid duplicate model charges.
- A valid empty results array can acknowledge reviewed sources when no finding applies. Invalid results fail before writes. After a failed run, fix the input or model configuration and retry. Earlier committed pages remain complete.
- Model output can vary. Check the evidence before using a result. The tests do not contact MySQL or OpenAI.
