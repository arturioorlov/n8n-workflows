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
    all: () => context[label].map(json => ({ json })),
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

test('50-item chunks, reversed response order and invalid indices', () => {
  const base = { 'Choose base idea': { model: 'test' } };
  const input = Array.from({ length: 51 }, (_, i) => ({ id: i + 1, body: 'A; ' + i }));
  const batches = run('Prepare embeddings', input, base);
  assert.deepEqual(batches.map(b => b.rows.length), [50, 1]);
  const replies = batches.map(b => ({ data: b.rows.map(({ id }, index) => ({ index, embedding: [1, id / 100] })).reverse() }));
  const context = { 'Prepare embeddings': batches };
  const results = run('Match embeddings', replies, context);
  assert.deepEqual(results[0].embedding, [1, 0.01]);
  assert.equal(Buffer.from(results[50].body_b64, 'base64').toString('utf8'), 'A; 50');
  replies[1].data[0].index++;
  assert.throws(() => run('Match embeddings', replies, context), /index/);
});

test('cache accepts arrays or JSON, excludes the base and keeps the top 20', () => {
  const context = { 'Choose base idea': { baseId: 99 } };
  const input = [{ idea_id: 99, embedding_json: '[1,0]' },
    ...Array.from({ length: 25 }, (_, i) => ({ idea_id: i + 1, embedding_json: [1, i / 25] }))];
  const decoded = run('Decode cached vectors', input, context);
  const [report] = run('Rank top neighbors', decoded);
  assert.equal(report.candidate_count, 25);
  assert.deepEqual(report.neighbors.map(n => n.neighbour_id), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(report.neighbors[0].similarity, 1);
  assert.deepEqual(run('Rank top neighbors', decoded.slice(0, 1))[0].neighbors, []);
  assert.throws(() => run('Decode cached vectors', input.slice(1), context), /Base idea/);
  input[1].embedding_json = [0, 0];
  assert.throws(() => run('Decode cached vectors', input, context), /invalid vector/);
});
