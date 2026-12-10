<script setup lang="ts">
import { ref } from 'vue';
import { ColorPicker } from '../../index';
const color = ref('#409eff');
const focused = ref(false);
</script>
<template>
  <ColorPicker v-model="color" :predefine="['#409eff', '#67c23a', '#f56c6c']" @focus="focused = true" @blur="focused = false" />
  <span role="status">{{ focused ? '已聚焦' : '未聚焦' }}</span>
</template>
