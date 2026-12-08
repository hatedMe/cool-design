import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';

const packageManager = process.env.npm_execpath;
if (!packageManager) throw new Error('请通过 pnpm verify 运行完整校验');
const isNativeManager = /\.exe$/i.test(packageManager);

function run(task) {
  const started = performance.now();
  console.log(`[校验] 开始 ${task}`);
  return new Promise((resolve) => {
    const child = spawn(isNativeManager ? packageManager : process.execPath,
      [...(isNativeManager ? [] : [packageManager]), 'run', task], { stdio: 'inherit' });
    child.once('error', (error) => console.error(`[校验] ${task} 启动失败：${error.message}`));
    child.once('close', (code) => {
      console.log(`[校验] ${task} ${code === 0 ? '通过' : '失败'}，耗时 ${((performance.now() - started) / 1000).toFixed(2)} 秒`);
      resolve(code ?? 1);
    });
  });
}

const started = performance.now();
const checks = await Promise.all(['typecheck', 'typecheck:docs', 'lint'].map(run));
process.exitCode = checks.find((code) => code !== 0) ?? 0;
if (!process.exitCode) {
  for (const task of ['build', 'verify:exports', 'test', 'build:docs']) {
    process.exitCode = await run(task);
    if (process.exitCode) break;
  }
}
console.log(`[校验] 总耗时 ${((performance.now() - started) / 1000).toFixed(2)} 秒`);
