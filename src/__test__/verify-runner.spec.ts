import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'vitest';

const runner = resolve('scripts/verify.mjs');
const checks = ['typecheck', 'typecheck:docs', 'lint'];
const stages = ['build', 'verify:exports', 'test', 'build:docs'];
const nativeManager = process.env.npm_execpath?.match(/\.exe$/i)?.input;

function execute(fail = '', packageManager?: string) {
  const prefix = join(tmpdir(), 'cool-design-verify-');
  const directory = mkdtempSync(prefix);
  if (!directory.startsWith(prefix)) throw new Error('临时目录超出预期范围');
  const manager = join(directory, 'manager.mjs');
  const trace = join(directory, 'trace.jsonl');
  writeFileSync(trace, '');
  writeFileSync(manager, `
    import { appendFileSync, readFileSync } from 'node:fs';
    const task = process.argv[3];
    const checks = ${JSON.stringify(checks)};
    const record = (event) => appendFileSync(process.env.VERIFY_TRACE, JSON.stringify({task, event}) + '\\n');
    record('start');
    function finish() { record('end'); process.exitCode = task === process.env.VERIFY_FAIL ? 3 : 0; }
    function waitForPeers() {
      const events = readFileSync(process.env.VERIFY_TRACE, 'utf8').trim().split('\\n').map(JSON.parse);
      if (checks.every((name) => events.some((item) => item.task === name && item.event === 'start'))) finish();
      else setTimeout(waitForPeers, 10);
    }
    if (checks.includes(task)) waitForPeers(); else finish();
  `);
  if (packageManager) {
    writeFileSync(join(directory, 'package.json'), JSON.stringify({
      scripts: Object.fromEntries([...checks, ...stages].map((task) => [task, `node manager.mjs run ${task}`]))
    }));
  }
  try {
    let status = 0;
    try {
      execFileSync(process.execPath, [runner], {
        cwd: directory,
        env: { ...process.env, npm_execpath: packageManager ?? manager, VERIFY_TRACE: trace, VERIFY_FAIL: fail },
        stdio: 'pipe',
        timeout: packageManager ? 20000 : 4000
      });
    } catch (error) {
      status = (error as { status: number }).status;
    }
    const events: { task: string; event: string }[] = readFileSync(trace, 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line));
    return { status, events };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('检查并行执行，产物检查和测试严格等待构建完成', () => {
  const { status, events } = execute();
  expect(status).toBe(0);
  expect(events.slice(0, 3).map((item) => item.task).sort()).toEqual([...checks].sort());
  expect(events.slice(0, 3).every((item) => item.event === 'start')).toBe(true);
  expect(events.slice(6)).toEqual(stages.flatMap((task) => [{ task, event: 'start' }, { task, event: 'end' }]));
});

test('任意前置检查失败时不启动构建', () => {
  const { status, events } = execute('typecheck:docs');
  expect(status).toBe(3);
  expect(events).toHaveLength(6);
  expect(events.every((item) => checks.includes(item.task))).toBe(true);
});

test('产物检查失败时不启动测试和文档构建', () => {
  const { status, events } = execute('verify:exports');
  expect(status).toBe(3);
  expect(events.slice(6)).toEqual(['build', 'verify:exports'].flatMap((task) => [{ task, event: 'start' }, { task, event: 'end' }]));
});

test.runIf(nativeManager)('原生 pnpm 可执行文件能够运行完整校验', () => {
  const { status, events } = execute('', nativeManager);
  expect(status).toBe(0);
  expect(events.slice(6)).toEqual(stages.flatMap((task) => [{ task, event: 'start' }, { task, event: 'end' }]));
}, 25000);

test.runIf(nativeManager)('原生 pnpm 可执行文件保留失败退出码并停止后续校验', () => {
  const { status, events } = execute('verify:exports', nativeManager);
  expect(status).toBe(3);
  expect(events.slice(6)).toEqual(['build', 'verify:exports'].flatMap((task) => [{ task, event: 'start' }, { task, event: 'end' }]));
}, 25000);
