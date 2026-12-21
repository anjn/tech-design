<script setup lang="ts">
import {useId} from 'vue'
const value=defineModel<string>({required:true})
const name=useId()
defineProps<{label:string;options:readonly string[]}>()
</script>
<template>
  <div role="radiogroup" :aria-label="label" class="inline-flex rounded-md border border-rule">
    <label v-for="option in options" :key="option" class="relative cursor-pointer">
      <input v-model="value" type="radio" :name :value="option" class="peer sr-only">
      <span class="flex min-h-10 items-center whitespace-nowrap rounded-md px-4 hover:bg-wash peer-checked:bg-accent-soft peer-checked:text-accent-text peer-checked:ring peer-checked:ring-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent">{{option}}</span>
    </label>
  </div>
</template>
