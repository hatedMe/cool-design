import { expect, test } from 'vitest';
import { navigationGroups } from '../../doc/site/catalog';

test('Countdown 可通过组件导航及组件名搜索发现', () => {
  const results = navigationGroups.flatMap(group => group.pages)
    .filter(page => page.title.toLowerCase().includes('countdown'));
  expect(results.map(page => page.id)).toEqual(['components/countdown']);
});
