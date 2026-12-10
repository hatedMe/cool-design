<script setup lang="ts">
import { ref } from 'vue';
import { Descriptions, DescriptionsItem } from '../../index';
const size = ref<'small' | 'default' | 'large'>('default');
</script>
<template>
  <div>
    <label>
      尺寸
      <select v-model="size">
        <option value="small">小</option>
        <option value="default">默认</option>
        <option value="large">大</option>
      </select>
    </label>
    <Descriptions title="项目详情" :size="size" :column="2" :label-width="100" border>
      <DescriptionsItem label="负责人" :rowspan="2" align="center" label-align="right">陈晨</DescriptionsItem>
      <DescriptionsItem label="部门" label-align="right">研发中心</DescriptionsItem>
      <DescriptionsItem label="邮箱" :min-width="180">chen@example.com</DescriptionsItem>
      <DescriptionsItem label="备注" :span="2">跨两列的说明内容。</DescriptionsItem>
    </Descriptions>
  </div>
</template>
