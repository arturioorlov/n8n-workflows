const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('./workflow.json');
function run(name, values, linked = {}) {
  const code = workflow.nodes.find(n => n.name === name).parameters.jsCode;
  const items = values.map(json => ({ json }));
  const input = { first: () => items[0], all: () => items, item: items[0] };
  const lookup = key => ({ first: () => ({json: linked[key][0]}), all: () => linked[key].map(json => ({json})), item: {json: linked[key][0]} });
  return new Function('$input', '$', '$json', code)(input, lookup, values[0]);
}

test('accept only known application events',()=>{
  for(const event of ['completed','delayed','failed'])assert.equal(run('Classify without personal data',[{body:{event}}])[0].json.accepted,true);
  for(const event of ['constructor','unknown',null,{}])assert.equal(run('Classify without personal data',[{body:{event}}])[0].json.accepted,false);
});
test('SMS output contains only the classified intent and media flag',()=>{
  const data=run('Classify without personal data',[{body:{event:'inbound_sms',intent:'help',media:true,Body:'PRIVATE',From:'SENDER'}}])[0].json;
  assert.deepEqual(data,{accepted:true,text:'SMS · Help requested · media attached'});
});
test('Twilio adapter reduces an arbitrary message before transmission',async()=>{
  const { handler }=require('./twilio.protected.js');
  const old=global.fetch;
  let sent;
  global.fetch=async (url,opts)=>{sent=JSON.parse(opts.body);return {ok:true}};
  try {
    await handler({N8N_EVENT_URL:'https://example.invalid/inbox',N8N_EVENT_KEY:'sample'}, {Body:'PRIVATE',From:'SENDER',NumMedia:'0'},(err,answer)=>{assert.ifError(err);assert.match(answer,/Response/)});
    assert.deepEqual(sent,{event:'inbound_sms',intent:'other',media:false});
  } finally {global.fetch=old}
});
