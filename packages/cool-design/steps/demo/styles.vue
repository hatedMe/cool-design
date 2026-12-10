<script setup lang="ts">
import { ref } from 'vue';
import { Button, Space, Step, Steps } from '../../index';

const active = ref(0);
</script>

<template>
  <Space direction="vertical" align="stretch" :size="24">
    <Button @click="active = (active + 1) % 4">下一步</Button>
    <h4>居中、描述与自定义状态</h4>
    <Steps :active="active" align-center finish-status="success" @change="active = $event">
      <Step title="提交" description="填写申请" icon="icon-editor" />
      <Step title="审核" description="等待审核" />
      <Step title="完成" description="流程结束" status="error" />
    </Steps>
    <h4>纵向步骤</h4>
    <Steps :active="active" direction="vertical" style="height: 220px" @change="active = $event">
      <Step title="提交" description="填写申请" />
      <Step title="审核" />
      <Step title="完成" />
    </Steps>
    <h4>简单步骤</h4>
    <Steps :active="active" simple @change="active = $event">
      <Step title="提交" />
      <Step title="审核" />
      <Step title="完成" />
    </Steps>
  </Space>
</template>
