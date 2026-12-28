// Deploy as a Protected Function. Keep the shared header value in the environment.
exports.handler = async function (context, event, callback) {
  const text = String(event.Body || '').trim().toLowerCase();
  const intent = ['help', 'stop', 'start'].includes(text) ? text : 'other';
  const body = { event: 'inbound_sms', intent, media: Number(event.NumMedia) > 0 };
  try {
    const url = new URL(context.N8N_EVENT_URL);
    if (url.protocol !== 'https:' || url.username || url.password || !context.N8N_EVENT_KEY) throw new Error();
    const result = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6500),
      headers: { 'Content-Type': 'application/json', 'X-Event-Key': context.N8N_EVENT_KEY },
      body: JSON.stringify(body)
    });
    if (!result.ok) throw new Error();
  } catch {
    return callback(new Error('Notification failed'));
  }
  const reply = typeof Twilio !== 'undefined' ? new Twilio.twiml.MessagingResponse() : '<Response/>';
  return callback(null, reply);
};
