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
test('only explicit approval authorizes rendering',()=>{
  const pick=(response,idx=0)=>run('Review decision',{data:{response}},{'Review copy':{}},idx)[0].json.decision;
  assert.equal(pick(' Approve '),'approve');
  assert.equal(pick('approve with changes'),'revise');
  assert.equal(pick('CANCEL'),'cancel');
  assert.equal(pick(undefined),'cancel');
  assert.equal(pick('more light',4),'cancel');
});
test('invalid prompts and unknown provider states stop the job',()=>{
  assert.throws(()=>run('Review copy',{choices:[{message:{content:'{}'}}]}));
  assert.throws(()=>run('Inspect motion',{status:'FAILED'}));
  assert.equal(run('Inspect image',{status:'IN_QUEUE'})[0].json.done,false);
});
