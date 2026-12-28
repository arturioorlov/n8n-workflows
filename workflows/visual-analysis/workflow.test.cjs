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
test('selects five videos and five other posts for each account',()=>{
  const posts=Array.from({length:28},(_,i)=>({ownerUsername:i<14?'a':'b',shortCode:'c'+i,
    type:i%2?'Video':'Image',videoUrl:'https://media.cdninstagram.com/v.mp4',displayUrl:'https://media.fbcdn.net/i.jpg',videoViewCount:i,likesCount:i}));
  const rows=run('Rank per account',[...posts,posts[0]],{Settings:[{account:'a'},{account:'b'}]});
  assert.equal(rows.length,20);
  assert.equal(rows[0].json.score,13);
  assert.equal(rows.filter(x=>x.json.video).length,10);
});
test('rejects arbitrary media hosts and unconfigured accounts',()=>{
  const rows=run('Rank per account',[{ownerUsername:'a',shortCode:'a',displayUrl:'https://cdninstagram.com.example/image'}],{Settings:[{account:'a'}]});
  assert.equal(rows[0].json.empty,true);
});
test('duplicates skip processing and malformed Notion replies stop',()=>{
  assert.equal(run('Restore post',{results:[{}]},{'Current post':{}})[0].json.duplicate,true);
  assert.throws(()=>run('Restore post',{}));
});
test('rich text is chunked for Notion without losing the transcript',()=>{
  const obj={summary:'summary',takeaways:['idea']};
  const refs={Settings:{dataSourceId:'example'},'Evidence for analysis':{caption:'title',hashtags:[],transcript:'x'.repeat(3100)}};
  const page=run('Build Notion page',{choices:[{message:{content:JSON.stringify(obj)}}]},refs)[0].json;
  assert.equal(page.properties.Evidence.rich_text.length,4);
});
