# Public Telegram channel archive to Google Sheets

Read the latest public preview for each configured channel, extract posts and media references, and append or update one row per `postId`. Updates refresh fields such as view counts. The parser handles thumbnail attributes in either order and abbreviated counts. The summary contains counts only.

1. Create a Google spreadsheet with a tab named `Posts`. Paste the contents of [headers.tsv](headers.tsv) in A1, preserving column order.
2. Import [workflow.json](workflow.json). Edit the `channels` array in **Channel settings** with one or more handles without `@`. Use only public material you are authorized to archive.
3. Select a Google Sheets OAuth credential and set the spreadsheet ID in **Upsert by post ID**. Confirm the match column is `postId` and the cell format is RAW.
4. Run manually. Check a familiar post, then run again and confirm its row updates. A missing preview stops the run. Earlier upserts can be retried.

Each pass covers a single current preview page per channel. This is a markup parser, so preview changes may require adjusting selectors. It stores text and media links in your spreadsheet. Thumbnail links can expire. Do not share that sheet or a populated export as a template.
