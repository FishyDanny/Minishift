import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  WEDNESDAY_START_DEFAULT,
  WEDNESDAY_START_MAX,
  WEDNESDAY_START_MIN,
  checkRoster,
  formatClock,
  formatHours,
} from './rosterCheck.ts';

describe('illustrative roster check', () => {
  it('starts refused: Tuesday close to Wednesday open leaves 7 hours of rest', () => {
    const result = checkRoster(WEDNESDAY_START_DEFAULT);
    assert.equal(result.restHours, 7);
    assert.equal(result.restShortfall, 3);
    assert.equal(result.restWithinRule, false);
    assert.equal(result.dailyWithinCap, true);
    assert.equal(result.refused, true);
  });

  it('is proposed once the rest reaches the documented 10 hours', () => {
    const result = checkRoster(9.5);
    assert.equal(result.restHours, 10);
    assert.equal(result.restShortfall, 0);
    assert.equal(result.refused, false);
  });

  it('is still refused half an hour short of the rule', () => {
    const result = checkRoster(9);
    assert.equal(result.restHours, 9.5);
    assert.equal(result.refused, true);
  });

  it('keeps the whole slider range inside the daily cap', () => {
    for (const start of [WEDNESDAY_START_MIN, WEDNESDAY_START_MAX]) {
      assert.equal(checkRoster(start).dailyWithinCap, true);
    }
  });

  it('formats clock times and hours the way the docket prints them', () => {
    assert.equal(formatClock(6.5), '6:30am');
    assert.equal(formatClock(12), '12:00pm');
    assert.equal(formatClock(0), '12:00am');
    assert.equal(formatClock(23.5), '11:30pm');
    assert.equal(formatClock(14.5), '2:30pm');
    assert.equal(formatHours(7), '7h');
    assert.equal(formatHours(8.5), '8.5h');
  });
});
