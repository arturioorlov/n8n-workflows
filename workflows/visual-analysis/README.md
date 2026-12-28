# Visual analysis for Notion

An authenticated POST starts an analysis batch for a fixed list of public Instagram accounts. For each account the workflow asks Apify for up to 20 posts and selects five videos by plays or views plus five other posts by likes. It checks Notion for each URL before any AI calls. Duplicate and successful branches both advance the loop.

## Connect

1. Import `workflow.json` and assign an inbound Webhook Header Auth credential. Supply one to ten authorized handles without `@` in **Settings** as an array of strings. Set your Telegram `chatId` and Notion `dataSourceId`. Request bodies cannot override these settings.
2. Create the Notion columns below. Share the parent database with an integration that can read and insert pages. On both Notion requests use Header Auth with `Authorization` set to `Bearer YOUR_NOTION_TOKEN`. Use the [data source ID](https://developers.notion.com/reference/query-a-data-source), distinct from a database or view ID.
3. On [Read public posts](https://apify.com/apify/instagram-post-scraper/api) select a separate `Authorization` Header Auth credential set to `Bearer YOUR_APIFY_TOKEN`. Select OpenAI API credentials on **Transcribe reel**, carousel analysis and post analysis. Connect a Telegram bot to both summaries.
4. Start with one authorized handle. Send a POST with your authentication header and an empty JSON object to the test webhook while listening. It acknowledges immediately. Inspect the Telegram summary and Notion rows. Activating the workflow enables the production URL.

| Notion type | Exact column names |
| --- | --- |
| Title | Name |
| URL | URL |
| Rich text | Account, Format, Caption, Tags, Analysis, Evidence, SourceDate |
| Number | Likes, Views, Comments, Score |
| Date | Parsed |

Only selected Instagram CDN URLs are accepted. Video audio is transcribed through [OpenAI transcription](https://developers.openai.com/api/docs/guides/speech-to-text). Use MP4 files under 25 MB. Still posts use up to eight images in order. The final analysis combines this evidence with the caption and metrics. Source material is sent to third parties. Respect usage permissions, file-size limits and provider charges. Expired links, oversized videos or provider errors can stop the run. Run batches sequentially to avoid concurrent inserts and use canonical Instagram `/p/` URLs for existing records.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
