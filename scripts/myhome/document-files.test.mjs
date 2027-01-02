import assert from 'node:assert/strict';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { readDocument } from './document-files.mjs';

test('원문을 읽는 프로그램에 인증키를 넘기지 않는다', async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), 'document-files-'));
  const parser = path.join(folder, 'parser');
  await writeFile(
    parser,
    `#!${process.execPath}\nconsole.log(JSON.stringify(Object.keys(process.env)));\n`,
  );
  await chmod(parser, 0o700);
  const before = { ...process.env };
  t.after(async () => {
    process.env = before;
    await rm(folder, { recursive: true, force: true });
  });
  Object.assign(process.env, {
    MYHOME_PYTHON: parser,
    SUPABASE_SECRET_KEY: 'secret',
    HOUSING_MUSE_TOKEN: 'secret',
    DATA_GO_KR_SERVICE_KEY: 'secret',
  });

  const names = await readDocument('notice.pdf');
  assert.ok(names.includes('PATH'));
  assert.deepEqual(
    names.filter((name) => /KEY|TOKEN|SECRET|MYHOME/.test(name)),
    [],
  );
});
