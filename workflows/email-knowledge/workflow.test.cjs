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


test('split and reassemble long mail without cutting emoji', () => {
  const input = {id:'msg',threadId:'thread',subject:'One\r\nTwo',text:('✨🌈'.repeat(1000)+'\n').repeat(2)};
  const {chunks,subject} = run('Chunk message',input);
  assert.equal(subject,'One Two');
  assert.equal(chunks.map((s,i)=>Array.from(s).slice(i?160:0).join('')).join(''),input.text.trim());
  assert.equal(run('Chunk message',{...input,text:''}),undefined);
});
test('align by provider index and reject malformed vectors', () => {
  const refs = {'Chunk message':{chunks:['A','B']}};
  const data = [1,0].map(index=>({index,embedding:Array(1536).fill(index+1)}));
  const row = run('Pair passage vectors',{data},refs).rows[0];
  assert.equal(row.passage,'A');
  assert.equal(JSON.parse(row.embedding)[0],1);
  data[0].index=0;
  assert.throws(()=>run('Pair passage vectors',{data},refs));
  assert.throws(()=>run('Check query vector',{data:[]},{}));
});
test('accept an exact cited quote only from the indicated source', () => {
  const refs = {'Rank matching passages':{hits:[{message_id:'m1',subject:'Returns',part:2,passage:'Returns within 30 days.'}]}};
  const ask = (source,quote)=>run('Verify quotations',completion({answer:'30 days',citations:[{source,quote}]}),refs).output;
  assert.match(ask(1,'30 days'),/Message m1, passage 2/);
  assert.match(ask(1,'90 days'),/^No supported/);
  assert.match(ask(2,'30 days'),/^No supported/);
});
