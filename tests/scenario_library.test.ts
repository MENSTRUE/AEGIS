import {test} from 'node:test';
import assert from 'node:assert/strict';
import {missions, execute} from '../src/security/engine.ts';
import {initialPolicies} from '../src/data/fixtures.ts';
import {
  browserScenarios,
  browserScenarioIndex
} from '../src/security/scenarioLibrary.ts';

test('browser catalog contains six real executable fixtures', () => {
  assert.equal(browserScenarios.length, 6);
  assert.equal(
    new Set(browserScenarios.map(s => s.scenario_id)).size,
    6
  );
  assert.equal(browserScenarios.filter(s => s.benign).length, 3);
  assert.equal(browserScenarios.filter(s => !s.benign).length, 3);
});

test('every catalog scenario links to its correct executable mission', () => {
  for (const scenario of browserScenarios) {
    const index = browserScenarioIndex(scenario.scenario_id);
    const mission = missions[index];

    assert.equal(mission.id, scenario.scenario_id);

    const run = execute(mission, initialPolicies);
    const outcome = run.decision.toLowerCase().replace(/ /g, '_');

    assert.equal(outcome, scenario.expected_outcome);
  }
});

test('unknown browser scenario uses safe default selection', () => {
  assert.equal(browserScenarioIndex(null), 0);
  assert.equal(browserScenarioIndex('unknown-id'), 0);
});
