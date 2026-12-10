import { expect, test } from 'vitest';
import { navigationGroups, pages } from '../../doc/site/catalog';

test('复制的演示代码不引用仓库内部模块', async () => {
  const failures = await Promise.all(pages.flatMap(page => page.demos.map(async demo =>
    /\bfrom\s+['"]\.{1,2}\//.test(await demo.loadSource()) ? `${page.id}/${demo.name}` : null
  )));
  expect(failures.filter(Boolean)).toEqual([]);
});

test('浏览器没有 Array.prototype.at 时仍能复制虚拟表格示例', async () => {
  const demo = pages.find(page => page.id === 'components/table-v2')!.demos.find(demo => demo.name === 'basic')!;
  await demo.loadSource();
  const descriptor = Object.getOwnPropertyDescriptor(Array.prototype, 'at')!;
  try {
    Reflect.deleteProperty(Array.prototype, 'at');
    expect(await demo.loadSource()).toContain("from 'cool-design/table-v2'");
  } finally {
    Object.defineProperty(Array.prototype, 'at', descriptor);
  }
});

test('独立子页可从主页面访问，站内文档链接均有目标', () => {
  const mainPages = navigationGroups.flatMap(group => group.pages);
  const mainIds = new Set(mainPages.map(page => page.id));
  const pageIds = new Set(pages.map(page => page.id));
  const links = (markdown: string) => [...markdown.matchAll(/\]\(#\/((?:components|guide)\/[^)\s#]+)/g)].map(match => match[1]);
  const referenced = new Set(mainPages.flatMap(page => links(page.markdown)));
  expect(pages.flatMap(page => links(page.markdown)).filter(id => !pageIds.has(id))).toEqual([]);
  expect(pages.map(page => page.id).filter(id => id.startsWith('components/') && !mainIds.has(id) && !referenced.has(id))).toEqual([]);
});

test('Countdown 可通过组件导航及组件名搜索发现', () => {
  const results = navigationGroups.flatMap(group => group.pages)
    .filter(page => page.title.toLowerCase().includes('countdown'));
  expect(results.map(page => page.id)).toEqual(['components/countdown']);
});
