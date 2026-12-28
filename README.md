# n8n workflows

21 adaptable workflow templates for research, service operations and media production. Each folder includes its own setup guide, a standalone workflow export and offline tests. The workflows are inactive on import. Treat them as starting points and adapt integrations, prompts and error handling to your environment. Most use external services once configured.

## Start with one workflow

1. For a first run with no paid AI, open [Weekly highlights](workflows/weekly-report/README.md) and prepare an empty MySQL 8 database. For semantic search, try [Neighboring ideas](workflows/neighbors/README.md) with the included seed rows.
2. Read the workflow's **Guide** and import its **JSON** from the n8n editor. Use a test instance. Give each Telegram trigger its own bot and choose distinct webhook routes if importing multiple copies.
3. Create credentials **inside n8n**. Use the [node-by-node credential checklist](CONNECTIONS.md) to connect the paths you will run. Configure the non-secret settings listed in the guide, such as a table ID or permitted chat. Keep account-specific copies outside this repository.
4. Run with synthetic inputs. Inspect outputs, write permissions, billing and destination accounts before enabling schedules, notifications or publishing. Inactive workflows can still call providers when run manually.

The examples adapt larger workflows for independent installation. A local database schema replaces private tables. User-supplied credentials replace production connections. Dedicated endpoints or explicit handoffs replace links to a particular deployment.

## Directory

### Mail, voice and support

| Guide | JSON | Connections and dependencies | Result |
| --- | --- | --- | --- |
| [Search indexed mail with source quotes](workflows/email-knowledge/README.md) | [15 nodes](workflows/email-knowledge/workflow.json) | Gmail, PostgreSQL with pgvector, OpenAI | Index mail and answer in a private chat |
| [Route messages and draft replies](workflows/email-assistant/README.md) | [41 nodes](workflows/email-assistant/workflow.json) | Gmail, Calendar, OpenAI, pgvector, optional Telegram | Preview a plan. Opt in to mailbox changes |
| [Review bilingual call summaries](workflows/call-review/README.md) | [15 nodes](workflows/call-review/workflow.json) | ElevenLabs, OpenAI, optional Brevo | Preview a case. Audio and email are opt-in |
| [Route tasks and summarize support calls](workflows/support-router/README.md) | [37 nodes](workflows/support-router/workflow.json) | Telegram, PostgreSQL, OpenAI, Anthropic | Write versioned tasks and review calls. Worker dispatch is opt-in |

### Research and retrieval

| Guide | JSON | Connections and dependencies | Result |
| --- | --- | --- | --- |
| [Turn notes into ideas and experiments](workflows/idea-extractor/README.md) | [13 nodes](workflows/idea-extractor/workflow.json) | MySQL, OpenAI | Store ideas with evidence and next steps |
| [Find similar ideas](workflows/neighbors/README.md) | [14 nodes](workflows/neighbors/workflow.json) | MySQL, OpenAI embeddings | Cache vectors and store ranked neighbors |
| [Read discussions with their replies](workflows/threads/README.md) | [13 nodes](workflows/threads/workflow.json) | MySQL, OpenAI | Store findings linked to source posts |
| [Extract recurring issues from reviews](workflows/feedback/README.md) | [17 nodes](workflows/feedback/workflow.json) | MySQL, OpenAI | Group reviews and persist supported findings |
| [Analyze demand from job postings](workflows/job-skills/README.md) | [13 nodes](workflows/job-skills/workflow.json) | MySQL, OpenAI | Store skills and evidence of unmet needs |
| [Interpret groups of related findings](workflows/clusters/README.md) | [17 nodes](workflows/clusters/workflow.json) | MySQL, OpenAI | Store labeled groups with supporting IDs |

### Creative production and scheduling

| Guide | JSON | Connections and dependencies | Result |
| --- | --- | --- | --- |
| [Review an image and motion brief](workflows/creative-approval/README.md) | [36 nodes](workflows/creative-approval/workflow.json) | Telegram, OpenAI, fal | Approve or revise before image and video rendering |
| [Claim and deliver a video order](workflows/video-queue/README.md) | [18 nodes](workflows/video-queue/workflow.json) | Supabase, fal, Telegram | Submit a paid job, poll, deliver and record its state |
| [Produce a sourced video briefing](workflows/news-avatar/README.md) | [16 nodes](workflows/news-avatar/workflow.json) | Dumpling AI, OpenAI, HeyGen, Google Sheets | Render a briefing and log its sources |
| [Build an illustrated video with captions](workflows/subtitles/README.md) | [35 nodes](workflows/subtitles/workflow.json) | Telegram, OpenAI, HeyGen, ElevenLabs, Python, FFmpeg | Render panels and deliver video and SRT |
| [Turn a long video into scheduled clips](workflows/release-slots/README.md) | [34 nodes](workflows/release-slots/workflow.json) | Telegram, Klap, Google Sheets, optional Blotato | Generate clips and reserve slots. Publishing is opt-in |
| [Review social posts and avoid duplicates](workflows/visual-analysis/README.md) | [25 nodes](workflows/visual-analysis/workflow.json) | Apify, OpenAI, Notion, Telegram | Store analyses and send a summary |

### Ingestion and reporting

| Guide | JSON | Connections and dependencies | Result |
| --- | --- | --- | --- |
| [Discover and extract RSS articles](workflows/feed-digest/README.md) | [18 nodes](workflows/feed-digest/workflow.json) | Airtable, ScrapingBee | Upsert clean text and prepare a writer handoff |
| [Archive public Telegram channel previews](workflows/channel-sync/README.md) | [8 nodes](workflows/channel-sync/workflow.json) | Google Sheets | Update rows by stable post ID |
| [Rank the last complete week](workflows/weekly-report/README.md) | [6 nodes](workflows/weekly-report/workflow.json) | MySQL | Store a repeatable Markdown report |

### Events and operations

| Guide | JSON | Connections and dependencies | Result |
| --- | --- | --- | --- |
| [Relay classified SMS and application events](workflows/event-notice/README.md) | [6 nodes](workflows/event-notice/workflow.json) | Header Auth, Telegram, optional Twilio Function | Acknowledge after delivery |
| [Route failure notifications](workflows/error-notice/README.md) | [6 nodes](workflows/error-notice/workflow.json) | Header Auth or Telegram | Send an incident summary to one destination |

## Run connected workflows

The six research workflows share a compatible MySQL schema. They can run independently or exchange rows through the same database. Apply each participating folder's schema and seed only the synthetic sources you want. The whole collection does not need to be active.

```mermaid
flowchart LR
  notes[Idea extractor] --> ideas[(Ideas)]
  ideas --> ranking[Neighbor ranking]
  posts[Discussion threads] --> evidence[(Signals)]
  reviews[Feedback analysis] --> evidence
  jobs[Job skills] --> evidence
  evidence --> themes[Cluster interpretation]
```

For the mailbox workflows, create separate indexes for unrelated mailboxes. Keep the knowledge chat private. For media jobs, verify the upstream order before retrying a paid render. Look at the **Result** column before enabling a scheduled or event-driven route.

## Verification

The exports target n8n 2.6.2 node definitions. The offline suite uses Node.js 20+ and no package installation. In the repository root, run

```sh
node --test
```

The tests load the exported JavaScript, exercise synthetic cases and check the graphs. Provider responses are simulated. An import check does not verify billing plans, external API permissions, webhook reachability or behavior on your own data.

For deployment prerequisites and handling of private data, read [Setup and privacy](SETUP.md).

