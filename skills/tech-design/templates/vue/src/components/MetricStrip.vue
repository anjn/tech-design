<script setup lang="ts">
defineProps<{title:string;items:readonly {label:string;value:string|number;unit?:string}[]}>()
import UiMetric from './UiMetric.vue'
</script>
<template>
  <section class="flex min-h-20 items-center rounded-md bg-wash px-4">
    <h2 class="flex items-center px-4">{{title}}<slot/></h2>
    <UiMetric v-for="item in items" :key="item.label" v-bind="item" class="flex-1 border-l border-rule"/>
  </section>
</template>
