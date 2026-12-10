<script setup lang="ts">
import { ref } from 'vue';
import { Button, Checkbox, Space, Tour, type TourStep } from '../../index';
const target = ref<HTMLElement>();
const open = ref(false);
const current = ref(0);
const mask = ref(false);
const result = ref('等待开始');
const steps: TourStep[] = [
  {
    target: () => target.value ?? null,
    title: '自定义主题',
    description: '通过函数定位目标，允许操作目标区域。',
    placement: 'bottom',
    nextButtonProps: { children: '继续了解', type: 'success' }
  },
  { title: '居中说明', description: '无目标时显示居中说明。', placement: 'center', showArrow: false }
];
function start() {
  current.value = 0;
  open.value = true;
}
</script>
<template>
  <Space>
    <Button @click="start">开始自定义引导</Button>
    <Checkbox v-model="mask">显示遮罩</Checkbox>
  </Space>
  <div ref="target" style="padding: 20px; margin-top: 12px; border: 1px dashed #409eff">引导目标区域</div>
  <p role="status">{{ result }}</p>
  <Tour
    v-model="open"
    v-model:current="current"
    :steps="steps"
    type="primary"
    :mask="mask"
    :gap="{ offset: [12, 8], radius: 8 }"
    :scroll-into-view-options="false"
    @change="result = `当前第 ${current + 1} 步`"
    @finish="result = '已完成全部引导'"
    @close="result = '已关闭引导'">
    <template #indicators="{ current: index, total }">第 {{ index + 1 }} / {{ total }} 步</template>
  </Tour>
</template>
