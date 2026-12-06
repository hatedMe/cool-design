import { flushPromises, mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Upload, { type UploadInstance, type UploadFile, type UploadRequestOptions } from '..';

test('失败项先移除再通知 error 和 change，成功项保留并允许 limit 重选', async () => {
  const callbacks: UploadRequestOptions[] = [];
  const events: Array<{ event: string; status: string; names: string[] }> = [];
  const record = (event: string, file: UploadFile, files: UploadFile[]) =>
    events.push({ event, status: file.status, names: files.map(entry => entry.name) });
  const wrapper = mount(Upload, {
    props: {
      limit: 2,
      fileList: [{ uid: 100, name: 'saved.txt', status: 'success' }],
      httpRequest: options => { callbacks.push(options); },
      onError: (_error, file, files) => record('error', file, files),
      onChange: (file, files) => record('change', file, files)
    }
  });
  try {
    const select = async (name: string) => {
      const input = wrapper.get('input');
      Object.defineProperty(input.element, 'files', { value: [new File(['x'], name)], configurable: true });
      await input.trigger('change');
      await flushPromises();
    };
    await select('failed.txt');
    events.length = 0;
    callbacks[0].onError(new Error('network'));
    await flushPromises();
    expect(events).toEqual([
      { event: 'error', status: 'fail', names: ['saved.txt'] },
      { event: 'change', status: 'fail', names: ['saved.txt'] }
    ]);
    expect((wrapper.emitted('update:file-list')?.at(-1)?.[0] as UploadFile[]).map(file => file.name)).toEqual(['saved.txt']);
    await select('retry.txt');
    expect(callbacks).toHaveLength(2);
    callbacks[1].onSuccess('ok');
    await flushPromises();
    expect((wrapper.emitted('update:file-list')?.at(-1)?.[0] as UploadFile[]).map(file => [file.name, file.status])).toEqual([
      ['saved.txt', 'success'], ['retry.txt', 'success']
    ]);
  } finally {
    (wrapper.vm as unknown as UploadInstance).abort();
    wrapper.unmount();
  }
});
