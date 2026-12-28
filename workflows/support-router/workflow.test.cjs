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


const identify = input=>run('Identify message',{settings:{},event:{owner:'sample',message:1},input});
test('deny empty allowlist and ignore forwarded commands',()=>{
  assert.equal(run('Authorize operator',{message:{chat:{id:1,type:'private'},from:{id:1}}}),undefined);
  assert.equal(identify({text:'/stop'}).event.kind,'stop');
  assert.equal(identify({text:'/stop',forward_origin:{}}).event.kind,'forward');
  assert.equal(identify({photo:[{file_id:'small'},{file_id:'large'}]}).event.photo,'large');
});
test('require an operator-owned target in the reply and current revision',()=>{
  const c={event:{owner:'sample',message:2},input:{tasks:[{id:5,revision:3}],reply:null}};
  const decision={intent:'update',queue:'copy',category:'general',brief:'Revise text',confidence:0.9};
  const check = ()=>run('Check intent and target',completion(decision),{'Prepare task context':c});
  assert.equal(check().intent,'clarify');
  c.input.reply={task:5};
  assert.equal(check().change.revision,3);
  decision.queue='edit';
  assert.equal(check().intent,'clarify');
  c.source='photo';
  assert.equal(check().change.photo,'photo');
  decision.confidence=0.2;
  assert.equal(check().intent,'clarify');
});
test('deduplicate events and hold paused requests',()=>{
  const refs={'Identify message':identify({text:'request'})};
  assert.equal(run('Prepare task context',{context:{duplicate:true}},refs),undefined);
  const c={current:refs['Identify message'].event,enabled:false};
  assert.match(run('Prepare task context',{context:c},refs).notice,/paused/);
});
test('escape post-call text and reject malformed summaries',()=>{
  const call=run('Format conversation',{data:{conversation_id:'demo',metadata:{call_duration_secs:72},transcript:[{role:'user',message:'Help'}]}});
  const format=text=>run('Format post-call notice',{content:[{type:'text',text}]},{'Format conversation':call});
  assert.match(format('invalid').notice,/manual review/);
  const proposed={topic:'Display',summary:'<b>test</b>',category:'technical',needsReview:false};
  const result=format(JSON.stringify(proposed));
  assert.equal(result.queue,'technical');
  assert.equal(result.review,false);
  assert.equal(format(JSON.stringify({...proposed,category:'other'})).review,true);
  assert.equal(format(JSON.stringify({...proposed,category:'billing',needsReview:true})).review,true);
  assert.equal(format(JSON.stringify({...proposed,needsReview:'false'})).queue,'other');
  assert.match(result.notice,/&lt;b&gt;/);
  assert.equal(result.notify,false);
});
