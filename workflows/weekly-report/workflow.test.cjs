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

test('keeps ranked rows and escapes Markdown metacharacters', () => {
  const row = run('Build report',[{week_start:'2026-01-05',id:7,title:'[sample](x)\n*new*'},{id:2,title:'two'}])[0].json;
  assert.equal(JSON.parse(row.stats_json).count,2);
  assert.ok(row.report_markdown.includes('- [7] \\[sample\\]\\(x\\) \\*new\\*\n- [2] two'));
});
test('an empty week has a stable identity and zero items', () => {
  const empty = run('Build report',[{week_start:'2026-01-05',id:null}])[0].json;
  assert.equal(empty.stats_json,'{"count":0}');
  assert.equal(empty.week_start,'2026-01-05');
  assert.match(empty.report_markdown,/No items/);
  assert.throws(()=>run('Build report',[{}]));
});
test('write uses bound parameters and a unique week key',()=>{
  const p=workflow.nodes.find(n=>n.name==='Store').parameters;
  assert.match(p.query,/ON DUPLICATE KEY UPDATE/);
  assert.doesNotMatch(p.query,/\{\{/);
  assert.match(p.options.queryReplacement,/report_markdown/);
});
