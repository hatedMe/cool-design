import { flushPromises, mount } from '@vue/test-utils';
import { expect, test, vi } from 'vitest';
import Upload, { type UploadInstance, type UploadFile } from '..';

test('默认 autoUpload 下 handleStart 仅入队，submit 才执行上传', async () => {
  const httpRequest = vi.fn().mockResolvedValue('ok');
  const wrapper = mount(Upload, { props: { httpRequest } });
  try {
    const raw = new File(['a'], 'a.txt');
    await (wrapper.vm as unknown as UploadInstance).handleStart(raw);
    await flushPromises();
    expect(httpRequest).not.toHaveBeenCalled();
    const files = wrapper.emitted('update:modelValue')?.at(-1)?.[0] as UploadFile[];
    expect(files).toHaveLength(1);
    expect(files[0].status).toBe('ready');
    expect(files[0].raw).toBe(raw);
    await (wrapper.vm as unknown as UploadInstance).submit();
    await flushPromises();
    expect(httpRequest).toHaveBeenCalledTimes(1);
    expect((wrapper.emitted('update:modelValue')?.at(-1)?.[0] as UploadFile[])[0].status).toBe('success');
  } finally {
    wrapper.unmount();
  }
});
