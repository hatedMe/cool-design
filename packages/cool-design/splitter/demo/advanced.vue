<script setup lang="ts">
import { ref } from 'vue';
import { Splitter, SplitterPanel, Switch } from '../../index';
const resizable = ref(true);
const size = ref<string | number>(100);
</script>
<template>
  <div>
    <Switch v-model="resizable">允许拖拽</Switch>
    <p>拖拽结束后更新：上面板 {{ size }}px</p>
    <Splitter layout="vertical" lazy style="height: 280px; border: 1px solid #dcdfe6">
      <SplitterPanel v-model:size="size" :resizable="resizable" :min="60">上面板（延迟调整）</SplitterPanel>
      <SplitterPanel :min="60">下面板</SplitterPanel>
    </Splitter>
  </div>
</template>
