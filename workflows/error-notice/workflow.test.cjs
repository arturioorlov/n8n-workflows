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

test('outgoing incident omits arbitrary fields, raw errors and links',()=>{
  const secret='PRIVATE';
  const v=run('Extract error info',[{execution:{id:'12',url:secret,error:{message:secret,httpCode:'429',stack:secret},retryOf:'11'},workflow:{name:secret}}])[0].json;
  assert.equal(v.httpStatus,429);
  assert.equal(v.retry,true);
  assert.equal(v.executionId,'12');
  assert.ok(!JSON.stringify(v).includes(secret));
});
test('trigger and unknown failures cannot inject a message',()=>{
  const v=run('Extract error info',[{trigger:{error:{statusCode:900}}}])[0].json;
  assert.equal(v.classification,'trigger');assert.equal(v.httpStatus,null);
  assert.equal(run('Extract error info',[{}])[0].json.classification,'unknown');
  assert.equal(run('Extract error info',[{execution:{id:'injected'}}])[0].json.executionId,null);
});
