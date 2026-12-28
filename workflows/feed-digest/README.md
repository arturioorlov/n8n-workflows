# RSS discovery, full text extraction and Airtable history

Run manually or daily at 09:00 UTC. Read all enabled feeds, merge with saved URLs, normalize tracking parameters, rank new articles by date, extract up to eight articles, remove common page furniture and measure text quality. Upsert successful results into Airtable and return an article bundle for your writing workflow. The feed reader handles multiple inputs directly.

## Set up

1. In an Airtable base, make a source table with `Feed` (single line text) and `Enabled` (checkbox). Add trusted public HTTPS feed URLs you have permission to process. Restrict edit access. The archive table needs `URL` (primary, single line text), `Title` (single line text), `Body` (long text) and `Processed` (single line text).
2. Import [workflow.json](workflow.json) and paste the base ID and two table IDs in **Settings**. Connect an Airtable personal access token for that base to **Read feeds**, **Processed URLs** and **Save history**. Allow record reads and writes and schema reads.
3. In **Extract article**, connect an n8n Header Auth credential named `Authorization` with value `Bearer ` followed by your ScrapingBee key. The [extraction API](https://www.scrapingbee.com/documentation/) bills per request. It receives the article URL. Start with **Limit to eight** set to one.
4. Inspect **Aggregate for writer** and the archive record. On the next run, previously saved URLs should be skipped. With no eligible articles the run stops at **Filter unique articles**. Attach your own downstream writer at the final node if required.

## Boundaries

The template accepts public HTTPS links without port numbers and rejects common signed query strings. Use public feeds without credentials. A failed extraction is left for another run. The archive caps body text at 95,000 characters. The writer output contains the complete extracted body. This workflow stores content in Airtable. Review usage rights, content retention and provider costs before activating the timer.
