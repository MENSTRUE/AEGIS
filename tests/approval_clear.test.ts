import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/security/engine.ts';

test('clear cancels pending approval without execution', () => {
    assert.equal(typeof engine.cancelPendingRun, 'function');
    const run = engine.execute(engine.missions[4], []);
    const next = engine.cancelPendingRun(run, [run.id]);
    assert.equal(next.pending, false);
    assert.equal(next.executed, false);
    assert.deepEqual(next.after, run.before);
    assert.equal(next.event.result, 'Cancelled without execution');
    assert.equal(engine.resolve(next, true, []).executed, false);
});

test('clear preserves unrelated and completed runs', () => {
    const first = engine.execute(engine.missions[4], []);
    const second = engine.execute(engine.missions[4], []);
    const completed = engine.resolve(first, true, []);
    assert.equal(engine.cancelPendingRun(second, [first.id]), second);
    assert.equal(engine.cancelPendingRun(completed, [first.id]), completed);
});
