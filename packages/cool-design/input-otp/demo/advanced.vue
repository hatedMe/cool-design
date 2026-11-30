<script setup lang="ts">
import { ref } from 'vue';
import { InputOtp } from '../../index';
const code = ref('');
const finished = ref('');
const digits = (value: string) => /^\d*$/.test(value);
</script>

<template>
  <div class="advanced-demo" style="display: grid; gap: 16px; max-width: 720px">
    <section>
      <h4>四位数字与掩码（只接受数字）</h4>
      <InputOtp
        v-model="code"
        :length="4"
        mask
        inputmode="numeric"
        :validator="digits"
        separator="-"
        @finish="finished = String($event)" />
      <p role="status">当前：{{ code || '未输入' }}；上次完成：{{ finished || '未完成' }}</p>
    </section>
    <section>
      <h4>样式与尺寸</h4>
      <InputOtp v-model="code" :length="4" type="filled" size="large" />
      <InputOtp v-model="code" :length="4" type="underlined" size="small" />
    </section>
    <section>
      <h4>禁用与只读</h4>
      <InputOtp model-value="1234" :length="4" disabled />
      <InputOtp model-value="5678" :length="4" readonly />
    </section>
  </div>
</template>
