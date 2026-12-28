# Search a Gmail archive with citations

Index matching messages and ask questions from a private n8n chat. Answers include message IDs, passage numbers, subjects and exact quotes. A weak match or unverifiable quote returns “No supported answer in this mailbox.” Matching text confirms that a quote exists. Review whether the answer follows from it.

## Connect

1. Use a dedicated PostgreSQL database with [pgvector](https://github.com/pgvector/pgvector) in the public schema. Run [setup.sql](setup.sql) as an authorized owner. Attach both Postgres nodes. A separate runtime role needs schema USAGE, table SELECT, INSERT and DELETE, and EXECUTE on the function.
2. Create a Gmail label named **knowledge**. Attach the same Gmail OAuth2 account to both Gmail nodes. Set a filter to label incoming material you may index. The trigger polls for new arrivals. Applying a label later does not provide a historical backfill.
3. Attach one OpenAI credential to all three HTTP Request nodes. Check the [embedding model](https://developers.openai.com/api/docs/guides/embeddings) in **Chunk message** and **Prepare question**. Both must use the same model and 1536 dimensions. Reindex after a change. The chat model in **Prepare question** must support Chat Completions JSON mode.
4. Use a test mailbox. Send a matching message with “Unopened products may be returned within 30 days.” Run the Gmail path and check the indexed count. In **Private mailbox chat**, ask “How many days do I have for returns?” Compare the quote and ID with Gmail. Try an unrelated question. Tune the cosine threshold in **Prepare question** on examples.

## Data and limits

The loader extracts text, falls back to stripped HTML, skips empty bodies and rejects messages above 90,000 UTF-16 units. It splits by paragraph or word when possible, with a 160-character overlap. A database function replaces every passage for that Gmail message under a transaction lock. The query ranks up to six passages by cosine similarity.

Give each mailbox its own database. Anyone with access to this chat can search the entire index. Keep public chat disabled. Gmail contents and questions reach OpenAI. PostgreSQL retains plaintext and vectors until removed. Gmail deletion or relabeling does not propagate. Delete stale rows by message_id and restrict execution history and backups accordingly.

Run `node --test workflow.test.cjs` for offline checks. Database, Gmail and model calls need separate integration tests.
