const test = require('node:test');
const assert = require('node:assert/strict');
const graph = require('./workflow.json');
const params = name => graph.nodes.find(n => n.name === name).parameters;
function run(name, input, refs = {}, binary = {}) {
  const fn = new Function('$json', '$', '$input', '$binary', params(name).jsCode);
  const item = {json:input, binary};
  return fn(input, key => ({item:{json:refs[key]}, first:() => ({json:refs[key]})}), {item}, binary)?.json;
}
const completion = obj => ({choices:[{finish_reason:'stop',message:{content:JSON.stringify(obj)}}]});


const config = run('Extract conversation',{body:{data:{conversation_id:'sample'}}});
const input = {conversation_id:'sample',status:'done',metadata:{call_duration_secs:61},analysis:{call_successful:'success'}};
const normalize = data=>run('Normalize call',{...input,...data},{'Extract conversation':config});
test('reject untrusted path and non-final results',()=>{
  assert.throws(()=>run('Extract conversation',{conversation_id:'../audio'}));
  assert.throws(()=>normalize({status:'processing'}));
  assert.equal(config.send,false);
  assert.equal(config.includeAudio,false);
});
test('review silent calls and count only customer turns',()=>{
  assert.equal(normalize({}).needsReview,true);
  const call=normalize({transcript:[{role:'user',text:'Hello'},{role:'agent',message:'Hi'}]});
  assert.equal(call.minutes,2);
  assert.equal(call.requests,1);
  assert.equal(call.needsReview,false);
  assert.equal(run('Check translation',{}, {'Normalize call':call}).needsReview,true);
});
test('escape untrusted HTML and validate recipients before sending',()=>{
  const data=normalize({transcript:[{role:'user',message:'<img src=x>'}]});
  const {brevo}=run('Build support email',data);
  assert.match(brevo.htmlContent,/&lt;img/);
  assert.ok(!brevo.attachment);
  assert.throws(()=>run('Build support email',{...data,send:true}));
});
