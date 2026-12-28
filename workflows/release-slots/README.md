# Release slots

Send a private Telegram message containing a YouTube URL and a number from 1 to 10. The workflow fetches the video title, requests portrait shorts from [Klap](https://docs.klap.app/usecases/generate-shorts), exports the clips in HD, waits for the entire batch and reserves local release times. The default mode spends Klap credits and writes a plan to Sheets. It skips all Blotato calls.

## Connect

1. Import `workflow.json`. Bind a dedicated Telegram bot to the trigger and send nodes. Set the private `chatId`, spreadsheet `sheetId` and IANA `zone` in **Settings**. Assign Google Sheets OAuth2 to the Sheets requests. Use a private spreadsheet with the tabs and columns below.
2. Select a Header Auth credential with `Authorization` set to `Bearer YOUR_KLAP_KEY` on the five Klap calls. The YouTube oEmbed request needs no credentials. Use authorized public videos. Both Klap polling stages stop after at most an hour or 20 minutes respectively, excluding request time.
3. For live scheduling, connect Header Auth with `blotato-api-key` to **Upload to Blotato** and **Schedule posts**. Set the desired nonempty account IDs and required page or board IDs in **Settings**. Check the [platform options](https://help.blotato.com/rest-api-reference/publish-post) in **Build platform requests**. TikTok requires a deliberate Boolean `tiktokAI` and defaults to creator-only organic content. YouTube defaults to private. Review the audience, caption and commercial settings for each account before changing `publish` to `true`. Other configured platforms can publish publicly. Leave the account field blank to skip that platform.

## Spreadsheet

Use plain text cells and these exact tab names. The first row holds column headings.

- `Preferences` has columns `Setting` and `Value`. Add three rows with `Post per Day` and `3`, `Start Time` and `09:00`, `End Time` and `20:00`.
- `Releases` has UTC time, local time, clip ID, title, score, video URL, caption, TikTok caption, source title, mode.
- `Receipts` has clip ID, platform, submission ID, UTC time.

The allocator starts the day after the later of today and the last occupied day, divides the window evenly, adds bounded jitter and skips nonexistent local times. Plan rows also occupy time. Run one execution at a time. A new message starts another paid batch. It does not promote an existing plan. On partial failure reconcile any reserved rows against Blotato before retrying. Submission receipts confirm acceptance only. Export links may expire.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
