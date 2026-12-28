# Twilio and application events to Telegram

The inbound webhook, Telegram notification and explicit acknowledgement form one route. A small [Twilio Function](twilio.protected.js) uses Twilio's protected runtime and reduces the SMS to an intent and media flag before it reaches n8n. Numbers, message text, attachments and verification codes stay out of the forwarded payload.

## Configure

1. Import [workflow.json](workflow.json). On **Event inbox**, create a Header Auth credential for `X-Event-Key` with a fresh random value. Change the static route if deploying multiple copies. In **Notify operator** pick a Telegram credential and replace `SET_CHAT_ID` with the destination chat. Start a chat with the bot first.
2. To test without Twilio, listen on the test webhook and POST JSON such as `{"event":"delayed"}` using the configured header. The three task events are `delayed`, `failed` and `completed`. Successful delivery returns HTTP 200, unsupported events return 422.
3. For SMS, deploy [twilio.protected.js](twilio.protected.js) as a **Protected** Twilio Function with a Node runtime supporting fetch. Set its private environment variables `N8N_EVENT_URL` to your published HTTPS production webhook and `N8N_EVENT_KEY` to the same header value. Activate the workflow and set that Function as the inbound messaging webhook for a test number. [Twilio documents signature checks for protected functions](https://www.twilio.com/docs/serverless/functions-assets/visibility).
4. A test text of `HELP` produces a help notification. Other text yields a generic notice. Twilio may handle reserved keywords itself. The labels are informational and do not update subscriptions.

Delivery is synchronous. Retries can duplicate a notification. Keep the response within Twilio's deadline. The Function returns empty TwiML on success.
