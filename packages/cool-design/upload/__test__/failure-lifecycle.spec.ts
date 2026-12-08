import { flushPromises, mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import Upload, { type UploadInstance, type UploadFile, type UploadRawFile, type UploadRequestOptions } from '..';

test('失败后同 UID 新请求不受旧回调影响，预览各释放一次', async () => {
  const create = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const revoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
  const revokeUrl = vi.fn();
  const callbacks: UploadRequestOptions[] = [];
  const files = ref<UploadFile[]>([]);
  const uploadRef = ref<UploadInstance>();
  const raw = (name: string): UploadRawFile => Object.assign(new File(['image'], name), { uid: 9201 });
  const first = raw('first.png');
  const second = raw('second.png');
  const wrapper = mount(defineComponent({
    setup: () => () => h(Upload, {
      ref: uploadRef,
      fileList: files.value,
      listType: 'picture',
      'onUpdate:file-list': (next: UploadFile[]) => { files.value = next; },
      httpRequest: options => { callbacks.push(options); }
    })
  }));
  try {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true, value: (file: File) => `blob:${file.name}`
    });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeUrl });
    files.value = [{ uid: first.uid, name: first.name, raw: first, status: 'ready' }];
    await flushPromises();
    const component = wrapper.getComponent(Upload);
    const upload = uploadRef.value!;
    const requestA = upload.submit();
    await flushPromises();
    expect(callbacks).toHaveLength(1);
    callbacks[0].onError(new Error('first failure'));
    await requestA;
    await flushPromises();
    expect(files.value).toEqual([]);
    expect(component.findAll('li')).toHaveLength(0);
    expect(revokeUrl.mock.calls).toEqual([['blob:first.png']]);
    expect(component.emitted('error')).toHaveLength(1);

    files.value = [{ uid: second.uid, name: second.name, raw: second, status: 'ready' }];
    await flushPromises();
    const requestB = upload.submit();
    await flushPromises();
    expect(callbacks).toHaveLength(2);
    expect(component.get('img').attributes('src')).toBe('blob:second.png');
    expect(component.get('li').text()).toContain('uploading');
    expect(files.value.map(file => [file.name, file.status, file.percentage, file.response]))
      .toEqual([['second.png', 'ready', undefined, undefined]]);
    expect(component.get('progress').element.value).toBe(0);
    const updates = component.emitted('update:file-list')?.length ?? 0;
    const changes = component.emitted('change')?.length;
    callbacks[0].onProgress(Object.assign(new ProgressEvent('progress'), { percent: 99 }));
    callbacks[0].onSuccess('stale');
    callbacks[0].onError(new Error('stale'));
    await flushPromises();
    expect(files.value.map(file => [file.name, file.status, file.percentage, file.response]))
      .toEqual([['second.png', 'ready', undefined, undefined]]);
    expect(component.get('li').text()).toContain('uploading');
    expect(component.get('img').attributes('src')).toBe('blob:second.png');
    expect(component.get('progress').element.value).toBe(0);
    expect(component.emitted('update:file-list')?.length ?? 0).toBe(updates);
    expect(component.emitted('progress')).toBeUndefined();
    expect(component.emitted('success')).toBeUndefined();
    expect(component.emitted('error')).toHaveLength(1);
    expect(component.emitted('change')).toHaveLength(changes!);
    expect(revokeUrl.mock.calls).toEqual([['blob:first.png']]);

    callbacks[1].onSuccess('current');
    await requestB;
    await flushPromises();
    expect(files.value.map(file => [file.name, file.status, file.response]))
      .toEqual([['second.png', 'success', 'current']]);
    expect(component.get('li').text()).toContain('success');
    expect(component.emitted('success')).toHaveLength(1);
    upload.clearFiles(['success']);
    await flushPromises();
    expect(files.value).toEqual([]);
    expect(component.findAll('li')).toHaveLength(0);
    expect(revokeUrl.mock.calls).toEqual([['blob:first.png'], ['blob:second.png']]);
  } finally {
    try {
      wrapper.unmount();
    } finally {
      if (create) Object.defineProperty(URL, 'createObjectURL', create);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revoke) Object.defineProperty(URL, 'revokeObjectURL', revoke);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  }
  expect(revokeUrl.mock.calls).toEqual([['blob:first.png'], ['blob:second.png']]);
});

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
