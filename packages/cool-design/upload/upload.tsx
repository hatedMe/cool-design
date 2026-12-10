import { useLocale } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import { createBEM } from '../../../src/utils/create';
import { computed, defineComponent, getCurrentInstance, inject, onBeforeUnmount, ref, watch, type PropType } from 'vue';
import { formKey } from '../form/context';

export type UploadStatus = 'ready' | 'uploading' | 'success' | 'fail';

export type UploadRawFile = Omit<File, 'webkitRelativePath'> & {
  uid: number;
  isDirectory?: boolean;
  readonly webkitRelativePath?: string;
};

export type UploadDataValue = string | number | boolean | Blob | string[] | [string | Blob, string];
export type UploadDataRecord = Record<string, UploadDataValue>;
export type UploadData = UploadDataRecord | Promise<UploadDataRecord> | ((rawFile: UploadRawFile) => UploadDataRecord | Promise<UploadDataRecord>);
export type UploadBeforeResult = void | null | boolean | File | Blob | Promise<void | null | boolean | File | Blob>;
export interface UploadProgressEvent extends ProgressEvent {
  percent: number;
}

export interface UploadFile {
  name: string;
  uid: number;
  status: UploadStatus;
  percentage?: number;
  size?: number;
  response?: unknown;
  url?: string;
  raw?: UploadRawFile;
}

export type UploadUserFile = Omit<UploadFile, 'uid' | 'status'> & Partial<Pick<UploadFile, 'uid' | 'status'>>;
export type UploadFiles = UploadFile[];
export interface UploadRequestOptions {
  action: string;
  method: string;
  headers?: Record<string, string | number | null | undefined> | Headers;
  data: UploadDataRecord;
  filename: string;
  file: UploadRawFile;
  withCredentials: boolean;
  onProgress: (event: UploadProgressEvent) => void;
  onSuccess: (response: unknown) => void;
  onError: (error: Error) => void;
}
export interface UploadRequestHandle { abort?: () => void; cancel?: () => void; promise?: Promise<unknown>; }
export type UploadRequestResult = void | Promise<unknown> | UploadRequestHandle;
export type UploadRequest = (options: UploadRequestOptions) => UploadRequestResult;

type UploadList = UploadUserFile[] | UploadFiles;
type UploadHandler = (...args: unknown[]) => void | Promise<boolean | void>;
type UploadPreviewHandler = (file: UploadFile) => void | Promise<boolean | void>;
type UploadRemoveHandler = (file: UploadFile, files: UploadFiles) => void | Promise<boolean | void>;
type UploadSuccessHandler = (response: unknown, file: UploadFile, files: UploadFiles) => void | Promise<boolean | void>;
type UploadErrorHandler = (error: Error, file: UploadFile, files: UploadFiles) => void | Promise<boolean | void>;
type UploadProgressHandler = (event: UploadProgressEvent, file: UploadFile, files: UploadFiles) => void | Promise<boolean | void>;
type UploadChangeHandler = (file: UploadFile, files: UploadFiles) => void | Promise<boolean | void>;
type UploadExceedHandler = (files: UploadRawFile[], fileList: UploadUserFile[]) => void | Promise<boolean | void>;
let uid = 0;

const nextUploadUid = (occupied: ReadonlySet<number>): number => {
  do { uid++; } while (occupied.has(uid));
  return uid;
};

const createUploadFile = (raw: File | UploadRawFile, occupied: ReadonlySet<number>): UploadFile => {
  const file = raw as UploadRawFile;
  file.uid = nextUploadUid(occupied);
  return { name: raw.name, uid: file.uid, status: 'ready', size: raw.size, raw: file };
};

export default defineComponent({
  name: 'i-upload',
  props: {
    modelValue: { type: Array as PropType<UploadList>, default: () => [] },
    fileList: { type: Array as PropType<UploadList>, default: undefined },
    action: { type: String, default: '#' },
    headers: Object as PropType<Record<string, string | number | null | undefined> | Headers>,
    method: { type: String, default: 'POST' },
    data: [Object, Function] as PropType<UploadData>,
    name: { type: String, default: 'file' },
    crossorigin: { type: String as PropType<'anonymous' | 'use-credentials' | ''>, default: '' },
    withCredentials: Boolean,
    httpRequest: Function as PropType<UploadRequest>,
    beforeUpload: Function as PropType<(file: UploadRawFile) => UploadBeforeResult>,
    beforeRemove: Function as PropType<(file: UploadFile, files: UploadFiles) => boolean | Promise<boolean>>,
    onPreview: Function as PropType<UploadPreviewHandler>,
    onRemove: Function as PropType<UploadRemoveHandler>,
    onSuccess: Function as PropType<UploadSuccessHandler>,
    onError: Function as PropType<UploadErrorHandler>,
    onProgress: Function as PropType<UploadProgressHandler>,
    onChange: Function as PropType<UploadChangeHandler>,
    onExceed: Function as PropType<UploadExceedHandler>,
    limit: Number,
    accept: { type: String, default: '' },
    multiple: Boolean,
    disabled: Boolean,
    autoUpload: { type: Boolean, default: true },
    drag: Boolean,
    directory: Boolean,
    showFileList: { type: Boolean, default: true },
    listType: { type: String as PropType<'text' | 'picture' | 'picture-card'>, default: 'text' }
  },
  emits: ['update:modelValue', 'update:file-list', 'change', 'success', 'error', 'remove', 'exceed', 'progress'],
  setup(props, { emit, slots, expose }) {
    const { t } = useLocale();
    const ns = useNamespace('upload');
    const bem = createBEM(ns.b);
    const form = inject(formKey, undefined);
    const disabled = computed(() => props.disabled || !!form?.disabled?.());
    const input = ref<HTMLInputElement>();
    const files = ref<UploadFiles>([]);
    const originalFiles = new Map<number, { original: UploadRawFile; payload: UploadRawFile }>();
    const generatedUids = new WeakMap<object, number>();
    const generatedKeys = new Map<string, number>();
    const requests = new Map<number, { abort?: () => void }>();
    const objectUrls = new Map<number, { raw: UploadRawFile; url: string }>();
    const revokeObjectUrl = (file: UploadFile) => {
      const entry = objectUrls.get(file.uid);
      if (entry) URL.revokeObjectURL(entry.url);
      objectUrls.delete(file.uid);
    };
    onBeforeUnmount(() => {
      originalFiles.clear();
      requests.forEach((request) => request.abort?.());
      objectUrls.forEach((entry) => URL.revokeObjectURL(entry.url));
    });
    const isControlled = () => props.fileList !== undefined;
    const currentList = () => (isControlled() ? props.fileList : props.modelValue) || [];
    const syncFiles = () => {
      const nextList = currentList();
      const occurrences = new Map<string, number>();
      const usedUids = new Set<number>();
      const explicitUids = new Set(nextList.flatMap(file => file.uid === undefined ? [] : [file.uid]));
      const reservedUids = new Set(nextList.map(file => file.uid ?? generatedUids.get(file)).filter((value): value is number => value !== undefined));
      const normalized = nextList.map((file) => {
        const source = file as object;
        const key = `${file.name}:${file.size ?? ''}:${file.url ?? ''}:${file.raw?.lastModified ?? ''}`;
        const occurrence = occurrences.get(key) ?? 0;
        occurrences.set(key, occurrence + 1);
        const stableKey = `${key}:${occurrence}`;
        const active = files.value.length === 1 && nextList.length === 1 && files.value[0].size === file.size ? files.value[0] : files.value.find((item) => !usedUids.has(item.uid) && !reservedUids.has(item.uid) && item.name === file.name && item.raw === file.raw);
        const cachedUid = generatedKeys.get(stableKey);
        const objectUid = generatedUids.get(source);
        const stableUid = file.uid ?? (objectUid !== undefined && !usedUids.has(objectUid) && !explicitUids.has(objectUid) ? objectUid : undefined) ?? active?.uid ??
          (cachedUid !== undefined && !usedUids.has(cachedUid) && !reservedUids.has(cachedUid) ? cachedUid : nextUploadUid(new Set([...reservedUids, ...usedUids, ...files.value.map(item => item.uid)])));
        usedUids.add(stableUid);
        generatedUids.set(source, stableUid);
        generatedKeys.set(stableKey, stableUid);
        return { ...file, uid: stableUid, status: file.status ?? 'success' } as UploadFile;
      });
      files.value.forEach((file) => {
        const nextFile = normalized.find((item) => item.uid === file.uid);
        const prepared = originalFiles.get(file.uid);
        if (prepared && prepared.payload !== nextFile?.raw) originalFiles.delete(file.uid);
        if (!nextFile || nextFile.raw !== file.raw) {
          requests.get(file.uid)?.abort?.();
          revokeObjectUrl(file);
        } else if (nextFile.url !== file.url) revokeObjectUrl(file);
      });
      files.value = normalized.map((file) => {
        const active = files.value.find((item) => item.uid === file.uid);
        if (active && active.raw === file.raw) {
          if (requests.has(file.uid)) {
            if (!('url' in file)) delete active.url;
            return Object.assign(active, { ...file, status: active.status, percentage: active.percentage, response: active.response });
          }
        }
        return file;
      });
    };
    syncFiles();
    watch(() => [props.fileList, props.modelValue], syncFiles, { deep: true });

    const updateList = () => {
      const list = files.value.slice();
      if (isControlled()) emit('update:file-list', list);
      else emit('update:modelValue', list);
    };
    const instance = getCurrentInstance();
    const notify = (name: 'change' | 'progress' | 'success' | 'error' | 'remove' | 'exceed', ...args: unknown[]) => {
      // Vue 的 emit 读取 onChange 等监听键，单独派发模板保留的 on-change 属性。
      const hook = instance?.vnode.props?.[`on-${name}`] as UploadHandler | undefined;
      void Promise.resolve(hook?.(...args)).catch(() => undefined);
      emit(name, ...args);
    };
    const change = (file: UploadFile) => {
      updateList();
      notify('change', file, files.value);
    };
    const upload = async (file: UploadFile) => {
      if (props.disabled || !file.raw || file.status === 'success' || requests.has(file.uid) || !files.value.includes(file)) return;
      const progress = (event: ProgressEvent | { percent: number }) => {
        if (settled || cancelled) return;
        const percent = 'percent' in event ? event.percent : event.lengthComputable && event.total > 0 ? event.loaded / event.total * 100 : 0;
        file.percentage = percent;
        const progressEvent = Object.assign(event, { percent }) as UploadProgressEvent;
        notify('progress', progressEvent, file, files.value);
      };
      let settled = false;
      let cancelled = false;
      let releasePending: (() => void) | undefined;
      const pending = new Promise<void>((resolve) => {
        releasePending = resolve;
      });
      const cancelledToken = Symbol('cancelled');
      let abortUnderlying: (() => void) | undefined;
      const finishCancelled = () => {
        if (settled) return;
        cancelled = true;
        settled = true;
        releasePending?.();
        file.status = 'ready';
        requests.delete(file.uid);
        change(file);
        abortUnderlying?.();
      };
      const success = (response: unknown) => {
        if (settled) return;
        settled = true;
        releasePending?.();
        file.status = 'success';
        file.response = response;
        notify('success', response, file, files.value);
      };
      const error = (reason: unknown) => {
        const normalizedReason = reason instanceof Error ? reason : new Error(String(reason));
        if (settled) return;
        settled = true;
        releasePending?.();
        file.status = 'fail';
        files.value = files.value.filter((entry) => entry.uid !== file.uid);
        originalFiles.delete(file.uid);
        revokeObjectUrl(file);
        notify('error', normalizedReason, file, files.value);
      };
      const request = { abort: finishCancelled };
      requests.set(file.uid, request);
      try {
        const prepared = originalFiles.get(file.uid);
        const original = prepared?.payload === file.raw ? prepared.original : file.raw;
        let payload = original;
        if (props.beforeUpload) {
          let result: Awaited<UploadBeforeResult> | symbol;
          try {
            result = await Promise.race([props.beforeUpload(original), pending.then(() => cancelledToken)]);
          } catch {
            result = false;
          }
          if (cancelled) return;
          if (result === false) {
            requests.delete(file.uid);
            await remove(file, false);
            return;
          }
          if (result instanceof File || result instanceof Blob) {
            const converted = result instanceof File ? result as UploadRawFile : new File([result], original.name, { type: result.type, lastModified: original.lastModified }) as UploadRawFile;
            Object.defineProperty(converted, 'uid', { value: file.uid, writable: true, configurable: true });
            if (original.webkitRelativePath) Object.defineProperty(converted, 'webkitRelativePath', { value: original.webkitRelativePath, configurable: true });
            if (original.isDirectory) converted.isDirectory = true;
            originalFiles.set(file.uid, { original, payload: converted });
            payload = converted;
          }
        }
        if (file.raw !== payload) {
          file.raw = payload;
          file.size = payload.size;
          updateList();
        }
        file.status = 'uploading';
        if (props.httpRequest) {
          const dataResult = typeof props.data === 'function' ? props.data(file.raw) : props.data;
          const data = await Promise.race([Promise.resolve(dataResult), pending.then(() => cancelledToken)]);
          if (data === cancelledToken || cancelled || settled) return;
          const resolvedData = data as UploadDataRecord | undefined;
          const result = props.httpRequest({
            file: file.raw,
            action: props.action || '',
            method: props.method,
            headers: props.headers,
            data: resolvedData || {},
            filename: props.name,
            withCredentials: props.withCredentials,
            onProgress: progress,
            onSuccess: success,
            onError: error
          });
          if (result && typeof (result as Promise<unknown>).then === 'function') {
            const response = await Promise.race([Promise.resolve(result), pending.then(() => undefined)]);
            if (!settled && !cancelled) success(response);
          } else if (result && typeof result === 'object') {
            const handle = result as UploadRequestHandle;
            abortUnderlying = handle.abort || handle.cancel;
            if (cancelled) abortUnderlying?.();
            if (handle.promise) {
              const response = await Promise.race([handle.promise, pending.then(() => undefined)]);
              if (!settled && !cancelled) success(response);
            } else if (!settled) await pending;
          }
          if (!settled && !cancelled && result === undefined) await pending;
        } else {
          const body = new FormData();
          const dataResult = typeof props.data === 'function' ? props.data(file.raw) : props.data;
          const data = await Promise.race([Promise.resolve(dataResult), pending.then(() => cancelledToken)]);
          if (data === cancelledToken || cancelled || settled) return;
          Object.entries(data || {}).forEach(([key, value]) => {
            if (Array.isArray(value) && value.length === 2 && typeof value[1] === 'string' && (typeof value[0] === 'string' || value[0] instanceof Blob)) {
              const content = value[0] instanceof Blob ? value[0] : new Blob([value[0]]);
              body.append(key, content, value[1]);
            } else if (Array.isArray(value)) {
              value.forEach((item) => {
                body.append(key, item instanceof Blob ? item : String(item));
              });
            } else if (value instanceof Blob) body.append(key, value);
            else if (value != null) body.append(key, String(value));
          });
          body.append(props.name, file.raw);
          const xhr = new XMLHttpRequest();
          const controller = new AbortController();
          const finish = (handler: () => void) => {
            xhr.onload = handler;
            xhr.onerror = () => error(new Error('Upload request failed'));
            xhr.onabort = () => { cancelled = true; finishCancelled(); };
          };
          request.abort = () => {
            cancelled = true;
            controller.abort();
            xhr.abort();
            if (!settled) finishCancelled();
          };
          xhr.upload.onprogress = progress;
          xhr.open(props.method, props.action, true);
          if (props.headers instanceof Headers) {
            props.headers.forEach((value, key) => {
              xhr.setRequestHeader(key, value);
            });
          } else {
            Object.entries(props.headers || {}).forEach(([key, value]) => {
              if (value != null) xhr.setRequestHeader(key, String(value));
            });
          }
          finish(() => {
            if (xhr.status < 200 || xhr.status >= 300) {
              error(new Error(`Upload failed with status ${xhr.status}`));
              return;
            }
            let result: unknown = xhr.responseText || xhr.response;
            try { result = xhr.responseText ? JSON.parse(xhr.responseText) : xhr.response; } catch { /* keep raw response */ }
            success(result);
          });
          xhr.withCredentials = props.withCredentials;
          xhr.send(body);
          await pending;
        }
      } catch (reason) {
        if (!cancelled && (reason as { name?: string })?.name !== 'AbortError') error(reason);
      } finally {
        if (requests.get(file.uid) === request) requests.delete(file.uid);
        if (settled && !cancelled) change(file);
      }
    };
    const add = async (list: FileList | File[] | null, autoUpload = props.autoUpload) => {
      if (!list || props.disabled) return;
      let incoming = [...list] as Array<File | UploadRawFile>;
      if (props.directory) incoming = incoming.map((raw) => {
        const directoryFile = raw as UploadRawFile;
        if (directoryFile.webkitRelativePath) directoryFile.isDirectory = true;
        return directoryFile;
      });
      if (props.limit && files.value.length + incoming.length > props.limit) {
        notify('exceed', incoming, files.value);
        return;
      }
      if (!props.multiple && incoming.length > 1) incoming = incoming.slice(0, 1);
      await Promise.all(incoming.map((raw) => {
        files.value.push(createUploadFile(raw, new Set(files.value.map(file => file.uid))));
        const file = files.value[files.value.length - 1];
        change(file);
        if (autoUpload) return upload(file);
      }));
    };
    const remove = async (file: UploadFile, checkBeforeRemove = true) => {
      if (props.disabled && checkBeforeRemove) return;
      const target = files.value.find((item) => item.uid === file.uid) || files.value.find((item) => item === file);
      if (!target) return;
      if (checkBeforeRemove && props.beforeRemove) {
        try {
          if ((await props.beforeRemove(target, files.value)) === false) return;
        } catch {
          return;
        }
      }
      requests.get(target.uid)?.abort?.();
      originalFiles.delete(target.uid);
      revokeObjectUrl(target);
      files.value = files.value.filter((item) => item !== target && item.uid !== target.uid);
      updateList();
      notify('remove', target, files.value);
    };
    const handleStart = (file: File) => add([file], false);
    const clearFiles = (statuses: UploadStatus[] = ['ready', 'uploading', 'success', 'fail']) => {
      const removed = files.value.filter((file) => statuses.includes(file.status));
      files.value = files.value.filter((file) => !statuses.includes(file.status));
      removed.forEach((file) => {
        requests.get(file.uid)?.abort?.();
        originalFiles.delete(file.uid);
        revokeObjectUrl(file);
      });
      updateList();
    };
    expose({
      submit: () => Promise.all(files.value.filter((file) => file.status === 'ready').map(upload)),
      abort: (file?: UploadFile) => {
        if (file) {
          requests.get(file.uid)?.abort?.();
          return;
        }
        requests.forEach((request) => {
          request.abort?.();
        });
      },
      clearFiles,
      handleStart,
      handleRemove: remove
    });
    const choose = () => {
      if (disabled.value) return;
      if (input.value) input.value.value = '';
      input.value?.click();
    };
    const getFileUrl = (file: UploadFile) => {
      if (file.url) {
        revokeObjectUrl(file);
        return file.url;
      }
      if (!file.raw || typeof URL.createObjectURL !== 'function') return '';
      const existing = objectUrls.get(file.uid);
      if (existing?.raw === file.raw) return existing.url;
      if (existing) URL.revokeObjectURL(existing.url);
      const url = URL.createObjectURL(file.raw);
      objectUrls.set(file.uid, { raw: file.raw, url });
      return url;
    };
    const renderTrigger = () => slots.trigger?.({ choose }) ?? <button type='button' disabled={disabled.value} onClick={choose}>{slots.default?.() ?? t('el.common.selectFile')}</button>;
    const renderFile = (file: UploadFile, index: number) => slots.file?.({ file, index }) ?? <>{props.listType !== 'text' && <img src={getFileUrl(file)} alt={file.name} crossorigin={props.crossorigin || undefined} />}{props.listType === 'text' && <span>{file.name}</span>}<em class={{ [ns.e('status')]: true, 'is-success': file.status === 'success', 'is-fail': file.status === 'fail' }}>{file.status}</em>{file.status === 'uploading' && <progress max='100' value={file.percentage ?? 0} />}{file.status === 'fail' && <button type='button' disabled={disabled.value} onClick={() => { if (!disabled.value) void upload(file); }}>{t('el.common.retry')}</button>}{props.onPreview && <button type='button' onClick={() => void Promise.resolve(props.onPreview?.(file)).catch(() => undefined)}>{t('el.common.preview')}</button>}{!disabled.value && <button type='button' class={ns.e('remove')} onClick={() => { if (!disabled.value) void remove(file); }}>{t('el.common.delete')}</button>}</>;
    // 拖拽悬停高亮：dragenter/dragleave 计数处理子元素穿行，drop 后复位。
    const dragover = ref(false);
    let dragDepth = 0;
    const handleDragEnter = (event: DragEvent) => {
      if (!props.drag) return;
      event.preventDefault();
      if (disabled.value) return;
      dragDepth++;
      dragover.value = true;
    };
    const handleDragLeave = () => {
      if (!props.drag) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) dragover.value = false;
    };
    const handleDrop = (event: DragEvent) => {
      dragDepth = 0;
      dragover.value = false;
      if (!props.drag) return;
      event.preventDefault();
      if (disabled.value) return;
      void add(event.dataTransfer?.files ? [...event.dataTransfer.files] : null);
    };
    return () => (
      <div class={{ [ns.b()]: true, 'is-drag': props.drag, 'is-dragover': props.drag && !disabled.value && dragover.value }} role={props.drag ? 'button' : undefined} tabindex={props.drag && !disabled.value ? 0 : undefined} aria-disabled={disabled.value || undefined} onKeydown={(event: KeyboardEvent) => { if (props.drag && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choose(); } }} onDragenter={handleDragEnter} onDragover={(event: DragEvent) => { if (props.drag) event.preventDefault(); }} onDragleave={handleDragLeave} onDrop={handleDrop}>
        <input ref={input} type='file' name={props.name} accept={props.accept} multiple={props.multiple} disabled={disabled.value} {...(props.directory ? { webkitdirectory: '' } : {})} hidden onChange={(e: Event) => { if (!disabled.value) void add((e.target as HTMLInputElement).files); }} />
        {props.showFileList && <ul class={bem('list', { [props.listType]: true })}>{files.value.map((file, index) => <li key={file.uid} data-uid={file.uid} class={{ [ns.e('item')]: true, 'is-picture': props.listType !== 'text' }}>{renderFile(file, index)}</li>)}{props.listType === 'picture-card' && <li class={ns.e('trigger')}>{renderTrigger()}</li>}</ul>}
        {(!props.showFileList || props.listType !== 'picture-card') && renderTrigger()}
        {props.drag && <p>{t('el.common.dropFile')}</p>}
        {slots.tip?.()}
      </div>
    );
  }
});
