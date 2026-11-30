<script setup lang="ts">
import { ref } from 'vue';
import { UploadDragger, type UploadFiles } from '../../index';
const files = ref<UploadFiles>([]);
</script>
<template>
  <UploadDragger v-model:file-list="files" :auto-upload="false" multiple accept="image/*">
    <p>将图片拖到此处，或点击选择图片</p>
    <template #tip>
      <p>使用独立 UploadDragger 组件，本示例仅本地选取，不发送网络请求。已选择 {{ files.length }} 个文件。</p>
    </template>
  </UploadDragger>
</template>
