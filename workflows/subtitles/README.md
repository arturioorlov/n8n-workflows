# Avatar studio with word captions

A private Telegram message or authenticated webhook starts the studio. It selects a title, drafts narration and renders an avatar. ElevenLabs returns word timestamps for the MP4. The workflow produces an SRT file, groups the transcript into contiguous scenes, generates one illustration per scene and uses the included FFmpeg worker to combine the slides and presenter. Telegram receives the title, script, original clip, SRT and captioned video. A supplied soundtrack enables an additional mix.

## Install the worker

1. Use a self-hosted n8n instance with a trusted execution environment, Python 3.10 or newer and FFmpeg with libass, AAC, libx264 and fonts for the narration language. Keep [renderer.py](renderer.py) in a private service directory. Run it as an unprivileged user with a writable temporary directory, enough memory for media processing and no public network exposure.
2. Provide `STUDIO_TOKEN` through the service environment. Use at least 32 random ASCII letters or digits. Run `python renderer.py` on the n8n worker host. The HTTP server listens on loopback port 8789. It processes one job at a time and removes temporary files when the request finishes. In Docker use a shared network namespace so loopback reaches both services. Do not expose this port publicly.
3. In n8n create Header Auth with `Authorization` set to `Bearer YOUR_STUDIO_TOKEN`. Bind it to **Compose panels** and **Mix supplied track**. These calls send media to the loopback service. If your installation disallows loopback requests, configure a private authenticated HTTPS endpoint for this worker and edit both URLs.
4. Optionally set `STUDIO_BED` on the worker to the absolute path of a licensed local audio file and `mixBed` to `true` in the workflow. The optional mix loops this track at 10% volume. Music generation and private storage paths are excluded.

## Connect n8n

Import `workflow.json`. Set your private Telegram chat ID, avatar look ID and voice ID in **Settings**. Use a dedicated Telegram bot credential for the trigger and deliveries. Set an independent Header Auth credential on **Authenticated intake**. Bind an OpenAI API credential to the title, narration, scene and [image generation](https://developers.openai.com/api/docs/guides/image-generation) calls. For [ElevenLabs transcription](https://elevenlabs.io/docs/api-reference/speech-to-text/convert), use a Header Auth credential with `xi-api-key`. Use a Header Auth credential with `X-Api-Key` on **Create avatar video** and **Check avatar**. Supply a compatible avatar look ID and voice ID that you have permission to use. [HeyGen video creation](https://developers.heygen.com/docs/reference/create-video) costs credits. The workflow checks the [video status](https://developers.heygen.com/docs/reference/get-video) every 30 seconds for up to 120 checks. If polling fails, look up the existing job with HeyGen before considering another paid request. Render links can expire.

Send a short topic with verified source facts to the bot, or POST `{"topic":"How a sundial tracks daylight"}` with the configured authentication header. The webhook returns an immediate acknowledgement. Delivery always goes to the configured private chat. Image generation happens inline so it requires no second public endpoint. Providers bill per request, including up to six generated illustrations. Inspect the script before wider use.

The studio targets short clips. Maximum transcript length is 120 seconds. Inconsistent or overlapping word timing stops rendering. The worker accepts at most 96 MiB of JSON per request, including Base64 overhead. Telegram and n8n can impose lower limits. Run jobs sequentially and allow enough time for polling. Pending executions may retain the working media until completion.

## Offline checks

Run `node --test workflow.test.cjs` in this folder with Node.js 20 or later. The tests exercise exported Code nodes using synthetic inputs. They make no external requests.
