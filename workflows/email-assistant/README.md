# Triage mail and draft replies

The Gmail path classifies each message, guards against low confidence and routes sales enquiries through the most recent eight messages. A second decision selects calendar availability, approved product knowledge or human review. Nothing sends mail to the customer. Label changes, read status changes, draft creation and Telegram notices are independently gated in **Mailbox settings**.

| Queue | Action |
| --- | --- |
| Sales | Check the latest conversation before preparing a draft |
| Clients and Reports | Return a filing plan and optionally label |
| Billing | Request human review and optionally label |
| Other | Optionally label and mark read |
| Low confidence or missing body | Request review without applying a label |

## Setup

1. Use one test Gmail OAuth2 credential for the trigger, Gmail nodes, **List mailbox labels** and **Read conversation**. Grant access for reading, managing labels and creating drafts. Narrow the trigger query before publication. Test against synthetic mail first.
2. Attach an OpenAI credential to **Classify email**, **Choose response path**, **Embed enquiry**, **Draft grounded response** and **Embed approved answers**. Set a [JSON mode](https://developers.openai.com/api/docs/guides/structured-outputs) chat model in **Mailbox settings**. Use the same embedding model in both settings and **Approved answers**. Embeddings must have 1536 dimensions.
3. Run [setup.sql](setup.sql) in a dedicated PostgreSQL database with pgvector available in the search path. Supabase Postgres also works with a direct database connection. Attach both Postgres nodes to this database. The runtime role needs schema USAGE, table SELECT, DELETE and INSERT and function EXECUTE. Keep this table separate from private mail archives.
4. Replace the examples in **Approved answers** with short publishable facts. Run **Refresh knowledge** manually. Each refresh atomically replaces every entry in `mail_assistant.answers`. Check the returned count. Refresh whenever facts or the embedding model change.
5. Attach Google Calendar OAuth2 to **Read availability**. Review the calendar ID, UTC working hours and meeting length. The [FreeBusy query](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query) covers a requested UTC date or the next seven days from tomorrow. It proposes up to three weekday slots, skips busy intervals and never books. Missing data or no slots triggers review. Confirm current availability manually.

## Test and enable actions

With the flags off, send separate test messages about a product return, a demo and a disputed invoice. Inspect **Review plan** for the suggested reply or review reason. Adjust the similarity threshold using your own examples. A verified quote supports review but cannot guarantee every statement in a draft.

* Create the five user labels in Gmail or change the configured names. Set `label` to true to apply them. `readOther` works only with labeling enabled.
* Enable `saveDrafts` to create plain-text drafts on the matching thread. Check the Reply-To address, subject and body before sending. Replays can create additional drafts.
* Set a private `room` and assign a Telegram bot credential. Set `notify` to true for review and draft proposals. Notices contain the Gmail identifier and queue only. They describe proposals and do not confirm draft creation.

OpenAI receives mail content, thread excerpts and approved facts. Use authorized data only. Keep execution logs and drafts private. Run `node --test workflow.test.cjs` for synthetic offline tests. Provider integrations require your own credentials.
