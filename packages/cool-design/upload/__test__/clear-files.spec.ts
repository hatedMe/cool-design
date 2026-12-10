import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Upload, { type UploadInstance, type UploadFile, type UploadRawFile, type UploadRequestOptions } from '..';

test('只清 ready 不取消保留的上传请求，保留项仍能成功', async () => {
  const callbacks: UploadRequestOptions[] = [];
  const abort = vi.fn();
  const wrapper = mount(Upload, {
    props: { httpRequest: options => { callbacks.push(options); return { abort }; } }
  });
  try {
    const input = wrapper.get('input');
    Object.defineProperty(input.element, 'files', { value: [new File(['a'], 'active.txt')], configurable: true });
    await input.trigger('change');
    await flushPromises();
    const upload = wrapper.vm as unknown as UploadInstance;
    await upload.handleStart(Object.assign(new File(['r'], 'ready.txt'), { uid: 9001 }));
    await flushPromises();
    expect(wrapper.findAll('li').map(row => row.text())).toEqual([
      expect.stringContaining('active.txt'), expect.stringContaining('ready.txt')
    ]);

    upload.clearFiles(['ready']);
    await flushPromises();
    expect(abort).not.toHaveBeenCalled();
    expect(wrapper.findAll('li')).toHaveLength(1);
    expect(wrapper.get('li').text()).toContain('active.txt');
    expect(wrapper.get('li').text()).toContain('uploading');

    expect(callbacks).toHaveLength(1);
    callbacks[0].onSuccess('saved');
    await flushPromises();
    expect(wrapper.get('li').text()).toContain('success');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBeDefined();
    const files = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as UploadFile[];
    expect(files.map(file => [file.name, file.status, file.response])).toEqual([['active.txt', 'success', 'saved']]);
    expect(wrapper.emitted('success')).toEqual([['saved', files[0], files]]);
    expect(abort).not.toHaveBeenCalled();
  } finally {
    wrapper.unmount();
  }
});

test.each(['success', 'error'] as const)('只清 uploading 仅释放目标预览，首个迟到 %s 不恢复列表', async (lateResult) => {
  const create = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const revoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
  const revokeUrl = vi.fn();
  let wrapper: VueWrapper | undefined;
  try {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true, value: (raw: File) => `blob:${raw.name}`
    });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeUrl });
    const callbacks: UploadRequestOptions[] = [];
    const abort = vi.fn();
    const active: UploadRawFile = Object.assign(new File(['a'], 'active.png'), { uid: 9101 });
    const ready: UploadRawFile = Object.assign(new File(['r'], 'ready.png'), { uid: 9102 });
    wrapper = mount(Upload, {
      props: {
        listType: 'picture',
        fileList: [
          { uid: active.uid, name: active.name, raw: active, status: 'ready' },
          { uid: ready.uid, name: ready.name, raw: ready, status: 'success' }
        ],
        httpRequest: options => { callbacks.push(options); return { abort }; }
      }
    });
    const upload = wrapper.vm as unknown as UploadInstance;
    const pending = upload.submit();
    await flushPromises();
    // 保留项在请求启动后回到 ready，避免 submit 同时启动它。
    await wrapper.setProps({ fileList: [
      { uid: active.uid, name: active.name, raw: active, status: 'uploading' },
      { uid: ready.uid, name: ready.name, raw: ready, status: 'ready' }
    ] });
    expect(wrapper.findAll('img').map(image => image.attributes('src'))).toEqual(['blob:active.png', 'blob:ready.png']);
    expect(callbacks).toHaveLength(1);
    upload.clearFiles(['uploading']);
    expect(abort).toHaveBeenCalledTimes(1);
    await pending;
    await flushPromises();
    expect(revokeUrl.mock.calls).toEqual([['blob:active.png']]);
    expect(wrapper.findAll('li')).toHaveLength(1);
    expect(wrapper.get('img').attributes('alt')).toBe('ready.png');
    expect(wrapper.get('img').attributes('src')).toBe('blob:ready.png');

    if (lateResult === 'success') callbacks[0].onSuccess('late');
    else callbacks[0].onError(new Error('late'));
    await flushPromises();
    expect(wrapper.emitted('success')).toBeUndefined();
    expect(wrapper.emitted('error')).toBeUndefined();
    expect(wrapper.emitted('update:file-list')?.at(-1)?.[0]).toBeDefined();
    expect((wrapper.emitted('update:file-list')?.at(-1)?.[0] as UploadFile[])
      .map(file => [file.name, file.status])).toEqual([['ready.png', 'ready']]);
    expect(wrapper.findAll('li')).toHaveLength(1);
    expect(revokeUrl.mock.calls).toEqual([['blob:active.png']]);
  } finally {
    try {
      wrapper?.unmount();
    } finally {
      if (create) Object.defineProperty(URL, 'createObjectURL', create);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revoke) Object.defineProperty(URL, 'revokeObjectURL', revoke);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  }
  expect(revokeUrl.mock.calls).toEqual([['blob:active.png'], ['blob:ready.png']]);
});

test('clearFiles 按状态清理并保留成功项，空状态不清理', () => {
  const files: UploadFile[] = [
    { uid: 1, name: 'ready', status: 'ready' },
    { uid: 2, name: 'uploading', status: 'uploading' },
    { uid: 3, name: 'success', status: 'success' },
    { uid: 4, name: 'fail', status: 'fail' }
  ];
  const wrapper = mount(Upload, { props: { fileList: files } });
  try {
    const upload = wrapper.vm as unknown as UploadInstance;
    upload.clearFiles([]);
    expect(wrapper.emitted('update:file-list')?.at(-1)).toEqual([files]);
    upload.clearFiles(['ready', 'fail']);
    expect(wrapper.emitted('update:file-list')?.at(-1)).toEqual([[files[1], files[2]]]);
    upload.clearFiles();
    expect(wrapper.emitted('update:file-list')?.at(-1)).toEqual([[]]);
  } finally {
    wrapper.unmount();
  }
});
