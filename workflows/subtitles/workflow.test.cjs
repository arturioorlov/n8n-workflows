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

test('word captions round milliseconds and preserve scene continuity',()=>{
  const words=['One','two','three','four.','Five'].map((text,i)=>({type:'word',start:i*0.5,end:i*0.5+0.4999,text}));
  const {json,binary}=run('Time captions and scenes',{words:[{type:'spacing'},...words]})[0];
  assert.equal(json.totalWords,5);
  assert.equal(json.parts.length,2);
  assert.equal(json.parts[0].end,json.parts[1].start);
  assert.equal(json.parts[1].duration,0.5);
  assert.match(json.srt,/00:00:00,500 --> 00:00:01,000/);
  assert.equal(Buffer.from(binary.data.data,'base64').toString(),json.srt);
});
test('rejects overlaps and empty speech',()=>{
  const word={type:'word',text:'line',start:0,end:1};
  assert.throws(()=>run('Time captions and scenes',{words:[word,word]}),/overlapping/);
  assert.throws(()=>run('Time captions and scenes',{words:[]}));
});
test('mismatched art cannot enter the render',()=>{
  const obj={choices:[{message:{content:'{"prompts":[]}'}}]};
  assert.throws(()=>run('Match scene prompts',obj,{'Time captions and scenes':{parts:[{}]}}));
});
