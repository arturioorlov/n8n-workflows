# Video queue

A sub-workflow for one paid render. It claims a pending order, submits the prompt to Veo, stores the provider job ID and polls every 20 seconds. The bot delivers the MP4 before the order changes to `delivered`.

## Connect

1. Import `workflow.json` into n8n. Create a dedicated Supabase table using [schema.sql](schema.sql). Restrict access to the trusted caller and workflow. Bind the Supabase credential to all update nodes and your Telegram bot credential to both delivery nodes.
2. On all fal queue, poll and result nodes choose Header Auth with header `Authorization` and value `Key YOUR_FAL_KEY`. Media downloads use no credentials. The [queue API](https://fal.ai/docs/api-reference/inference-api) returns a job ID. Save this ID when troubleshooting so you can inspect the job before resubmitting. [Veo](https://fal.ai/models/fal-ai/veo3.1/api) renders eight seconds of silent portrait video and costs credits. Check your Telegram file limits and n8n execution timeout before use.
3. In the trusted parent, create a row with a unique `order_id` and call **Execute Sub-workflow** with one item. Use a private chat whose owner has started the bot. Authenticate the customer and derive the destination in the parent.

```json
{"orderId":"demo-order","chatId":"REPLACE_WITH_CHAT_ID","prompt":"A paper boat floats through a miniature city at dawn."}
```

## Recovery

The conditional update expects exactly one row in `pending`. A missing or already claimed order stops at that node. Polling ends after 60 checks and records `timeout` or `failed` for returned terminal errors. An HTTP, database or delivery error stops the execution, leaving the order at its last known stage. Reconcile `submitting` against fal history and `rendering` against `job_id` and Telegram before manually resetting anything. A timeout does not cancel the provider job. Never retry a paid submission blindly.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
