<script setup lang="ts">
defineProps<{variant?:'primary'|'quiet'|'danger';iconOnly?:boolean}>()
</script>
<template>
  <button type="button" class="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md transition-colors disabled:opacity-50"
    :class="[iconOnly?'size-10':'px-4',variant==='primary'?'bg-accent text-paper enabled:hover:bg-accent-hover enabled:hover:text-paper':
    variant==='quiet'?'text-muted':variant==='danger'?'text-error-text border border-rule enabled:hover:bg-error-soft enabled:hover:text-error-text':'border border-rule']">
    <slot/>
  </button>
</template>
