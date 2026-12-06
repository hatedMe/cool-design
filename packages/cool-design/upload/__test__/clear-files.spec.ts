import { mount } from '@vue/test-utils';
import { expect, test } from 'vitest';
import Upload, { type UploadInstance, type UploadFile } from '..';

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
