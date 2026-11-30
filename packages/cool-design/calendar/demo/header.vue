<script setup lang="ts">
import { ref } from 'vue';
import { Button, Calendar, Space, type CalendarInstance } from '../../index';

const calendar = ref<CalendarInstance>();
const date = ref(new Date());
</script>

<template>
  <Calendar ref="calendar" v-model="date">
    <template #header="{ date: title }">
      <Space wrap>
        <strong>{{ title }}</strong>
        <Button size="small" @click="calendar?.selectDate('prev-month')">上个月</Button>
        <Button size="small" @click="calendar?.selectDate('today')">今天</Button>
        <Button size="small" @click="calendar?.selectDate('next-month')">下个月</Button>
      </Space>
    </template>
  </Calendar>
</template>
