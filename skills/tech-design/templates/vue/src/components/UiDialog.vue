<script setup lang="ts">
import {ref,useId,watch,onMounted} from 'vue'
import {X} from '@lucide/vue'
import UiButton from './UiButton.vue'
defineProps<{title:string}>()
const opened=defineModel<boolean>({default:false})
const id=useId(),dialog=ref<HTMLDialogElement>()
let started:boolean=false
function outside(e:PointerEvent){
  const el=dialog.value!
  const r=el.getBoundingClientRect()
  return e.target===el&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)
}
function press(e:PointerEvent){started=outside(e)}
function cancel(){started=false}
function release(e:PointerEvent){
  if(started&&outside(e))opened.value=false
  started=false
}
function sync(){
  const el=dialog.value
  if(!el||opened.value===el.open)return
  if(opened.value)el.showModal()
  else el.close()
}
watch(opened,sync)
onMounted(sync)
</script>
<template>
  <dialog ref="dialog" :aria-labelledby="id" class="max-h-[85vh] w-[min(95vw,600px)] rounded-md border border-rule bg-paper p-6 text-ink backdrop:bg-ink/40"
    @close="opened=false" @pointerdown="press" @pointerup="release" @pointercancel="cancel">
    <UiButton icon-only variant="quiet" aria-label="閉じる" class="absolute top-3 right-3" @click="opened=false"><X aria-hidden="true"/></UiButton>
    <h2 :id class="pr-12">{{title}}</h2><div class="mt-4 space-y-3"><slot/></div>
  </dialog>
</template>
