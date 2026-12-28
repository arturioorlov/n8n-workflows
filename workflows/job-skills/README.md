# Analyze skills in job descriptions

Extract explicit skill requirements from job postings. Keep the supporting excerpt, distinguish required and preferred skills, and count distinct postings per skill.

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **OpenAI chat model**. Keep API keys in n8n Credentials. The account needs access to `gpt-5-mini` for structured responses.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. A parent can also call this workflow after adding rows. The trigger starts a database read and ignores the incoming payload.

The agent uses the connected structured output parser to format results. No external tool connection is required. If switching models, choose one that supports tool calling.

## Data and behavior

Add a job title and description (`body`) to `lab_jobs`. Each page contains ten jobs. Sector and location are optional. Only the first 3,000 characters of each description reach the model. Remove identifying details and contact information first.

**Run summary** ranks skills for this execution and lists explicitly described operational problems. A problem requires its own verbatim excerpt. These findings go to `lab_signals` for [clusters](../clusters/README.md). An ordinary skill requirement alone provides no evidence of a bottleneck.

For skill totals across all runs, use the following query. The JSON in `lab_skills.details` also contains the job title, priority and supporting excerpt. The workflow rejects quotes that do not occur in the corresponding job description after whitespace normalization.

```sql
SELECT body AS skill,
       COUNT(DISTINCT details->>'$.job_id') AS postings,
       GROUP_CONCAT(DISTINCT details->>'$.job_id') AS job_ids
FROM lab_skills
GROUP BY body
ORDER BY postings DESC, skill;
```

## Retry and limits

- Only rows with a null `processed_at` enter the queue. An empty queue stops at the read. Each execution handles up to five pages. Check `pending` in **Run summary** and rerun to drain a backlog.
- **Save results and mark sources** uses a single MySQL transaction and array query parameters. The `lab_processed` primary key blocks duplicate claims. Keep the source IDs stable, never recycle them and run one worker per stream to avoid duplicate model charges.
- A valid empty results array can acknowledge reviewed sources when no finding applies. Invalid results fail before writes. After a failed run, fix the input or model configuration and retry. Earlier committed pages remain complete.
- Model output can vary. Check the evidence before using a result. The tests do not contact MySQL or OpenAI.
