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
  assert.deepEqual(run('Prepare evidence', []), []);
  assert.deepEqual(run('Prepare evidence', [{}]), []);
  assert.deepEqual(run('Prepare evidence', [{ success: true }]), []);
  const row = { id: 1, body: 'Sample' };
  assert.throws(() => run('Prepare evidence', [row, row]), /duplicate ID/);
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

const signal = { group_id: 1, problem: 'Export fails', severity: 4, signal_type: 'pain',
  existing_solution: '', solution_gap: 'Retry button', source_ids: [1] };

test('late parents, fresh-only IDs and cross-thread citations', () => {
  const reply = { id: 2, parent_id: 1, fresh: 1, body: 'Export fails' };
  const [prepared] = run('Prepare evidence', [reply, { id: 1, parent_id: null, fresh: 0, body: 'Export' },
    { id: 3, parent_id: null, fresh: 1, body: 'Search' }]);
  assert.deepEqual(prepared.ids, [2, 3]);
  assert.throws(() => parse(prepared, [signal]), /source ID/);
  assert.throws(() => parse(prepared, [{ ...signal, source_ids: [3] }]), /source ID/);
  assert.throws(() => run('Prepare evidence', [reply]), /root/);
  assert.equal(parse(prepared, [{ ...signal, source_ids: [2, 2] }])[0].frequency, 1);
  assert.deepEqual(parse(prepared, []), []);
});
