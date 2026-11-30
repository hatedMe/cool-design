<script setup lang="ts">
import { ref } from 'vue';
import { Menu, MenuItem, SubMenu, Space, Switch } from '../../index';

const active = ref('home');
const ellipsis = ref(true);
const selected = ref('home');
</script>

<template>
  <Space direction="vertical" align="stretch" :size="16">
    <Switch v-model="ellipsis">折叠溢出的菜单</Switch>
    <Menu
      v-model="active"
      mode="horizontal"
      :ellipsis="ellipsis"
      ellipsis-icon="icon-more"
      :popper-offset="16"
      menu-trigger="click"
      @select="selected = $event">
      <MenuItem index="home">首页</MenuItem>
      <MenuItem index="products" style="margin-left: auto">产品中心</MenuItem>
      <SubMenu index="settings">
        <template #title>设置</template>
        <MenuItem index="account">账户管理</MenuItem>
        <MenuItem index="security">安全设置</MenuItem>
      </SubMenu>
      <MenuItem v-for="n in 6" :key="n" :index="`more-${n}`">导航 {{ n }}</MenuItem>
    </Menu>
    <output aria-live="polite">当前导航：{{ selected }}</output>
  </Space>
</template>
