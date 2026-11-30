import { defineConfig } from 'vitest/config';
import vitePluginVue from '@vitejs/plugin-vue';
import vitePluginJsx from '@vitejs/plugin-vue-jsx';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.spec.[jt]s?(x)', 'packages/hooks/**/*.spec.[jt]s?(x)', 'packages/cool-design/**/*.spec.[jt]s?(x)', 'examples/**/*.spec.[jt]s?(x)'],
    restoreMocks: true,
    // 限制并行的 jsdom 和模块转换任务，避免高核机器冷启动时挤占测试时间。
    maxThreads: 4,
    minThreads: 2,
    experimentalVmThreads: true,
    // 发布产物与 Sass 检查使用独立进程，避免与 VM 测试环境混用模块。
    poolMatchGlobs: [['**/__test__/package-exports.spec.ts', 'child_process']]
  },
  plugins: [vitePluginVue(), vitePluginJsx()]
});
