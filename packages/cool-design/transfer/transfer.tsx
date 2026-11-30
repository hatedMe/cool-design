import { useLocale } from '../config-provider/context';
import { useNamespace } from '../../hooks/use-namespace';
import { createBEM } from '../../../src/utils/create';
import Panel from './panel';
import type { TransferPanelInstance } from './types';
import { computed, h, defineComponent, nextTick, ref, watch, type PropType } from 'vue';
import { inject } from 'vue';
import { fieldDescription, formKey, useFieldControl } from '../form/context';
import type {
  TransferDirection,
  TransferFilterMethod,
  TransferFormat,
  TransferItem,
  TransferKey,
  TransferProps,
  TransferPropsMap,
  TransferRenderContent,
  TransferTargetOrder
} from './types';

export type {
  TransferDirection,
  TransferFilterMethod,
  TransferFormat,
  TransferItem,
  TransferKey,
  TransferProps,
  TransferPropsMap,
  TransferRenderContent,
  TransferTargetOrder
} from './types';


const keyOf = (item: TransferItem, map: TransferPropsMap) => item[map.key || 'key'] as TransferKey;
const labelOf = (item: TransferItem, map: TransferPropsMap) => String(item[map.label || 'label'] ?? item[map.key || 'key'] ?? '');
const disabledOf = (item: TransferItem, map: TransferPropsMap) => Boolean(item[map.disabled || 'disabled']);

export default defineComponent({
  name: 'i-transfer',
  inheritAttrs: false,
  props: {
    modelValue: { type: Array as PropType<TransferKey[]>, default: () => [] },
    data: { type: Array as PropType<TransferItem[]>, default: () => [] },
    titles: Array as PropType<string[]>,
    buttonTexts: { type: Array as PropType<string[]>, default: () => [] },
    filterable: Boolean,
    virtualScroll: Boolean,
    itemSize: { type: Number, default: 30 },
    filterPlaceholder: String,
    filterMethod: Function as PropType<TransferFilterMethod>,
    targetOrder: { type: String as PropType<TransferTargetOrder>, default: 'original' },
    format: Object as PropType<TransferFormat>,
    props: { type: Object as PropType<TransferPropsMap>, default: () => ({}) },
    leftDefaultChecked: { type: Array as PropType<TransferKey[]>, default: () => [] },
    rightDefaultChecked: { type: Array as PropType<TransferKey[]>, default: () => [] },
    disabled: Boolean,
    noDataText: String,
    noMatchText: String,
    renderContent: Function as PropType<NonNullable<TransferProps['renderContent']>>,
    validateEvent: { type: Boolean, default: true }
  },
  emits: {
    'update:modelValue': (keys: TransferKey[]) => Array.isArray(keys),
    change: (keys: TransferKey[], direction: TransferDirection, moved: TransferKey[]) =>
      Array.isArray(keys) && (direction === 'left' || direction === 'right') && Array.isArray(moved),
    'left-check-change': (keys: TransferKey[], changed: TransferKey[]) => Array.isArray(keys) && Array.isArray(changed),
    'right-check-change': (keys: TransferKey[], changed: TransferKey[]) => Array.isArray(keys) && Array.isArray(changed)
  },
  setup(props, { attrs, emit, slots, expose }) {
    const { t } = useLocale();
    const ns = useNamespace('transfer');
    const bem = createBEM(ns.b);
    const field = useFieldControl();
    const form = inject(formKey, undefined);
    const isDisabled = () => props.disabled || !!(field?.disabled?.() ?? form?.disabled?.());
    const leftPanel = ref<TransferPanelInstance>();
    const rightPanel = ref<TransferPanelInstance>();
    const queryOf = (side: number) => (side ? rightPanel.value : leftPanel.value)?.query ?? '';
    const map = computed(() => props.props || {});
    const all = computed(() => props.data.filter((item) => keyOf(item, map.value) !== undefined));
    const keyItem = computed(() => {
      const entries = new Map<TransferKey, TransferItem>();
      all.value.forEach((item) => {
        const key = keyOf(item, map.value);
        if (!entries.has(key)) entries.set(key, item);
      });
      return entries;
    });
    const selected = computed(() => new Set(props.modelValue));
    const left = computed(() => all.value.filter((item) => !selected.value.has(keyOf(item, map.value))));
    const right = computed(() => {
      if (props.targetOrder === 'original') return all.value.filter((item) => selected.value.has(keyOf(item, map.value)));
      const seen = new Set<TransferKey>();
      const ordered: TransferItem[] = [];
      props.modelValue.forEach((key) => {
        if (seen.has(key)) return;
        seen.add(key);
        const item = keyItem.value.get(key);
        if (item) ordered.push(item);
      });
      return ordered;
    });
    const sideKeys = (side: number) => new Set((side ? right.value : left.value).map((item) => keyOf(item, map.value)));
    const checked = ref<[Set<TransferKey>, Set<TransferKey>]>([
      new Set(), new Set()
    ]);
    [() => props.leftDefaultChecked, () => props.rightDefaultChecked].forEach((defaults, side) => {
      let previous = new Set<TransferKey>();
      watch(defaults, (keys) => {
        const next = new Set(keys);
        if (next.size === previous.size && [...next].every((key) => previous.has(key))) return;
        previous = next;
        const items = side ? right.value : left.value;
        const valid = new Set(items.filter((item) => !disabledOf(item, map.value)).map((item) => keyOf(item, map.value)));
        checked.value[side] = new Set(keys.filter((key) => valid.has(key)));
      }, { immediate: true, deep: true });
    });
    const pruneChecked = () => {
      checked.value.forEach((set, side) => {
        const valid = sideKeys(side);
        [...set].forEach((key) => {
          if (!valid.has(key)) set.delete(key);
        });
      });
    };
    watch(() => [props.modelValue, props.data, props.props], pruneChecked, { deep: true });

    const titleOf = (side: number) => props.titles?.[side] ?? t(`el.transfer.titles.${side}`);
    const visible = (items: TransferItem[], side: number) => {
      const raw = queryOf(side);
      if (!raw.trim()) return items;
      if (props.filterMethod) return items.filter((item) => props.filterMethod!(raw, item));
      const lower = raw.trim().toLowerCase();
      return items.filter((item) => labelOf(item, map.value).toLowerCase().includes(lower));
    };
    const selectable = (items: TransferItem[]) => items.filter((item) => !isDisabled() && !disabledOf(item, map.value));
    const emitChecked = (side: number, changedKeys: TransferKey[]) => {
      const keys = [...checked.value[side]];
      if (side) emit('right-check-change', keys, changedKeys);
      else emit('left-check-change', keys, changedKeys);
    };

    const toggle = (side: number, key: TransferKey, itemDisabled: boolean) => {
      if (isDisabled() || itemDisabled) return;
      const set = checked.value[side];
      if (set.has(key)) set.delete(key);
      else set.add(key);
      emitChecked(side, [key]);
    };
    const toggleAll = (side: number, items: TransferItem[]) => {
      if (isDisabled()) return;
      const keys = selectable(visible(items, side)).map((item) => keyOf(item, map.value));
      if (!keys.length) return;
      const set = checked.value[side];
      const shouldCheck = keys.some((key) => !set.has(key));
      const changed = [...new Set(keys)].filter((key) => set.has(key) !== shouldCheck);
      changed.forEach((key) => {
        if (shouldCheck) set.add(key);
        else set.delete(key);
      });
      emitChecked(side, changed);
    };

    const moveKeys = (side: number) => {
      const set = checked.value[side];
      const onSide = sideKeys(side);
      return all.value
        .filter((item) => {
          const key = keyOf(item, map.value);
          return set.has(key) && onSide.has(key) && !disabledOf(item, map.value);
        })
        .map((item) => keyOf(item, map.value));
    };
    const canMove = (side: number) => !isDisabled() && moveKeys(side).length > 0;
    const move = (toRight: boolean) => {
      if (isDisabled()) return;
      const side = toRight ? 0 : 1;
      const moved = moveKeys(side);
      if (!moved.length) return;
      const direction: TransferDirection = toRight ? 'right' : 'left';
      const current = [...props.modelValue];
      let next: TransferKey[];
      if (!toRight) {
        const movedSet = new Set(moved);
        next = current.filter((key) => !movedSet.has(key));
      } else if (props.targetOrder === 'push') {
        const currentSet = new Set(current);
        next = [...current, ...moved.filter((key) => !currentSet.has(key))];
      } else if (props.targetOrder === 'unshift') {
        const currentSet = new Set(current);
        next = [...moved.filter((key) => !currentSet.has(key)), ...current];
      } else {
        const wanted = new Set([...current, ...moved]);
        const ordered = all.value.map((item) => keyOf(item, map.value)).filter((key) => wanted.has(key));
        const validKeys = new Set(ordered);
        next = [...ordered, ...current.filter((key) => !validKeys.has(key))];
      }
      next = [...new Set(next)];
      checked.value[side].clear();
      emit('update:modelValue', next);
      emit('change', next, direction, moved);
      if (props.validateEvent) nextTick(() => field?.validate('change'));
      emitChecked(side, []);
    };

    const clearQuery = (which?: 'left' | 'right' | 0 | 1) => {
      if (leftPanel.value && (which === undefined || which === 'left' || which === 0)) leftPanel.value.query = '';
      if (rightPanel.value && (which === undefined || which === 'right' || which === 1)) rightPanel.value.query = '';
    };
    expose({ clearQuery, leftPanel, rightPanel });

    const formatCount = (count: number, total: number) => {
      const template = count > 0 ? props.format?.hasChecked ?? t('el.transfer.hasCheckedFormat', { checked: count, total }) : props.format?.noChecked ?? t('el.transfer.noCheckedFormat', { total });
      return template.replace(/\$\{checked\}|\{checked\}/g, String(count)).replace(/\$\{total\}|\{total\}/g, String(total));
    };

    const listElements = ref<Array<HTMLElement | undefined>>([]);
    const listScroll = ref([0, 0]);
    const rowHeight = computed(() => Number.isFinite(props.itemSize) && props.itemSize > 0 ? props.itemSize : 30);
    watch([() => queryOf(0), () => queryOf(1)], (next, previous) => {
      next.forEach((query, side) => {
        if (query === previous[side]) return;
        listScroll.value[side] = 0;
        if (listElements.value[side]) listElements.value[side]!.scrollTop = 0;
      });
    });

    const panelStates = [left, right].map((items, side) => computed(() => {
      const shown = visible(items.value, side);
      const available = selectable(shown);
      const count = available.filter((item) => checked.value[side].has(keyOf(item, map.value))).length;
      return { shown, available, count };
    }));

    const renderItem = (item: TransferItem) => {
      const render = props.renderContent;
      if (!render) return slots.default?.({ option: item }) ?? slots.item?.({ option: item }) ?? labelOf(item, map.value);
      if (render.length < 2) return (render as TransferRenderContent)(item);
      return (render as (factory: typeof h, option: TransferItem) => unknown)(h, item);
    };

    const panel = (items: TransferItem[], side: number) => {
      const { shown, available, count } = panelStates[side].value;
      const height = rowHeight.value;
      const viewport = listElements.value[side]?.clientHeight || 300;
      const maximum = Math.max(0, shown.length * height - viewport);
      const offset = Math.min(maximum, listScroll.value[side]);
      const start = props.virtualScroll ? Math.max(0, Math.floor(offset / height) - 3) : 0;
      const end = props.virtualScroll ? Math.min(shown.length, start + Math.ceil(viewport / height) + 7) : shown.length;
      const allChecked = available.length > 0 && count === available.length;
      const halfChecked = count > 0 && count < available.length;
      const syncIndeterminate = (el: unknown) => {
        const input = el as HTMLInputElement | null;
        if (input) input.indeterminate = halfChecked;
      };
      const footerSlot = side ? slots['right-footer'] : slots['left-footer'];
      const emptySlot = side ? slots['right-empty'] : slots['left-empty'];
      return (
        <Panel ref={side ? rightPanel : leftPanel} title={titleOf(side)} filterable={props.filterable}
          placeholder={props.filterPlaceholder ?? t('el.transfer.filterPlaceholder')} disabled={isDisabled()}>
          {{ header: () => (
          <header class={ns.e('header')}>
            <input
              class={ns.e('select-all')}
              type="checkbox"
              aria-label={t('el.common.selectAll')}
              disabled={isDisabled() || available.length === 0}
              checked={allChecked}
              ref={syncIndeterminate}
              onChange={() => toggleAll(side, items)}
            />
            <span class={ns.e('title')}>{titleOf(side)}</span>
            <span class={ns.e('count')}>{formatCount(checked.value[side].size, items.length)}</span>
          </header>), default: () => <>
          <div class={ns.e('items')} role="listbox" aria-multiselectable="true" aria-label={titleOf(side)}
            ref={(element) => { listElements.value[side] = element as HTMLElement | undefined; }}
            onScroll={(event: Event) => { listScroll.value[side] = (event.currentTarget as HTMLElement).scrollTop; }}>
            {props.virtualScroll && <div aria-hidden='true' style={{ height: `${start * height}px` }} />}
            {shown.length === 0
              ? emptySlot?.() ?? <span class={ns.e('empty')}>{queryOf(side) ? (props.noMatchText ?? t('el.transfer.noMatch')) : (props.noDataText ?? t('el.transfer.noData'))}</span>
              : shown.slice(start, end).map((item) => {
                  const key = keyOf(item, map.value);
                  const itemDisabled = isDisabled() || disabledOf(item, map.value);
                  const isChecked = checked.value[side].has(key);
                  return (
                    <label
                      class={[ns.e('item'), itemDisabled && 'is-disabled']}
                      key={key}
                      style={props.virtualScroll ? { height: `${height}px`, boxSizing: 'border-box', paddingBlock: 0, overflow: 'hidden' } : undefined}
                      role="option"
                      aria-selected={isChecked ? 'true' : 'false'}
                      aria-disabled={itemDisabled ? 'true' : undefined}
                    >
                      <input type="checkbox" checked={isChecked} disabled={itemDisabled} onChange={() => toggle(side, key, itemDisabled)} />
                      {renderItem(item)}
                    </label>
                  );
                })}
            {props.virtualScroll && <div aria-hidden='true' style={{ height: `${(shown.length - end) * height}px` }} />}
          </div>
          {footerSlot ? <footer class={ns.e('footer')}>{footerSlot()}</footer> : null}
          </> }}
        </Panel>
      );
    };

    return () => {
      const toLeftText = props.buttonTexts[0] ?? '';
      const toRightText = props.buttonTexts[1] ?? '';
      return (
        <div
          {...attrs}
          class={[ns.b(), isDisabled() && 'is-disabled']}
          id={(attrs.id as string) || field?.id}
          role={(attrs.role as string) ?? (field ? 'group' : undefined)}
          aria-labelledby={(attrs['aria-labelledby'] as string) || (attrs['aria-label'] ? undefined : field?.getLabelId?.())}
          aria-disabled={(attrs['aria-disabled'] as 'true' | 'false' | undefined) ?? (isDisabled() ? 'true' : undefined)}
          aria-invalid={(attrs['aria-invalid'] as 'true' | 'false' | undefined) ?? (field?.invalid() ? 'true' : undefined)}
          aria-describedby={fieldDescription(field, attrs['aria-describedby'])}
        >
          {panel(left.value, 0)}
          <div class={ns.e('buttons')}>
            <button
              type="button"
              class={bem('button', { right: true })}
              aria-label={toRightText || t('el.common.moveRight')}
              disabled={!canMove(0)}
              onClick={() => move(true)}
            >
              <span aria-hidden="true">→</span>
              {toRightText ? ` ${toRightText}` : null}
            </button>
            <button
              type="button"
              class={bem('button', { left: true })}
              aria-label={toLeftText || t('el.common.moveLeft')}
              disabled={!canMove(1)}
              onClick={() => move(false)}
            >
              <span aria-hidden="true">←</span>
              {toLeftText ? ` ${toLeftText}` : null}
            </button>
          </div>
          {panel(right.value, 1)}
        </div>
      );
    };
  }
});
