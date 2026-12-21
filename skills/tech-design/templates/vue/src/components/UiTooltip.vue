<script setup lang="ts">
import {nextTick,ref,useId,onMounted,onUnmounted} from 'vue'
import {Info} from '@lucide/vue'
import UiButton from './UiButton.vue'
defineProps<{label:string;rows:readonly (readonly [string,string])[]}>()
const id=useId(),root=ref<HTMLElement>(),box=ref<HTMLElement>(),visible=ref(false)
const position=ref({left:'0px',top:'0px'})
let timer:number
function close(){clearTimeout(timer);visible.value=false}
async function open(){
  clearTimeout(timer)
  visible.value=true
  await nextTick()
  if(!root.value||!box.value)return
  const b=root.value.getBoundingClientRect(),{offsetWidth:w,offsetHeight:h}=box.value
  const x=Math.max(12,Math.min(b.left,innerWidth-w-12))
  const y=b.top>h+12?b.top-h:Math.min(b.bottom,innerHeight-h-12)
  position.value={left:x+'px',top:Math.max(12,y)+'px'}
}
function leave(){timer=window.setTimeout(close,150)}
function outside(e:Event){
  const el=e.target as Node
  if(!root.value?.contains(el)&&!box.value?.contains(el))close()
}
function escape(e:KeyboardEvent){if(e.key==='Escape')close()}
onMounted(()=>{
  document.addEventListener('pointerdown',outside)
  document.addEventListener('keydown',escape)
  window.addEventListener('resize',close)
  window.addEventListener('scroll',close,true)
})
onUnmounted(()=>{
  clearTimeout(timer)
  document.removeEventListener('pointerdown',outside)
  document.removeEventListener('keydown',escape)
  window.removeEventListener('resize',close)
  window.removeEventListener('scroll',close,true)
})
</script>
<template>
  <span ref="root" class="inline-flex align-middle" @mouseenter="open" @mouseleave="leave">
    <UiButton variant="quiet" icon-only :aria-label="label" :aria-describedby="id" @focus="open" @click="open" @blur="close"><Info aria-hidden="true"/></UiButton>
  </span>
  <Teleport to="body">
    <div v-show="visible" :id role="tooltip" ref="box" :style="position" @mouseenter="open" @mouseleave="leave"
      class="fixed z-50 w-max max-w-[min(95vw,560px)] rounded-md border border-rule bg-paper p-4 text-sm text-ink shadow-md">
      <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2">
        <template v-for="[key,value] in rows" :key="key"><dt class="font-semibold text-accent-text">{{key}}</dt><dd>{{value}}</dd></template>
      </dl>
    </div>
  </Teleport>
</template>
