import { createVNode, isVNode, render, type AppContext, type VNode } from 'vue';
import { renderService } from '../../../src/utils/service-render';
import { positionServices } from '../../../src/utils/service-position';
import { defaultConfig, getAppConfig } from '../config-provider/context';
import MessageComponent, { type MessageIcon, type MessageType } from './message';

export type MessagePlacement = 'top' | 'top-left' | 'top-right' | 'bottom' | 'bottom-left' | 'bottom-right';

export type MessageContent = string | VNode | (() => VNode);
export type MessageInput = MessageContent | MessageOptions;

export interface MessageOptions {
  message: MessageContent;
  type?: MessageType;
  duration?: number;
  showClose?: boolean;
  offset?: number;
  zIndex?: number;
  placement?: MessagePlacement;
  appendTo?: string | HTMLElement;
  dangerouslyUseHTMLString?: boolean;
  center?: boolean;
  plain?: boolean;
  customClass?: string;
  icon?: MessageIcon;
  closeIcon?: MessageIcon;
  grouping?: boolean;
  onClose?: () => void;
}

export interface MessageHandle {
  close(): void;
}

type MessageFn = {
  (options: MessageInput, appContext?: AppContext | null): MessageHandle;
  success(options: MessageInput, appContext?: AppContext | null): MessageHandle;
  warning(options: MessageInput, appContext?: AppContext | null): MessageHandle;
  info(options: MessageInput, appContext?: AppContext | null): MessageHandle;
  error(options: MessageInput, appContext?: AppContext | null): MessageHandle;
  primary(options: MessageInput, appContext?: AppContext | null): MessageHandle;
  closeAll(type?: MessageType): void;
  _context?: AppContext | null;
};

const closers = new Set<{
  close: () => void;
  type: MessageType;
  context: AppContext | null;
  placement: MessagePlacement;
  container: HTMLElement;
  offset: number;
}>();
const grouped = new Map<AppContext | null, Map<string, { handle: MessageHandle; bump: (type: MessageType) => void }>>();

function normalize(input: MessageInput, type?: MessageType): MessageOptions {
  const base = typeof input === 'string' || typeof input === 'function' || isVNode(input) ? { message: input } : input;
  return type ? { ...base, type } : { ...base };
}

function messageFn(input: MessageInput, context: AppContext | null, type?: MessageType): MessageHandle {
  if (typeof document === 'undefined') return { close: () => {} };
  const config = getAppConfig(context) ?? defaultConfig;
  const defaults = config.message;
  const options = normalize(input, type);
  const opts = {
    ...options,
    placement: options.placement ?? defaults?.placement,
    offset: options.offset ?? defaults?.offset,
    duration: options.duration ?? defaults?.duration,
    grouping: options.grouping ?? defaults?.grouping,
    showClose: options.showClose ?? defaults?.showClose,
    plain: options.plain ?? defaults?.plain
  };
  const placement = opts.placement ?? 'top';
  const offset = opts.offset ?? 20;
  // VNode 消息不参与合并：徽标计数依赖稳定的文本标识。
  const groupKey =
    opts.grouping && typeof opts.message === 'string' ? `${placement}|${opts.message}` : undefined;
  const groups = grouped.get(context) ?? new Map();
  if (groupKey) {
    const existing = groups.get(groupKey);
    if (existing) {
      existing.bump(opts.type ?? 'info');
      return existing.handle;
    }
  }
  if (defaults?.max !== undefined &&
      [...closers].filter((entry) => entry.context === context && entry.placement === placement).length >= defaults.max) {
    return { close: () => {} };
  }
  const target = typeof opts.appendTo === 'string' ? document.querySelector(opts.appendTo) : opts.appendTo;
  const container = document.createElement('div');
  (target ?? document.body).appendChild(container);
  const reposition = () => positionServices(
    [...closers].filter((entry) => entry.placement === placement),
    placement.startsWith('top') ? 'top' : 'bottom',
    8
  );
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(reposition);
  observer?.observe(container);
  let closed = false;
  let count = 1;
  const entry = { close: () => doClose(), type: (opts.type ?? 'info') as MessageType, context, placement, container, offset };
  const doClose = () => {
    if (closed) return;
    closed = true;
    closers.delete(entry);
    if (groupKey) {
      groups.delete(groupKey);
      if (!groups.size) grouped.delete(context);
    }
    observer?.disconnect();
    render(null, container);
    container.remove();
    reposition();
    opts.onClose?.();
  };
  closers.add(entry);
  const draw = renderService(container, context, 'message', placement, opts.zIndex, () =>
    createVNode(MessageComponent, {
      message: opts.message,
      repeatNum: count,
      type: entry.type,
      duration: opts.duration ?? 3000,
      showClose: opts.showClose ?? false,
      dangerouslyUseHTMLString: opts.dangerouslyUseHTMLString ?? false,
      center: opts.center ?? false,
      plain: opts.plain ?? false,
      customClass: opts.customClass ?? '',
      icon: opts.icon,
      closeIcon: opts.closeIcon,
      onClose: doClose
    })
  );
  reposition();
  const handle: MessageHandle = { close: doClose };
  if (groupKey) {
    groups.set(groupKey, { handle, bump: (type: MessageType) => { count++; entry.type = type; draw(); reposition(); } });
    grouped.set(context, groups);
  }
  return handle;
}

export function createMessageService(context?: AppContext): MessageFn {
  const fn = ((input, appContext = fn._context ?? null) => messageFn(input, appContext)) as MessageFn;
  fn._context = context;
  (['primary', 'success', 'warning', 'info', 'error'] as const).forEach((type) => {
    fn[type] = (input, appContext = fn._context ?? null) => messageFn(input, appContext, type);
  });
  fn.closeAll = (type) => {
    [...closers].forEach((entry) => {
      if ((!context || entry.context === context) && (!type || entry.type === type)) entry.close();
    });
  };
  return fn;
}

export const message = createMessageService();
export type { MessageType };
