# News to avatar

Each day the workflow selects up to four previously unused news URLs, scrapes the articles, gives OpenAI the usable text, checks the returned citation list and submits a short script to HeyGen. A successful render adds one row to Google Sheets. No social publishing is enabled.

## Connect

1. Import `workflow.json`. In **Settings** supply the spreadsheet, avatar and voice IDs. Adjust the topic, country and language. The default schedule is 08:00 UTC.
2. In a sheet named `Briefings`, put `Created UTC`, `Video ID`, `Video URL`, `Sources` and `Script` in row one, in order. Bind Google Sheets OAuth2 with edit access to both Sheets calls.
3. Select a Header Auth credential with `Authorization` set to `Bearer YOUR_DUMPLING_KEY` on both [Dumpling AI](https://www.dumplingai.com/blog/auto-generate-ai-news-commentary-with-dumpling-ai-and-gpt-4o) nodes. Select an OpenAI API credential for the briefing node.
4. Use a Header Auth credential with `X-Api-Key` on **Create avatar video** and **Check avatar**. Supply a compatible avatar look ID and voice ID that you have permission to use. [HeyGen video creation](https://developers.heygen.com/docs/reference/create-video) costs credits. The workflow checks the [video status](https://developers.heygen.com/docs/reference/get-video) every 30 seconds for up to 120 checks. If polling fails, look up the existing job with HeyGen before considering another paid request. Render links can expire.

Run through **Validate citations** first, inspect the script and confirm the sources. The citation check verifies membership only. Editorial review is still needed. Empty selections stop quietly. Failed or very short pages are discarded. A failed run before the final append leaves no history row. Use only one concurrent execution and check provider history before retrying.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
