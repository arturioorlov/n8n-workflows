# Route support tasks from Telegram and summarize calls

Two entry points share an n8n canvas. Private Telegram requests become versioned tasks in PostgreSQL. A separate post-call webhook sends a transcript to Claude and prepares a private support summary. Both Telegram delivery switches and worker dispatch are off. The task route writes database rows once authorized.

## Telegram setup

1. Use a dedicated Telegram bot. Attach the same credential to the trigger, file download, operator reply and summary nodes. In **Authorize operator**, set `operators` to an array of permitted Telegram user IDs as strings. Empty denies all. Only direct chats where sender and chat match are accepted. Restrict the trigger by user ID as well. Telegram allows one webhook per bot, so isolate testing from production.
2. Run [setup.sql](setup.sql) in a dedicated PostgreSQL database. Supabase users can use its Postgres connection. Assign the database credential to all five Postgres nodes. The runtime role needs USAGE on schema and identity sequence, SELECT, INSERT and UPDATE on the three tables and EXECUTE on both functions.
3. Attach OpenAI credentials to **Transcribe voice** and **Infer intent**. Set the model names in **Authorize operator**. The first must accept [OGG transcription](https://developers.openai.com/api/docs/guides/speech-to-text) and the second must support JSON mode. Send a short private text request. Inspect **Confirm task** and the `task_router.tasks` table. Enable `notify` for bot replies after testing.
4. To forward new tasks to an existing worker, replace the reserved address in **Dispatch to worker**, attach a dedicated Header Auth credential, then enable `dispatch`. The optional POST contains `id`, `revision`, `queue`, `department`, `category`, `brief`, optional photo file ID and forwarded context, status, time and an `eventKey` built from ID and revision. Deduplicate on that key. No operator ID is included in the delivery. Without a worker the five queues are available directly in the database.

| Input | Handling |
| --- | --- |
| /start or /stop | Resume or suspend task changes for the operator |
| Text or voice | Use the request, recent history and available tasks to choose create, revise or clarify |
| Photo | Keep the largest Telegram file ID. With no caption, ask for instructions |
| Forwarded text | Save context and ask for instructions |
| Reply | Resolve the exact original or bot message within the same chat. A revision needs a matching task ID and current revision |

Copywriting, image creation, image editing, video and research use separate branches. Billing, technical and general categories are independent of that assignment. The workflow routes requests to workers. It does not execute their creative work. Use the originating bot to resolve a photo ID if needed. Forwarded audio is treated as context only. The pause check runs before voice download and transcription. Use the allowlist to revoke access completely.

## Post-call setup

Use a unique path and a dedicated inbound Header Auth credential. Point an authenticated relay or [ElevenLabs custom-header webhook](https://elevenlabs.io/docs/eleven-agents/workflows/post-call-webhooks) to it. Configure provider-side custom headers via SDK or API. Verify signatures at a relay when required. n8n checks only the shared header and acknowledges immediately. Assign an Anthropic credential to **Summarize with Claude**. In **Format conversation**, select a [Messages API](https://platform.claude.com/docs/en/api/messages/create) model, enter an internal room ID and enable `notify` only after checking the preview.

For an isolated test POST `{"type":"post_call_transcription","data":{"conversation_id":"demo","metadata":{"call_duration_secs":25},"transcript":[{"role":"user","message":"Can I change the display size?"}]}}` with your configured header. Inspect **Format post-call notice**. The input is capped at 18,000 characters. Invalid results prompt manual review.

The post-call result includes a triage queue (billing, technical or other) and a boolean review flag. Other, ambiguous, clipped and malformed results require human review. These fields are available even with alerts disabled. The call route creates no Telegram tasks.

## Operations

A unique chat and message pair rejects Telegram replays. A failure after receipt can leave an event without an assigned task. Investigate before resubmitting as a new message. Workers should reconcile pending tasks after any delivery failure and mark status by matching ID and revision. Telegram confirmations and worker delivery are separate operations. Post-call events require upstream deduplication.

Review storage and access policies for contact identifiers, transcripts and summaries. Task text, recent context and audio reach OpenAI. Post-call speech text reaches Anthropic. Alerts may contain model-generated sensitive content. Restrict bot access and define a retention policy for events and tasks. Run `node --test workflow.test.cjs` for local checks.
