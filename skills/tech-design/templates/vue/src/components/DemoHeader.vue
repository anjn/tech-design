<script setup lang="ts">
import { Sun, Moon } from '@lucide/vue'
import { dark,applyTheme } from '../theme'
import UiButton from './UiButton.vue'
defineProps<{title:string}>()
</script>
<template>
  <header class="flex min-h-20 items-center justify-between gap-6 border-b border-rule">
    <h1>{{ title }}</h1>
    <div class="flex items-center gap-3"><slot/>
      <UiButton icon-only variant="quiet" :aria-label="dark?'ライトテーマに切替':'ダークテーマに切替'" @click="applyTheme(!dark)">
        <Moon v-if="dark" aria-hidden="true"/><Sun v-else aria-hidden="true"/>
      </UiButton>
    </div>
  </header>
</template>
