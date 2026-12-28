const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nodes } = require('./workflow.json');

function run(name, rows, context = {}, page = 0) {
  const node = nodes.find(node => node.name === name);
  assert.ok(node, name);
  const source = node.parameters.jsCode;
  const items = rows.map(json => ({ json }));
  const input = { all: () => items, first: () => items[0] };
  const get = label => ({
    first: (branch, index) => {
      if (Array.isArray(context[label])) return { json: context[label][index] };
      assert.equal(index, page);
      assert.ok(context[label], label);
      return { json: context[label] };
    }
  });
  return new Function('$input', '$', '$runIndex', source)(input, get, page).map(item => item.json);
}

test('empty queues stop, duplicate IDs are rejected', () => {
  assert.deepEqual(run('Prepare embeddings', []), []);
  assert.deepEqual(run('Prepare embeddings', [{}]), []);
  assert.deepEqual(run('Prepare embeddings', [{ success: true }]), []);
  const row = { id: 1, body: 'Sample' };
  assert.throws(() => run('Prepare embeddings', [row, row]), /duplicate ID/);
});

function embedded(rows, vectors) {
  const prepared = run('Prepare embeddings', rows)[0];
  assert.equal(prepared.request.input.length, rows.length);
  const data = vectors.map((embedding, index) => ({ index, embedding })).reverse();
  return run('Match embeddings', [{ data }], { 'Prepare embeddings': prepared }, 1);
}

test('vectors are matched by index and malformed batches fail', () => {
  const rows = [{ id: 2, body: 'A' }, { id: 1, body: 'B' }];
  assert.throws(() => embedded(rows, [[0, 1]]), /count/);
  assert.throws(() => embedded(rows, [[1], [0, 1]]), /dimensions/);
  assert.throws(() => embedded(rows, [[0, 0], [1, 0]]), /Zero-length/);
  const prepared = run('Prepare embeddings', rows)[0];
  const same = { index: 0, embedding: [1] };
  assert.throws(() => run('Match embeddings', [{ data: [same, same] }], { 'Prepare embeddings': prepared }), /index/);
});

test('the last page reports committed input counts from all iterations', () => {
  const [page] = run('Track page', [{ pending: '7' }], {}, 1);
  const context = { 'Validate and expand': [
    { ids: [1, 2], records: [] }, { ids: [3], records: [] }
  ] };
  const [report] = run('Run summary', [page], context);
  assert.equal(report.reviewed, 3);
  assert.equal(report.pending, 7);
  assert.equal(report.pages, 2);
  assert.equal(report.generated, 0);
  const write = nodes.find(n => n.name === 'Save results and mark sources').parameters;
  assert.equal(write.options.queryBatching, 'transaction');
  assert.match(write.query, /INSERT INTO lab_processed[\s\S]*INSERT INTO[\s\S]*SET src.processed_at/);
  assert.ok(!write.query.includes('{{'));
});

function parse(prepared, results, direct = false) {
  const response = direct ? { results } : { output: { results } };
  const [batch] = run('Validate and expand', [response], { 'Prepare evidence': prepared }, 2);
  assert.deepEqual(JSON.parse(Buffer.from(batch.packet, 'base64').toString('utf8')), batch.records);
  assert.ok(!batch.packet.includes(';'));
  return batch.records;
}

test('identical directions produce one group, with no vectors in the prompt', () => {
  const rows = [{ id: 1, body: 'A' }, { id: 2, body: 'B' }];
  const items = embedded(rows, [[1, 0], [0.5, 0]]);
  assert.deepEqual(items[0].embedding, [1, 0]);
  const groups = run('Cluster by cosine', items);
  assert.equal(groups.length, 1);
  const [prepared] = run('Prepare evidence', groups);
  assert.ok(!JSON.stringify(prepared).includes('embedding'));
});

test('two groups, aggregate metrics, provenance and complete output coverage', () => {
  const inputs = [1, 2, 3, 4].map(id => ({ id, body: 'Topic ' + id, details: { severity: id, frequency: 2 } }));
  const groups = run('Cluster by cosine', embedded(inputs, [[1, 0], [1, 0], [0, 1], [0, 1]]));
  assert.deepEqual(groups.map(g => g.size), [2, 2]);
  const [prepared] = run('Prepare evidence', groups);
  const result = { group_id: 0, opportunity: 'Export', problem: 'Timeout', product_idea: 'Split jobs',
    experiment: 'Retry one job', limitation: 'Small sample' };
  assert.throws(() => parse(prepared, [result]), /Missing cluster/);
  assert.throws(() => parse(prepared, [result, result]), /duplicate cluster/);
  const records = parse(prepared, [result, { ...result, group_id: 1 }]);
  assert.equal(records[0].avg_severity, 1.5);
  assert.deepEqual(records[1].source_ids, [3, 4]);
});
