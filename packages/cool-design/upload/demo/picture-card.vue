<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Button, Dialog, Upload, type UploadFiles, type UploadFile } from '../../index';
const image =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="160" height="120"%3E%3Crect width="160" height="120" fill="%236096ff"/%3E%3Ctext x="35" y="65" fill="white" font-size="22"%3EMegane%3C/text%3E%3C/svg%3E';
const files = ref<UploadFiles>([{ name: '示例图片.svg', uid: 1, status: 'success', url: image }]);
const preview = ref(false);
const selected = ref<UploadFile>();
const urls = new Map<number, string>();
function getUrl(file: UploadFile) {
  if (file.url) return file.url;
  if (!file.raw) return undefined;
  if (!urls.has(file.uid)) urls.set(file.uid, URL.createObjectURL(file.raw));
  return urls.get(file.uid);
}
function show(file: UploadFile) {
  selected.value = file;
  preview.value = true;
}
function remove(file: UploadFile) {
  const url = urls.get(file.uid);
  if (url) URL.revokeObjectURL(url);
  urls.delete(file.uid);
  files.value = files.value.filter((item) => item.uid !== file.uid);
}
onBeforeUnmount(() => urls.forEach((url) => URL.revokeObjectURL(url)));
</script>
<template>
  <Upload v-model:file-list="files" list-type="picture-card" :auto-upload="false" accept="image/*">
    <span>＋ 选择图片</span>
    <template #tip><p>照片墙与自定义缩略图；点击预览查看图片。</p></template>
    <template #file="{ file }">
      <img
        v-if="getUrl(file)"
        :src="getUrl(file)"
        :alt="file.name"
        style="width: 90px; height: 70px; object-fit: cover" />
      <span>{{ file.name }}</span>
      <Button v-if="getUrl(file)" size="small" @click="show(file)">预览</Button>
      <Button size="small" @click="remove(file)">移除</Button>
    </template>
  </Upload>
  <Dialog v-model="preview" :title="selected?.name" width="420px" align-center>
    <img :src="selected ? getUrl(selected) : undefined" :alt="selected?.name" style="max-width: 100%" />
  </Dialog>
</template>
