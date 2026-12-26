import assert from 'node:assert/strict';
import test from 'node:test';

import regions from '../../../data/regions.json' with { type: 'json' };
import { currentSido } from './currentSido.ts';

test('old province names become the ones the region filters use', () => {
  for (const name of ['강원도', '전라북도', '전라남도', '광주광역시'])
    assert.ok(currentSido(name) in regions, name);
  assert.equal(currentSido('부산광역시'), '부산광역시');
  assert.equal(currentSido('모르는 곳'), '모르는 곳');
});
