import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun, step } from './site/simulation.mjs';

test('required every step queries four times and exhausts the budget', () => {
  let run = createRun(4);
  for (let index = 0; index < 4; index++) run = step(run, 'always');
  assert.deepEqual(run.history.map(event => event.action), Array(4).fill('tool'));
  assert.equal(run.status, 'limit');
  assert.equal(run.calls, 4);
  assert.equal(step(run, 'first'), run);
});

test('first-only queries and then answers with two steps to spare', () => {
  const run = step(step(createRun(4), 'first'), 'first');
  assert.deepEqual(run.history.map(event => event.action), ['tool', 'answer']);
  assert.equal(run.status, 'answered');
  assert.equal(run.calls, 1);
  assert.equal(run.limit - run.history.length, 2);
});

test('changing the rule applies only to the next step and records the prediction', () => {
  const before = step(createRun(4), 'always', 'tool');
  const after = step(before, 'first', 'tool');
  assert.deepEqual(after.history.map(event => [event.policy, event.correct]), [
    ['always', true],
    ['first', false],
  ]);
  assert.equal(before.history.length, 1);
  assert.equal(after.status, 'answered');
});

test('a one-step budget stops after the lookup under either policy', () => {
  for (const policy of ['always', 'first']) {
    const run = step(createRun(1), policy);
    assert.equal(run.status, 'limit');
    assert.equal(run.history[0].correct, null);
  }
});

test('an answer on the final allowed step still completes the task', () => {
  const run = step(step(createRun(2), 'first'), 'first');
  assert.equal(run.status, 'answered');
  assert.equal(step(run, 'always'), run);
});

test('rejects unsupported budgets, strategies and predictions explicitly', () => {
  for (const invalid of [0, 9, 1.5, '4']) {
    assert.throws(() => createRun(invalid), RangeError);
  }
  const run = createRun(4);
  assert.throws(() => step(run, 'other'), RangeError);
  assert.throws(() => step(run, 'first', 'other'), RangeError);
});
