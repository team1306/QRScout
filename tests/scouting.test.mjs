import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  csvFilename,
  serializeCsv,
  serializeRow,
} from '../src/util/serialize.ts';
import { configSchema } from '../src/components/inputs/BaseInputProps.ts';

const row = (values, separator = '\t') =>
  serializeRow(
    values.map(value => ({ value })),
    separator,
  );

test('preserves order, false, zero and empty cells', () => {
  assert.equal(row([null, false, 0, true, undefined]), '\tfalse\t0\ttrue\t');
});
test('uses the team number and configured delimiter', () => {
  assert.equal(row([{ teamNumber: 2713, robot: 'red1' }, 12], '|'), '2713|12');
});
test('notes cannot introduce another spreadsheet row', () => {
  assert.equal(row(['a\r\nb\rc\nd', 'é']), 'a b c d\té');
});
test('csv is a header row of codes followed by one row of values', () => {
  assert.equal(
    serializeCsv([
      { code: 'a', value: 1 },
      { code: 'b', value: false },
      { code: 'c', value: null },
      { code: 'robot', value: { teamNumber: 1306, robotPosition: 'R2' } },
    ]),
    'a,b,c,robot\r\n1,false,,1306\r\n',
  );
});
test('csv quotes commas and quotes and keeps notes on one line', () => {
  assert.equal(
    serializeCsv([
      { code: 'notes', value: 'fast, "smooth"\r\ndrive' },
      { code: 'x,y', value: 'ok' },
    ]),
    'notes,"x,y"\r\n"fast, ""smooth"" drive",ok\r\n',
  );
});
test('csv file name uses the team and match and is safe to save', () => {
  const fields = [
    { code: 'robot', value: { teamNumber: 1306, robotPosition: 'R2' } },
    { code: 'matchNumber', value: 12 },
  ];
  assert.equal(csvFilename(fields), '1306-M12.csv');
  assert.equal(csvFilename([]), 'qrscout.csv');
  assert.equal(
    csvFilename([{ code: 'matchNumber', value: 'a/b c' }]),
    'Ma_b_c.csv',
  );
});
test('production config passes the application schema', () => {
  const store = readFileSync('src/store/store.ts', 'utf8');
  const path = store.match(
    /import configJson from ['"]\.\.\/\.\.\/(config\/[^'"]+)['"]/,
  )[1];
  const config = JSON.parse(readFileSync(path, 'utf8'));
  const parsed = configSchema.parse(config);
  assert.ok(parsed.sections.length > 0);
  assert.equal(
    configSchema.safeParse({ ...config, sections: null }).success,
    false,
  );
});
