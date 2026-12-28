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
test('avatar waits, rejects failures and enforces the poll budget', () => {
  const check=(status,i=0)=>run('Inspect avatar',{data:{status}}, {},i);
  assert.equal(check('processing')[0].json.done,false);
  assert.throws(()=>check('failed'));
  assert.throws(()=>check('completed'));
  assert.throws(()=>check('processing',119),/timed out/);
  assert.equal(run('Inspect avatar',{data:{status:'completed',video_url:'https://media.example/clip.mp4'}})[0].json.done,true);
});

test('article selection deduplicates, checks history and caps the list',()=>{
  const news=Array.from({length:8},(_,i)=>({title:'story',link:'https://news.example/'+i}));
  const out=run('Select four articles',{news:[news[0],news[1],...news]},{'Past briefings':{values:[[],['','','',news[0].link]]}});
  assert.equal(out.length,4);
  assert.equal(out[0].json.url,news[1].link);
  assert.equal(out[1].json.url,news[2].link);
});
test('unseen citation cannot reach paid generation',()=>{
  const data={choices:[{message:{content:JSON.stringify({script:'News',cited:['made-up']})}}]};
  assert.throws(()=>run('Validate citations',data,{'Collect sources':{sources:[]}}),/citation/);
});
