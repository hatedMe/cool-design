import { computed, getCurrentInstance, inject, shallowReactive, type App, type AppContext, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { TransitionProps } from 'vue';
import type { ButtonType } from '../button/types';
import type { LinkType, LinkUnderline } from '../link/link';
import type { MessagePlacement } from '../message/service';
import type { TableOverflowTooltipOptions, TableTooltipFormatter } from '../table/types';
import { defaultNamespace, namespaceKey } from '../../hooks/use-namespace';
import en from './locale/en';
import zhCn from './locale/zh-cn';
import { sizeKey } from '../../hooks/use-size';
export { default as zhCn } from './locale/zh-cn';
export { default as en } from './locale/en';
export interface Language {
  name: string;
  el: Record<string, unknown>;
}
export type ValueOnClear = string | number | boolean | null | (() => unknown);
export type Size = 'small' | 'default' | 'large';
export interface ButtonConfigContext {
  type?: ButtonType;
  plain?: boolean;
  text?: boolean;
  round?: boolean;
  dashed?: boolean;
  autoInsertSpace?: boolean;
}
export interface LinkConfigContext {
  type?: LinkType;
  underline?: LinkUnderline | boolean;
}
export interface DialogConfigContext {
  alignCenter?: boolean;
  draggable?: boolean;
  overflow?: boolean;
  transition?: string | TransitionProps;
}
export interface MessageConfigContext {
  max?: number;
  grouping?: boolean;
  duration?: number;
  offset?: number;
  showClose?: boolean;
  plain?: boolean;
  placement?: MessagePlacement;
}
export interface TableConfigContext {
  showOverflowTooltip?: boolean | TableOverflowTooltipOptions;
  tooltipEffect?: string;
  tooltipOptions?: TableOverflowTooltipOptions;
  tooltipFormatter?: TableTooltipFormatter;
}
export interface Config {
  card?: { shadow?: 'always' | 'hover' | 'never' };
  a11y?: boolean;
  keyboardNavigation?: boolean;
  experimentalFeatures?: Record<string, never>;
  namespace?: string;
  button?: ButtonConfigContext;
  link?: LinkConfigContext;
  dialog?: DialogConfigContext;
  message?: MessageConfigContext;
  table?: TableConfigContext;
  size: Size;
  theme: 'light' | 'dark';
  themeVars: Record<string, string>;
  zIndex: number;
  emptyValues?: unknown[];
  valueOnClear?: ValueOnClear;
  locale?: Language;
}
export const defaultConfig: Config = { namespace: defaultNamespace, size: 'default', theme: 'light', themeVars: {}, zIndex: 2000, locale: en };
export function getThemeStyle(config: Config, cssVarName: (name: string) => string) {
  return {
    [cssVarName('control-height')]: { small: '28px', default: '32px', large: '40px' }[config.size],
    ...config.themeVars
  };
}

const appConfigs = new WeakMap<AppContext, Set<ComputedRef<Config>>>();

function getAppConfigs(context: AppContext) {
  let configs = appConfigs.get(context);
  if (!configs) {
    configs = shallowReactive(new Set<ComputedRef<Config>>());
    appConfigs.set(context, configs);
  }
  return configs;
}

export function registerAppConfig(context: AppContext, config: ComputedRef<Config>) {
  const configs = getAppConfigs(context);
  configs.add(config);
  return () => { configs.delete(config); };
}

export function getAppConfig(context: AppContext | null | undefined) {
  return context ? Array.from(getAppConfigs(context)).pop()?.value ?? context.provides[configKey as symbol]?.value : undefined;
}

export const configKey: InjectionKey<ComputedRef<Config>> = Symbol('config');
export function installConfig(app: App, options: Partial<Config> = {}) {
  const config = computed<Config>(() => ({ ...defaultConfig, ...Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined)) }));
  app.provide(configKey, config);
  app.provide(namespaceKey, computed(() => config.value.namespace));
  app.provide(sizeKey, computed(() => config.value.size));
}
export const overlayKey: InjectionKey<Ref<HTMLElement | undefined>> = Symbol('overlay');
export const useConfig = () => (getCurrentInstance() && inject(configKey, undefined)) || computed(() => defaultConfig);

function getTranslation(language: Language, path: string): string | undefined {
  const value = path.split('.').reduce<unknown>(
    (current, key) => current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current, key)
      ? (current as Record<string, unknown>)[key] : undefined,
    language
  );
  return typeof value === 'string' ? value : undefined;
}

export function useLocale() {
  const config = useConfig();
  const locale = computed(() => config.value.locale || en);
  const t = (path: string, options: string | Record<string, string | number> = path): string => {
    const fallback = typeof options === 'string' ? options : path;
    const builtin = locale.value.name === zhCn.name ? zhCn : locale.value.name === en.name ? en : undefined;
    const value = getTranslation(locale.value, path) ?? (builtin && getTranslation(builtin, path))
      ?? (typeof options === 'string' && options !== path ? options : getTranslation(en, path)) ?? fallback;
    return value.replace(/\{(\w+)\}/g, (match, key: string) => typeof options === 'object' && options[key] !== undefined ? String(options[key]) : match);
  };
  return { locale, t };
}
