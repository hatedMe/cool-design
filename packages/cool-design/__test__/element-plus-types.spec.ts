import { resolve } from 'node:path';
import ts from 'typescript';
import { expect, test } from 'vitest';

test('官方常用 Props 与泛型表单规则可从根入口导入', () => {
  const file = resolve('packages/cool-design/__test__/element-plus-types.fixture.ts').replaceAll('\\', '/');
  const source = `
    import type { ButtonProps, InputProps, InputNumberProps, DatePickerProps, FormProps, FormItemProps,
      SelectProps, TableProps, FormRules, FormItemRule } from '../index';
    interface Model { name: string; user: { age: number }; tags: string[];
      quantities: Record<number, { count: number }>; buckets: { 42: { count: number } } }
    const rules: FormRules<Model> = { name: { required: true }, 'user.age': { type: 'number' }, 'tags.0': { min: 1 },
      'quantities.42.count': { required: true }, 'buckets.42.count': { min: 0 } };
    const numericRules: FormRules<Record<number, { count: number }>> = { '0.count': { min: 0 } };
    // @ts-expect-error 数字索引后的字段仍必须存在
    const invalidRules: FormRules<Model> = { 'quantities.42.missing': { required: true } };
    const rule: FormItemRule = { type: 'enum', enum: ['a', 'b'] };
    const button: Partial<ButtonProps> = { type: 'primary', loading: true };
    const input: Partial<InputProps> = { modelValue: 'value' };
    const number: Partial<InputNumberProps> = { stepStrictly: true };
    const date: Partial<DatePickerProps> = { type: 'daterange' };
    const datetime: import('../index').DateTimePickerProps['shortcuts'] = [{ text: '自定义', onClick: ({ emit }) => { void emit; } }];
    const subDatetime: InstanceType<typeof import('../date-time-picker').default>['$props']['shortcuts'] = datetime;
    void subDatetime;
    const form: Partial<FormProps> = { rules: { name: { required: true } } };
    const item: Partial<FormItemProps> = { rules: rule };
    const select: Partial<SelectProps> = { multiple: true };
    const table: Partial<TableProps> = { stripe: true };
    void [rules, numericRules, invalidRules, button, input, number, date, form, item, select, table];
  `;
  const options: ts.CompilerOptions = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.Preserve,
    strict: true, skipLibCheck: true, allowImportingTsExtensions: true, noEmit: true };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (path, version, ...rest) => path === file
    ? ts.createSourceFile(path, source, version, true)
    : getSourceFile(path, version, ...rest);
  const program = ts.createProgram([file], options, host);
  const fixture = program.getSourceFile(file);
  expect(fixture).toBeDefined();
  const diagnostics = program.getSemanticDiagnostics(fixture);
  expect(diagnostics.map((item) => ts.flattenDiagnosticMessageText(item.messageText, '\n'))).toEqual([]);
});
