<script setup lang="ts">
import { ref } from 'vue';
import { Button, MessageBox, Space, useMessageBox } from '../../index';
const box = useMessageBox();
const result = ref('等待操作');
const custom = ref(false);
async function run(kind: 'alert' | 'confirm' | 'prompt') {
  try {
    if (kind === 'prompt') {
      const answer = await box.prompt('请输入联系邮箱', '输入校验', {
        inputPlaceholder: 'name@example.com',
        inputPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        inputErrorMessage: '请输入有效邮箱',
        inputValidator: (value) => value.length <= 60 || '邮箱不能超过 60 个字符',
        distinguishCancelAndClose: true
      });
      result.value = `confirm：${answer.value}`;
    } else {
      const action = await box[kind]('操作会立即生效，是否继续？', kind === 'alert' ? '消息提示' : '操作确认', {
        distinguishCancelAndClose: true,
        center: true,
        roundButton: true
      });
      result.value = action;
    }
  } catch (action) {
    result.value = `操作结果：${String(action)}（取消按钮为 cancel，关闭按钮或 Esc 为 close）`;
  }
}
</script>
<template>
  <Space wrap>
    <Button @click="run('alert')">命令式 alert</Button>
    <Button @click="run('confirm')">命令式 confirm</Button>
    <Button @click="run('prompt')">命令式 prompt</Button>
    <Button @click="custom = true">自定义内容与 action</Button>
  </Space>
  <p role="status">{{ result }}</p>
  <MessageBox
    v-model="custom"
    title="自定义内容"
    @confirm="result = 'confirm'"
    @cancel="result = 'cancel'"
    @close="result = 'close'">
    <p>
      <strong>自定义内容</strong>
      支持组件、文本和图标组合。
    </p>
    <p>确认、取消和关闭事件分别显示对应 action。</p>
  </MessageBox>
</template>
