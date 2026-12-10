<script setup lang="ts">
import { Image } from '../../index';
const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120"><rect width="240" height="120" fill="#409eff"/><circle cx="120" cy="60" r="45" fill="#fff"/></svg>')}`;
const fits = ['fill', 'contain', 'cover', 'none', 'scale-down'] as const;
</script>
<template>
  <div>
    <h4>图片适应方式</h4>
    <div style="display: flex; flex-wrap: wrap; gap: 16px">
      <figure v-for="fit in fits" :key="fit" style="margin: 0">
        <Image :src="src" :fit="fit" :alt="fit" style="width: 120px; height: 120px; background: #eee" />
        <figcaption>{{ fit }}</figcaption>
      </figure>
    </div>
    <h4>加载失败</h4>
    <Image src="data:image/png;base64,invalid" style="width: 180px; height: 100px">
      <template #placeholder>加载图片中…</template>
      <template #error>图片无法加载，请检查地址。</template>
    </Image>
    <h4>滚动容器懒加载</h4>
    <div id="image-demo-scroll" style="height: 220px; overflow: auto">
      <p style="height: 230px">向下滚动加载图片</p>
      <Image
        v-for="n in 3"
        :key="n"
        :src="src"
        lazy
        scroll-container="#image-demo-scroll"
        :alt="`懒加载图片 ${n}`"
        style="display: block; width: 240px; height: 120px; margin-bottom: 20px">
        <template #placeholder>等待加载…</template>
      </Image>
    </div>
  </div>
</template>
