<script setup lang="ts">
import { ref } from 'vue';
import { Carousel, CarouselItem } from '../../index';
const current = ref(1);
const contentIndex = ref(0);
const heights = [130, 160, 190];
</script>
<template>
  <div class="carousel-modes">
    <h4>卡片、外置指示器、始终显示箭头</h4>
    <Carousel
      type="card"
      height="150px"
      indicator-position="outside"
      arrow="always"
      :autoplay="false"
      @change="current = $event + 1">
      <CarouselItem v-for="n in 4" :key="n">
        <div class="slide">卡片 {{ n }}</div>
      </CarouselItem>
    </Carousel>
    <p role="status">当前卡片：{{ current }}</p>
    <h4>垂直、点击指示器、隐藏箭头</h4>
    <Carousel direction="vertical" height="150px" trigger="click" arrow="never" :autoplay="false">
      <CarouselItem v-for="n in 3" :key="n">
        <div class="slide">垂直 {{ n }}</div>
      </CarouselItem>
    </Carousel>
    <h4>按内容高度调整、动感过渡、隐藏指示器</h4>
    <Carousel
      :height="`${heights[contentIndex]}px`"
      motion-blur
      indicator-position="none"
      arrow="always"
      :autoplay="false"
      @change="contentIndex = $event">
      <CarouselItem v-for="n in 3" :key="n">
        <div class="slide" :style="{ height: `${100 + n * 30}px` }">内容 {{ n }}</div>
      </CarouselItem>
    </Carousel>
  </div>
</template>
<style scoped>
.slide {
  height: 100%;
  display: grid;
  place-items: center;
  background: #d9ecff;
  color: #303133;
}
</style>
