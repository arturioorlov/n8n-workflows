# Private error alerts for n8n

One handler receives trigger or execution failures and sends a structured incident over HTTPS. The new allowlist includes the failure class, numeric execution reference where present, HTTP status, retry flag, timestamp and summary. Raw exceptions, stack traces, workflow names, node input and editor links stay out of the outgoing object. Remove `executionId` from both the object and the message if your recipient should have no internal identifiers.

1. Import [workflow.json](workflow.json). For HTTP, replace the reserved URL in **Send incident** with an HTTPS receiver you control. Select your Header Auth credential there. Redirects are off. For Telegram, set `telegram` to `true` in **Select destination**, set your chat ID in **Alert chat** and choose a Telegram credential. Only one route runs.
2. Save the workflow. In the source workflow settings, select it as the **Error workflow**. Do not assign the handler to itself.
3. Test with a disposable workflow that fails on an automatic trigger. [The n8n error trigger](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.errortrigger/) does not run for ordinary manual failures. Expect a POST with `classification` and `message` or a short Telegram summary. Review retention on the source workflow and the receiver.

Use the incident endpoint to route alerts to your preferred chat or pager. This export does not clean execution logs in other workflows.
