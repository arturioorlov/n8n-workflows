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
test('parses canonical YouTube links and bounds requests',()=>{
  const parse=text=>run('Parse video request',{text})[0].json;
  assert.equal(parse('https://youtu.be/0123456789A 10').count,10);
  assert.equal(parse('https://youtu.be/0123456789A 11').valid,false);
  assert.equal(parse('https://fake.example/watch?v=0123456789A 2').valid,false);
});
test('the batch waits for every export',()=>{
  const data=[{status:'ready',src_url:'https://media.example/a'},{status:'processing'}];
  assert.equal(run('All exports ready',data)[0].json.done,false);
  assert.throws(()=>run('All exports ready',data,{},59),/timeout/);
});
test('skips a missing local time on the spring changeover',()=>{
  const refs={'Publishing window':{zone:'Europe/Paris',daily:1,start:150,end:151},'Choose clips':[{name:'Test',id:'a'}],'All exports ready':{rows:[{src_url:'https://media.example/a'}]}};
  const result=run('Allocate slots',{values:[['Time'],['2030-03-30T12:00:00Z']]},refs)[0].json.planned;
  assert.equal(result[0].scheduledTime,'2030-04-01T00:30:00.000Z');
});
test('routes only selected accounts, strips Threads links and uses private YouTube',()=>{
  const refs={'Settings':{accounts:{threads:'a',youtube:'b',facebook:''}},'Clips for upload':[{title:'A',caption:'A https://media.example/a'}]};
  const requests=run('Build platform requests',{url:'https://media.example/a'},refs);
  assert.equal(requests.length,2);
  assert.equal(requests[0].json.request.post.content.text,'A');
  assert.equal(requests[1].json.request.post.target.privacyStatus,'private');
});
