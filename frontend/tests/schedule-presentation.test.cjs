const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = readFileSync(join(__dirname, '../src/pages/schedulePresentation.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const context = { exports: {} };
vm.runInNewContext(compiled, context);
const { currentDay, timeToMinutes, slotStatus, slotDuration, formatHours } = context.exports;
const slot = { day: 'Monday', startTime: '09:00', endTime: '10:00' };
const monday = (hour, minute = 0) => new Date(2026, 11, 14, hour, minute);

test('class state changes at start and end boundaries', () => {
  assert.equal(slotStatus(slot, monday(8, 59)), 'upcoming');
  assert.equal(slotStatus(slot, monday(9)), 'live');
  assert.equal(slotStatus(slot, monday(9, 59)), 'live');
  assert.equal(slotStatus(slot, monday(10)), 'finished');
});
test('finished classes stay finished at the end of the day', () => {
  assert.equal(slotStatus(slot, monday(18)), 'finished');
});
test('Sunday is not treated as Monday', () => {
  const sunday = new Date(2026, 11, 13, 9, 30);
  assert.equal(currentDay(sunday), undefined);
  assert.equal(slotStatus(slot, sunday), null);
});
test('other weekdays do not get today status', () => {
  assert.equal(slotStatus(slot, new Date(2026, 11, 15, 9, 30)), null);
});
test('invalid times and reversed intervals do not produce live classes', () => {
  for (const value of ['-1:30', '24:00', '10:60', '9:00', '', 'abc']) assert.equal(timeToMinutes(value), null);
  assert.equal(timeToMinutes('09:30'), 570);
  assert.equal(slotStatus({ ...slot, endTime: '08:00' }, monday(9)), null);
  assert.equal(slotDuration({ ...slot, endTime: '08:00' }), 0);
});
test('duration labels handle partial and whole hours', () => {
  assert.equal(formatHours(slotDuration({ startTime: '09:15', endTime: '10:45' })), '1h 30m');
  assert.equal(formatHours(45), '45m');
  assert.equal(formatHours(60), '1h');
});
