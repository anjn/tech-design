<script setup lang="ts">
defineProps<{label:string;value:string|number;unit?:string}>()
</script>
<template>
  <div class="flex items-baseline gap-2 whitespace-nowrap px-6">
    <span class="mr-auto">{{label}}</span><strong class="text-2xl leading-normal">{{value}}</strong><small v-if="unit">{{unit}}</small>
  </div>
</template>
