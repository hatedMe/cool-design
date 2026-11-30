<script setup lang="ts">
import { ref } from 'vue';
import { Button, Checkbox, Drawer, Space, type DrawerDirection } from '../../index';
const open = ref(false);
const inner = ref(false);
const direction = ref<DrawerDirection>('rtl');
const directions: DrawerDirection[] = ['rtl', 'ltr', 'ttb', 'btt'];
const allowClose = ref(true);
const result = ref('等待操作');
function beforeClose(done: (cancel?: boolean) => void) {
  if (!allowClose.value) {
    result.value = '关闭已拦截，请先勾选允许关闭';
    done(true);
  } else done();
}
</script>
<template>
  <Space wrap>
    <Button
      v-for="item in directions"
      :key="item"
      @click="
        direction = item;
        open = true;
      ">
      {{ item }} 方向
    </Button>
  </Space>
  <p role="status">{{ result }}</p>
  <Drawer
    v-model="open"
    :direction="direction"
    size="45%"
    title="方向与关闭拦截"
    :before-close="beforeClose"
    destroy-on-close
    @opened="result = '抽屉已打开'"
    @closed="result = '抽屉已关闭'">
    <template #header><strong>自定义抽屉标题</strong></template>
    <Checkbox v-model="allowClose">允许关闭</Checkbox>
    <p>取消勾选后尝试关闭，查看拦截结果。</p>
    <Button @click="inner = true">打开嵌套抽屉</Button>
    <Drawer v-model="inner" title="嵌套抽屉" append-to-body size="30%"><p>内层挂载到 body。</p></Drawer>
    <template #footer>
      <Button
        @click="
          beforeClose((cancel) => {
            if (!cancel) open = false;
          })
        ">
        关闭
      </Button>
    </template>
  </Drawer>
</template>
