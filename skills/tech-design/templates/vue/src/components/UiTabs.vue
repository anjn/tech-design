<script setup lang="ts">
import {useId,nextTick} from 'vue'
const props=defineProps<{label:string;tabs:readonly string[]}>()
const selected=defineModel<number>({default:0})
const id=useId()
function move(e:KeyboardEvent){
  const n=props.tabs.length,i=selected.value
  const to:Record<string,number>={Home:0,End:n-1,ArrowRight:(i+1)%n,ArrowLeft:(i+n-1)%n}
  if(!Object.hasOwn(to,e.key))return
  e.preventDefault()
  selected.value=to[e.key]
  nextTick(()=>document.getElementById(id+'t'+selected.value)?.focus())
}
</script>
<template>
  <section class="flex min-h-0 flex-col">
    <div role="tablist" :aria-label="label" class="shrink-0" @keydown="move">
      <button v-for="(tab,i) in tabs" :id="id+'t'+i" :key="tab" type="button" role="tab" class="min-h-12 px-2 aria-selected:font-semibold"
        :aria-selected="i===selected" :aria-controls="id+'p'+i" :tabindex="i===selected?0:-1" @click="selected=i">{{tab}}</button>
    </div>
    <div v-for="(tab,i) in tabs" :id="id+'p'+i" :key="tab" role="tabpanel" :aria-labelledby="id+'t'+i" :hidden="selected!==i" tabindex="0" class="min-h-0 flex-1">
      <slot :name="'panel'+i"/>
    </div>
  </section>
</template>
