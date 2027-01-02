import assert from 'node:assert/strict';
import test from 'node:test';

import { MarriageStatus } from '../../../entities/household-profiles/model/types.ts';
import { householdSizeNote, readHouseholdSize } from './householdSizeNote.ts';

test('asks couples with a household of one to check the number', () => {
  assert.equal(
    householdSizeNote(MarriageStatus.MARRIED, 1),
    '배우자를 포함한 수인지 확인해 주세요. 1명으로 두면 소득 기준은 비교하지 않아요.',
  );
  assert.equal(
    householdSizeNote(MarriageStatus.PROSPECTIVE, 1),
    '결혼할 사람을 포함한 수인지 확인해 주세요. 1명으로 두면 소득 기준은 비교하지 않아요.',
  );
});

test('stays quiet for singles, larger households and empty answers', () => {
  for (const [status, size] of [
    [MarriageStatus.OTHER, 1],
    [null, 1],
    [undefined, 1],
    [MarriageStatus.MARRIED, 2],
    [MarriageStatus.MARRIED, null],
  ])
    assert.equal(householdSizeNote(status, size), null);
});

test('reads the typed number like the form does', () => {
  assert.equal(readHouseholdSize('01'), 1);
  assert.equal(readHouseholdSize('12'), 12);
  for (const text of ['', ' 1', '1명', '-1', '1.5']) assert.equal(readHouseholdSize(text), null);
});
