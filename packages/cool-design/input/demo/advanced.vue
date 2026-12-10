<script setup lang="ts">
/// <reference lib="es2022.intl" />
import { defineComponent, h, ref } from 'vue';
import { Button, Input, Select } from '../../index';
const protocol = ref('https://');
const domain = ref('example.com');
const submitted = ref('');
const text = ref('你好👨‍👩‍👧‍👦');
const ClearIcon = defineComponent({ setup: () => () => h('span', { 'aria-hidden': 'true' }, '✕') });
const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'grapheme' });
const countCharacters = (value: string) => Array.from(segmenter.segment(value)).length;
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>前置选择器与后置操作</h4>
      <Input v-model="domain" clearable :clear-icon="ClearIcon" aria-label="域名">
        <template #prepend>
          <Select
            v-model="protocol"
            :options="[
              { value: 'https://', label: 'HTTPS' },
              { value: 'http://', label: 'HTTP' }
            ]"
            aria-label="协议" />
        </template>
        <template #append><Button @click="submitted = protocol + domain">访问地址</Button></template>
      </Input>
      <p role="status">{{ submitted || '输入域名并点击按钮生成地址' }}</p>
    </section>
    <section>
      <h4>自定义字数统计：中文和组合表情各计一字</h4>
      <Input
        v-model="text"
        :count-graphemes="countCharacters"
        show-word-limit
        :maxlength="20"
        word-limit-position="outside" />
      <p>当前计数：{{ countCharacters(text) }}</p>
    </section>
  </div>
</template>
