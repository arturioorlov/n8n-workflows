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

const tile = '<div class="tgme_widget_message_wrap js-widget_message_wrap"><div data-post="sample/9"><div class="tgme_widget_message_text js-message_text">A &amp; B<br/>second</div><span class="tgme_widget_message_views">2.3K</span><a href="https://t.me/sample/9" class="tgme_widget_message_photo_wrap" style="background-image:url(\'https://example.invalid/img\')"></a></div></div>';
const parse = data => run('Parse public posts',[{data}],{'One channel':[{channel:'sample'}]})[0].json;
test('posts stay attached to the selected channel and are deduplicated',()=>{
 const v=parse(tile+tile+tile.replace('sample/9','another/9'));
 assert.equal(v.postCount,1);
 const p=v.allPosts[0];
 assert.equal(p.text,'A & B\nsecond');assert.equal(p.views,2300);
 assert.equal(p.photoThumbUrl,'https://example.invalid/img');
 assert.equal(p.postId,'sample/9');
});
test('bad previews and unset channels stop before the write',()=>{
 assert.throws(()=>parse('unavailable'));assert.throws(()=>run('Channel settings',[{}]));
});
test('raw sheet format and a stable post ID keep updates safe to repeat',()=>{
 const p=workflow.nodes.find(n=>n.type.endsWith('.googleSheets')).parameters;
 assert.equal(p.options.cellFormat,'RAW');assert.deepEqual(p.columns.matchingColumns,['postId']);
 assert.equal(parse(tile.replace('2.3K','0')).allPosts[0].views,0);
});
