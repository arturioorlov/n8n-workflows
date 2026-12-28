# Creative approval

A private Telegram bot collects a reference photo and optional caption. Vision analysis feeds two prompts. A reviewer can revise them through a form. Only an explicit approval releases the reference to [GPT Image editing](https://fal.ai/models/openai/gpt-image-2/edit/api), then the returned still to [Veo image to video](https://fal.ai/models/fal-ai/veo3.1/image-to-video/api).

## Connect

1. Import `workflow.json`. Set `chatId` in **Settings** to your private chat ID. Attach one dedicated bot credential to all Telegram nodes. Give n8n a publicly reachable HTTPS webhook URL for the trigger and review form. Keep the single-use form link private.
2. Bind your OpenAI API credential to the vision, draft and revision calls. On all fal queue, poll and result nodes choose Header Auth with header `Authorization` and value `Key YOUR_FAL_KEY`. Media downloads use no credentials. The [queue API](https://fal.ai/docs/api-reference/inference-api) returns a job ID. Save this ID when troubleshooting so you can inspect the job before resubmitting. [Veo](https://fal.ai/models/fal-ai/veo3.1/api) renders eight seconds of silent portrait video and costs credits. Check your Telegram file limits and n8n execution timeout before use.
3. Activate and send one JPEG photo as a Telegram photo under 6 MB, with a short product brief. In the bot's form enter `APPROVE`, `CANCEL` or a revision. Test cancellation first. The form closes after one hour. Four revisions are allowed. A fifth change request closes the order.

The reference and prompts are sent to external providers. Use authorized media only. The vision and drafting calls are billed even when you cancel. A successful run sends the edited still and the finished clip in separate Telegram messages. Polls stop after 60 checks per job. The workflow only accepts fal-hosted results. Check the provider job history if a host changes or delivery fails.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
