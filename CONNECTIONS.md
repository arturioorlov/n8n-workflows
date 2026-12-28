# Credential checklist

Use this list while connecting a workflow. Each row groups nodes that can share a credential **within that workflow**. Create a separate secret for every inbound route. For outgoing Header Auth, keep a separate credential per provider and destination. If a row includes Bearer or Key, include that prefix followed by a space in the credential value. Never paste secrets into expressions or Markdown.

The list includes optional delivery, recording and publishing paths. Leave unused paths switched off. Follow each folder's setup guide for resource IDs, tables, permissions and activation. In the editor, check the recipients and accounts before running any node.

## Mail, voice and support

### [Search indexed mail with source quotes](workflows/email-knowledge/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Gmail OAuth2 | `New matching email`, `Read full message` |
| OpenAI API | `Embed all passages`, `Embed question`, `Answer from excerpts` |
| Postgres | `Replace message index`, `Rank matching passages` |

### [Route messages and draft replies](workflows/email-assistant/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Gmail OAuth2 | `New matching email`, `Read full message`, `List mailbox labels`, `Label message`, `Mark as read`, `Read conversation`, `Create threaded draft` |
| OpenAI API | `Classify email`, `Choose response path`, `Embed enquiry`, `Draft grounded response`, `Embed approved answers` |
| Google Calendar OAuth2 | `Read availability` |
| Postgres | `Search approved answers`, `Refresh answer index` |
| Telegram API | `Telegram review notice` |

### [Review bilingual call summaries](workflows/call-review/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Inbound Header Auth · choose a dedicated shared secret | `Post-call event` |
| Header Auth · ElevenLabs · `xi-api-key` | `Fetch full conversation`, `Download recording` |
| OpenAI API | `Translate` |
| Header Auth · Brevo · `api-key` | `Send internal case` |

### [Route tasks and summarize support calls](workflows/support-router/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Telegram API | `Telegram inbox`, `Download voice`, `Reply to operator`, `Telegram summary` |
| Postgres | `Check voice access`, `Record and load context`, `Create task`, `Revise task`, `Save reply link` |
| OpenAI API | `Transcribe voice`, `Infer intent` |
| Header Auth · Private task worker · agree on a header | `Dispatch to worker` |
| Inbound Header Auth · choose a dedicated shared secret | `Conversation event` |
| Anthropic API | `Summarize with Claude` |

## Research and retrieval

### [Turn notes into ideas and experiments](workflows/idea-extractor/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Save results and mark sources`, `Count remaining` |
| OpenAI API | `OpenAI chat model` |

### [Find similar ideas](workflows/neighbors/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Cache embeddings`, `Load candidates`, `Save ranking` |
| OpenAI API | `Embed texts` |

### [Read discussions with their replies](workflows/threads/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Save results and mark sources`, `Count remaining` |
| OpenAI API | `OpenAI chat model` |

### [Extract recurring issues from reviews](workflows/feedback/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Save results and mark sources`, `Count remaining` |
| OpenAI API | `Embed texts`, `OpenAI chat model` |

### [Analyze demand from job postings](workflows/job-skills/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Save results and mark sources`, `Count remaining` |
| OpenAI API | `OpenAI chat model` |

### [Interpret groups of related findings](workflows/clusters/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Load pending rows`, `Save results and mark sources`, `Count remaining` |
| OpenAI API | `Embed texts`, `OpenAI chat model` |

## Creative production and scheduling

### [Review an image and motion brief](workflows/creative-approval/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Telegram API | `Telegram inbox`, `Confirm receipt`, `Get reference`, `Review in Telegram`, `Notify rendering`, `Send still`, `Send clip`, `Stopped` |
| OpenAI API | `Study reference`, `Draft concept`, `Revise concept` |
| Header Auth · fal · `Authorization` · Key | `Queue image`, `Check image`, `Fetch image`, `Queue motion`, `Check motion`, `Fetch motion` |

### [Claim and deliver a video order](workflows/video-queue/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Supabase | `Claim pending order`, `Store job ID`, `Mark delivered`, `Record failure` |
| Header Auth · fal · `Authorization` · Key | `Queue video`, `Check video`, `Fetch video` |
| Telegram API | `Deliver video`, `Notify failure` |

### [Produce a sourced video briefing](workflows/news-avatar/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Google Sheets OAuth2 | `Past briefings`, `Log finished video` |
| Header Auth · Dumpling AI · `Authorization` · Bearer | `Search news`, `Read articles` |
| OpenAI API | `Write sourced briefing` |
| Header Auth · HeyGen · `X-Api-Key` | `Create avatar video`, `Check avatar` |

### [Build an illustrated video with captions](workflows/subtitles/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Telegram API | `Telegram inbox`, `Acknowledge topic`, `Send title`, `Send narration`, `Send raw avatar`, `Send subtitles`, `Send captioned cut`, `Send mixed version` |
| OpenAI API | `Pitch titles`, `Draft narration`, `Design scene art`, `Generate illustration` |
| Header Auth · HeyGen · `X-Api-Key` | `Create avatar video`, `Check avatar` |
| Header Auth · ElevenLabs · `xi-api-key` | `Transcribe words` |
| Header Auth · Private renderer · `Authorization` · Bearer | `Compose panels`, `Mix supplied track` |
| Inbound Header Auth · choose a dedicated shared secret | `Authenticated intake` |

### [Turn a long video into scheduled clips](workflows/release-slots/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Telegram API | `Telegram inbox`, `Scheduling summary`, `Plan summary`, `Usage` |
| Google Sheets OAuth2 | `Read preferences`, `Read calendar`, `Reserve times`, `Save receipts` |
| Header Auth · Klap · `Authorization` · Bearer | `Create shorts`, `Check shorts`, `List clips`, `Export clips`, `Check exports` |
| Header Auth · Blotato · `blotato-api-key` | `Upload to Blotato`, `Schedule posts` |

### [Review social posts and avoid duplicates](workflows/visual-analysis/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Inbound Header Auth · choose a dedicated shared secret | `Authenticated intake` |
| Header Auth · Apify · `Authorization` · Bearer | `Read public posts` |
| Telegram API | `Send summary`, `Empty summary` |
| Header Auth · Notion · `Authorization` · Bearer | `Check Notion`, `Save in Notion` |
| OpenAI API | `Transcribe reel`, `Analyze post`, `Read carousel` |

## Ingestion and reporting

### [Discover and extract RSS articles](workflows/feed-digest/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Airtable personal access token | `Read feeds`, `Processed URLs`, `Save history` |
| Header Auth · ScrapingBee · `Authorization` · Bearer | `Extract article` |

### [Archive public Telegram channel previews](workflows/channel-sync/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Google Sheets OAuth2 | `Upsert by post ID` |

### [Rank the last complete week](workflows/weekly-report/README.md)

| Select in n8n | Nodes |
| --- | --- |
| MySQL | `Fetch`, `Store` |

## Events and operations

### [Relay classified SMS and application events](workflows/event-notice/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Inbound Header Auth · `X-Event-Key` | `Event inbox` |
| Telegram API | `Notify operator` |

### [Route failure notifications](workflows/error-notice/README.md)

| Select in n8n | Nodes |
| --- | --- |
| Telegram API | `Alert chat` |
| Header Auth · Private incident receiver · agree on a header | `Send incident` |
