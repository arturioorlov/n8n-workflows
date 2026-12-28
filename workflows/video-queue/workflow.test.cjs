const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nodes } = require('./workflow.json');
function run(name, data, refs = {}, index = 0) {
  const js = nodes.find(n => n.name === name).parameters.jsCode;
  const inputs = (Array.isArray(data) ? data : [data]).map(json => ({json}));
  const lookup = key => ({
    first: () => ({json: refs[key]}),
    item: {json: refs[key]},
    all: () => [].concat(refs[key]).map(json => ({json}))
  });
  return Function('$input','$json','$','$runIndex',js)(
    { all: () => inputs, first: () => inputs[0] },inputs[0].json,lookup,index
  );
}
test('accepts one valid order and rejects empty prompts and batches',()=>{
  const input={orderId:'sample',chatId:'1',prompt:'  A paper boat  '};
  assert.equal(run('Settings',input)[0].json.prompt,'A paper boat');
  assert.throws(()=>run('Settings',[input,input]));
  assert.throws(()=>run('Settings',{...input,prompt:' '}));
});
test('classifies poll results and bounds repeated waiting',()=>{
  const status=(status,i)=>run('Classify video',{status},{},i)[0].json.result;
  assert.deepEqual(['IN_QUEUE','IN_PROGRESS','COMPLETED','FAILED'].map(status),['wait','wait','ready','failed']);
  assert.equal(status('IN_PROGRESS',59),'timeout');
  assert.equal(status('COMPLETED',59),'ready');
});
test('rejects malformed provider IDs and untrusted download hosts',()=>{
  assert.throws(()=>run('Remember video',{request_id:'../../a'}));
  assert.throws(()=>run('Validate video',{video:{url:'https://fal.media.example/test'}}));
  assert.equal(run('Validate video',{video:{url:'https://fal.media/test'}})[0].json.url,'https://fal.media/test');
});
