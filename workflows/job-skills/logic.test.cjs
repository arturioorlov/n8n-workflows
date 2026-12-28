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
  const response = direct ? { results } : { output: { results, signals: [] } };
  const [batch] = run('Validate and expand', [response], { 'Prepare evidence': prepared }, 2);
  assert.deepEqual(JSON.parse(Buffer.from(batch.packet, 'base64').toString('utf8')), batch.records);
  assert.ok(!batch.packet.includes(';'));
  return batch.records;
}

test('explicit job problems are persisted separately and must cite an excerpt', () => {
  const [prepared] = run('Prepare evidence', [{ id: 3, title: 'Analyst', body: 'Our reports time out.' }]);
  const signal = { job_id: 3, problem: 'Timeout', severity: 4, quote: 'Our reports time out.', solution_gap: '' };
  const validate = entry => run('Validate and expand', [{ output: { results: [], signals: [entry] } }], { 'Prepare evidence': prepared })[0];
  const batch = validate(signal);
  assert.deepEqual(batch.signals[0].source_ids, [3]);
  assert.deepEqual(JSON.parse(Buffer.from(batch.signalPacket, 'base64').toString()), batch.signals);
  assert.throws(() => validate({ ...signal, quote: 'Unexpected' }), /signal quote/);
});

test('skills need an exact excerpt and count once per job', () => {
  const [prepared] = run('Prepare evidence', [{ id: 2, title: 'Engineer', body: 'SQL is required' }]);
  const signal = { job_id: 2, skill: 'SQL', priority: 'required', quote: 'SQL is required' };
  const records = parse(prepared, [signal, { ...signal, priority: 'preferred' }]);
  assert.equal(records.length, 1);
  assert.equal(records[0].priority, 'required');
  assert.throws(() => parse(prepared, [{ ...signal, job_id: 3 }]), /job ID/);
  assert.throws(() => parse(prepared, [{ ...signal, quote: 'Python' }]), /quote/);
  const [report] = run('Run summary', [{ page: 0, pending: 0 }], { 'Validate and expand': { ids: prepared.ids, records } });
  assert.deepEqual(report.skills, [{ skill: 'SQL', postings: 1, required: 1, preferred: 0, job_ids: [2] }]);
});
