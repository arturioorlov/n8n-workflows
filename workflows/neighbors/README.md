# Find neighboring ideas with cached embeddings

Create and cache OpenAI embeddings, then rank other ideas by cosine similarity to one selected idea. A repeat run skips the API for unchanged texts.

## Run locally

1. From this folder, run `node --test logic.test.cjs` with Node.js 20+ for offline checks. The tests run the workflow's JavaScript with synthetic inputs and mock responses.
2. Select a clean MySQL 8.0.21+ database. Apply [schema.sql](schema.sql), then optionally run [seed.sql](seed.sql) once. The schema can coexist with the other research workflows. The n8n database user needs SELECT, INSERT and UPDATE on the workflow tables.
3. Import [workflow.json](workflow.json) into n8n. Select one MySQL credential on every MySQL node. Use the same database throughout. Choose an OpenAI credential on **Embed texts**. Keep API keys in n8n Credentials. The account needs access to `text-embedding-3-small` for embeddings.
4. Choose **Run manually**. Processing new rows sends text to OpenAI and incurs model charges. Use approved, redacted inputs. The optional daily trigger runs at 07:30 UTC after activation.

## Query and cache

- Add rows to `lab_ideas` or run [idea-extractor](../idea-extractor/README.md) in the same database. Set `baseId` in **Choose base idea**. Zero picks the newest row. A specific ID pins that row as the first vector.
- The comparison pool is the selected idea plus up to 499 other recent ideas. **Prepare embeddings** sends missing or changed texts in groups of 50. The model name is part of the cache check. **Cache embeddings** writes only after the workflow has validated every returned index, vector and batch count.
- **Rank top neighbors** excludes the base ID and saves the top 20 matches in `lab_rankings`. **Show matches** adds their text for review. A lone idea yields an empty list. With no ideas the workflow stops after loading candidates.
- Rankings are snapshots. Re-run for each base you want to refresh after editing the pool. Keep source data stable during a run. A concurrent edit can invalidate a vector between reads and stop the run. Retry after the edit.
- The numeric score measures direction on a scale from −1 to 1. Review proposed duplicates before merging anything. This workflow never deletes ideas.

```sql
SELECT idea_id, model_name, candidate_count, neighbors, ranked_at
FROM lab_rankings ORDER BY ranked_at DESC;
```
