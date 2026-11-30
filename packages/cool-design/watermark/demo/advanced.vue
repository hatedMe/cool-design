<script setup lang="ts">
import { ref } from 'vue';
import { Watermark } from '../../index';
const rotate = ref(-22);
const gap = ref(60);
const color = ref('#409eff');
</script>
<template>
  <div>
    <label>
      旋转角度
      <input v-model.number="rotate" type="range" min="-90" max="90" />
    </label>
    <label>
      水印间距
      <input v-model.number="gap" type="range" min="20" max="150" />
    </label>
    <label>
      颜色
      <input v-model="color" type="color" />
    </label>
    <Watermark
      :content="['Megane UI', '内部资料 · 请勿外传']"
      :rotate="rotate"
      :gap="[gap, gap]"
      :offset="[20, 30]"
      :font="{ color, fontSize: 14, fontWeight: 600 }"
      :width="200"
      :height="60">
      <div style="height: 300px; padding: 24px">多行水印保护的文档内容区域</div>
    </Watermark>
  </div>
</template>
