const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(p, 'utf8');
const folders = fs.readdirSync(path.join(root, 'workflows'));
const ids = new Set();
const paths = new Set();
const asyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const index = read(path.join(root, 'README.md'));
const connections = read(path.join(root, 'CONNECTIONS.md'));
const routes = new Set();
test('all 21 folders have an import, guide, tests and connection checklist', () => {
  assert.equal(folders.length, 21);
  for (const folder of folders) {
    const dir = path.join(root, 'workflows', folder);
    assert.ok(fs.readdirSync(dir).some(name => name.endsWith('.test.cjs')));
    for (const file of ['workflow.json', 'README.md']) {
      assert.ok(index.includes('(workflows/' + folder + '/' + file + ')'));
      assert.ok(fs.statSync(path.join(dir, file)).isFile());
    }
    assert.ok(connections.includes('(workflows/' + folder + '/README.md)'));
  }
});
for (const folder of folders) {
  const input = read(path.join(root, 'workflows', folder, 'workflow.json'));
  const w = JSON.parse(input);
  test(folder + ' has a portable, inactive graph with valid local references', () => {
    const names = new Set(w.nodes.map(n => n.name));
    assert.equal(w.active,false);
    assert.equal(names.size,w.nodes.length);
    assert.equal(w.settings.saveManualExecutions,false);
    assert.equal(w.settings.saveDataSuccessExecution,'none');
    assert.equal(w.settings.saveDataErrorExecution,'none');
    for(const k of ['id','owner','projectId','meta','versionId','pinData','staticData','shared','tags']) {
      assert.ok(!Object.hasOwn(w,k), 'Remove '+k);
    }
    const adjacent = new Map([...names].map(s => [s, new Set()]));
    const starts = [];
    for (const n of w.nodes) {
      assert.ok(!ids.has(n.id)); ids.add(n.id);
      assert.ok(!n.credentials && !n.webhookId && !n.disabled,n.name);
      const p=n.parameters;
      if (n.type.endsWith('Trigger') || n.type.endsWith('.webhook')) starts.push(n.name);
      if (n.type.endsWith('.webhook')) {
        assert.equal(p.authentication,'headerAuth');
        assert.ok(p.path && !paths.has(p.path)); paths.add(p.path);
      }
      if (n.type.endsWith('.code')) {
        assert.doesNotThrow(()=>new asyncFunction(p.jsCode), n.name);
        assert.doesNotMatch(p.jsCode, /(?:new\s+URL(?:SearchParams)?\(|\brequire\s*\(|\bfetch\s*\(|\$env\b|\bprocess\.env)/);
      }
      if (n.type.endsWith('.httpRequest') && p.authentication && p.authentication !== 'none') {
        // Destinations using credentials must be fixed in the template.
        assert.match(p.url,/^(?:=\{\{\s*['"])?(?:https:\/\/[a-z0-9.-]+\/|http:\/\/127\.0\.0\.1:8789\/)/i,n.name);
      }
      const params = JSON.stringify(p);
      assert.doesNotMatch(params,/"(?:cachedResultUrl|cachedResultName|access_token|password|apiKey|privateKey)"\s*:/i);
      for (const [,name] of params.matchAll(/\$\('([^']+)'\)/g)) {
        assert.ok(names.has(name), 'Reference in '+n.name+' is missing: '+name);
      }
    }
    for(const [src,kinds] of Object.entries(w.connections)){
      assert.ok(names.has(src));
      for (const [port,groups] of Object.entries(kinds)) {
        for(const link of groups.flat().filter(Boolean)) {
          assert.equal(link.type,port);
          assert.ok(names.has(link.node));
          if(port==='main') adjacent.get(src).add(link.node);
          else adjacent.get(link.node).add(src);
        }
      }
    }
    const reached=new Set(starts);
    for(const from of reached)for(const dest of adjacent.get(from))reached.add(dest);
    assert.deepEqual([...names].filter(s=>!reached.has(s)),[]);
  });
}
