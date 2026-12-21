<script setup lang="ts">
import { useId } from 'vue'
const id=useId()
const value=defineModel<number>({required:true})
defineProps<{label:string;min:number;max:number;step?:number;unit:string;inline?:boolean}>()
defineEmits<{commit:[value:number]}>()
</script>
<template>
  <div class="grid min-w-0 items-center gap-x-4" :class="inline?'grid-cols-[1fr_auto]':'grid-cols-[auto_1fr]'">
    <label :for="id" :class="inline?'sr-only':'font-semibold'">{{label}}</label>
    <output :for="id" class="min-w-20 justify-self-end whitespace-nowrap text-right">{{value.toLocaleString('ja-JP')}} <small>{{unit}}</small></output>
    <input :id="id" v-model.number="value" type="range" :min :max :step="step??1" :aria-valuetext="value+' '+unit"
      class="h-10 w-full min-w-0 cursor-pointer accent-accent" :class="inline?'col-start-1 row-start-1':'col-span-2'" @change="$emit('commit',value)">
  </div>
</template>
