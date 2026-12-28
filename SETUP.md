# Setup and privacy

## Before the first run

- Start in a separate n8n project with a test mailbox, empty database and private delivery destinations. Use a maintained n8n release. Check node migration notices after importing a template created with a different release.
- Pick each credential in the editor. For Header Auth, set the **Name** to the header name specified in the workflow guide. Put the entire secret value, including the scheme when specified, in the credential's **Value**. Keep credentials for different providers separate.
- Fill in only non-secret settings in Code nodes. Use test account IDs, table names and destinations. A URL under `example.invalid` or `example.org` is a placeholder for your own service. Trigger routes in these files are public examples. Require authentication and use your actual n8n test or production URL.
- Give the database owner permission to install the supplied schema. Use a separate runtime role with the minimum grants listed in each guide. Review changes before applying SQL to a database that contains records.
- Keep outbound delivery switches off during setup. Some workflows inherently post to a private bot, persist input or start a paid job. Follow the individual guide to test these routes with a controlled destination.

## External data

Email, voice, review text, images and video may leave your instance for inference, extraction, transcription or rendering. Confirm you may share those inputs with the selected providers. Treat prompts, generated text and scraped data as untrusted. Keep editorial review for anything you plan to publish.

The templates request minimal execution retention. Waiting jobs, errors, external services, database rows and backups may still retain data. Configure your own retention, deletion and access controls. Use a separate bot for every active Telegram trigger. An inbox or webhook URL alone does not prove who sent a request.

## Keep the repository portable

Make changes to the empty templates. A fresh export from a connected n8n instance can contain credential names and IDs, webhook IDs, pinned examples, account identifiers and other deployment data. Keep such exports separately. Before sharing, review code, URLs, SQL, prompts, fixtures and Git history, then run the offline tests and a secret scanner. Revoke exposed credentials at the issuing service.

## Reference

- [Import and export workflows](https://docs.n8n.io/workflows/export-import/)
- [n8n credentials](https://docs.n8n.io/credentials/)
- [n8n execution data](https://docs.n8n.io/hosting/scaling/execution-data/)
- [OpenAI model lifecycle](https://developers.openai.com/api/docs/deprecations)
