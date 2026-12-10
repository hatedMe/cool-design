<script setup lang="ts">
import { Card, Space } from '../../index';
</script>

<template>
  <Space wrap align="start" :size="20">
    <Card v-for="shadow in ['always', 'hover', 'never'] as const" :key="shadow" :shadow="shadow" style="width: 180px">
      {{ shadow }} 阴影
    </Card>
    <Card style="width: 220px" :body-style="{ padding: '0' }">
      <svg viewBox="0 0 220 100" role="img" aria-label="山景插画">
        <rect width="220" height="100" fill="#d9ecff" />
        <path d="M0 100 75 20 150 100M100 100 170 35 220 100" fill="#67c23a" />
      </svg>
      <p style="padding: 0 16px">带图片的卡片</p>
    </Card>
  </Space>
</template>
