<script setup lang="ts">
import { ref } from 'vue';
import { Button, ColorPickerPanel, Switch } from '../../index';
const color = ref('rgba(64, 158, 255, 0.5)');
const border = ref(true);
const disabled = ref(false);
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>面板配置</h4>
      <label>
        显示边框
        <Switch v-model="border" />
      </label>
      <label>
        禁用编辑
        <Switch v-model="disabled" />
      </label>
    </section>
    <ColorPickerPanel
      v-model="color"
      :border="border"
      :disabled="disabled"
      show-alpha
      color-format="rgb"
      :predefine="['#409eff', '#67c23a', 'rgba(255, 0, 0, 0.3)']">
      <template #footer>
        <Button :disabled="disabled" @click="color = 'rgba(64, 158, 255, 0.5)'">恢复默认颜色</Button>
      </template>
    </ColorPickerPanel>
    <p role="status">当前颜色：{{ color }}</p>
  </div>
</template>
