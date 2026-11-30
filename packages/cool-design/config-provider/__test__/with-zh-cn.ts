import { config } from '@vue/test-utils';
import { computed } from 'vue';
import { beforeEach, afterEach } from 'vitest';
import { configKey, defaultConfig, zhCn } from '../context';
let previous: unknown;
beforeEach(() => {
  previous = config.global.provide[configKey as symbol];
  config.global.provide[configKey as symbol] = computed(() => ({ ...defaultConfig, locale: zhCn }));
});
afterEach(() => {
  if (previous === undefined) delete config.global.provide[configKey as symbol];
  else config.global.provide[configKey as symbol] = previous;
});
