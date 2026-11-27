<script setup lang="ts">
import { Watermark } from '../../index';
</script>
<template>
  <Watermark content="Megane UI">
    <div style="height: 120px; padding: 20px">受保护内容</div>
  </Watermark>
  <Watermark image="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='64'%3E%3Ctext x='8' y='36' fill='%23999'%3EMegane UI%3C/text%3E%3C/svg%3E" content="Megane UI">
    <div style="height: 120px; padding: 20px">图片水印</div>
  </Watermark>
</template>
