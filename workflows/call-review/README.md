# Turn a completed call into an internal support case

The workflow accepts an ElevenLabs transcription event, waits ten seconds, retrieves the full conversation and generates a bilingual message. It counts customer turns, rounds duration up, reads configured analysis fields and prepares both HTML and plain text. Unresolved, empty or truncated calls and invalid translations are flagged. The default path ends in **Review only**. There is no saved mail draft.

## Setup

1. Choose a unique webhook path and assign an inbound Header Auth credential. Subscribe to [post-call transcription events](https://elevenlabs.io/docs/eleven-agents/workflows/post-call-webhooks) with a matching custom header via the provider API or SDK. The n8n endpoint checks this header only. For signature verification, put a relay in front that verifies the original body and timestamp with the vendor SDK and adds the private header. Do not expose the downstream endpoint publicly in that setup.
2. Attach a separate Header Auth credential named by the header `xi-api-key` to **Fetch full conversation** and **Download recording**. Assign an OpenAI credential to **Translate**. Set the target language, model supporting Chat Completions JSON mode, and allowed analysis field names in **Extract conversation**.
3. In test mode POST `{"conversation_id":"YOUR_TEST_CALL"}` with the configured header and a real completed test conversation ID. Inspect the two transcript sections. Calls over 24,000 characters are clipped for translation. The configured analysis fields remain in their original language.
4. For permitted recordings only, enable `includeAudio`. The [recording](https://elevenlabs.io/docs/api-reference/conversations/get-audio) is downloaded when advertised and a transcript exists. The 9 MiB limit applies after download. Assign a separate `api-key` Header Auth credential to [Brevo](https://developers.brevo.com/reference/send-transac-email), set your verified sender and private support recipient and enable `send` only after checking the preview. This sends all cases, including cases requiring review.

The trigger acknowledges receipt before processing. Inspect failures separately and replay calls still processing after the wait. Deduplicate by conversation ID upstream before enabling delivery. Check recording consent, access and retention. Original speech text reaches OpenAI. Brevo receives transcripts and any attachment only when enabled.

`node --test workflow.test.cjs` checks synthetic calls locally. No provider keys are used in these tests.
