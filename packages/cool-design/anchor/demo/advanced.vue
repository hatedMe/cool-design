<script setup lang="ts">
import { ref } from 'vue';
import { Affix, Anchor, AnchorLink } from '../../index';
const current = ref('');
</script>
<template>
  <div>
    <p role="status">当前锚点：{{ current || '尚未选择' }}</p>
    <div
      id="anchor-demo-container"
      style="height: 260px; overflow: auto; position: relative; border: 1px solid #dcdfe6">
      <Affix target="#anchor-demo-container" :offset="0">
        <Anchor
          container="#anchor-demo-container"
          direction="horizontal"
          type="underline"
          :offset="50"
          :duration="0"
          @change="current = $event"
          @click="($event: MouseEvent) => $event.preventDefault()">
          <AnchorLink href="#anchor-demo-intro" title="介绍" />
          <AnchorLink href="#anchor-demo-usage" title="用法" />
          <AnchorLink href="#anchor-demo-api" title="API" />
        </Anchor>
      </Affix>
      <section
        v-for="item in ['intro', 'usage', 'api']"
        :id="`anchor-demo-${item}`"
        :key="item"
        style="height: 230px; padding: 24px">
        {{ item }}
      </section>
    </div>
  </div>
</template>
