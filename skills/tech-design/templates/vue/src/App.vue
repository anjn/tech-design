<script setup lang="ts">
import {ref} from 'vue'
import {Info} from '@lucide/vue'
import {DemoHeader,UiButton,UiDialog,UiTooltip,UiSegmented,UiSlider,MetricStrip,TimeSeriesChart,UiTabs} from './components'
const open=ref(false),rate=ref(20),mode=ref('標準')
const names=['入力','出力']
const rows=Array.from({length:31},(_,i)=>[i*1000,30+Math.round(Math.sin(i/3)*8),20+Math.round(Math.sin(i/4)*6)])
</script>
<template>
  <main class="mx-auto grid max-w-screen-xl gap-6 px-6">
    <DemoHeader title="部品プレビュー">
      <UiButton variant="quiet" @click="open=true"><Info/>計算モデル</UiButton>
    </DemoHeader>
    <div class="flex items-center gap-8">
      <UiSegmented v-model="mode" label="設定" :options="['標準','詳細']"/>
      <UiSlider v-model="rate" class="w-80" label="到着率" unit="件/秒" :min="1" :max="100"/>
      <UiButton variant="primary" @click="rate=20">初期値に戻す</UiButton>
    </div>
    <MetricStrip title="設定" :items="[{label:'到着率',value:rate,unit:'件/秒'},{label:'表示',value:mode}]">
      <UiTooltip label="設定の説明" :rows="[['到着率','1秒あたりの要求数'],['表示','表示する項目の種類']]"/>
    </MetricStrip>
    <UiTabs label="サンプル" :tabs="['推移','概要']">
      <template #panel0><TimeSeriesChart class="h-80" label="入出力の推移" :names :rows/></template>
      <template #panel1>入出力のサンプルデータ</template>
    </UiTabs>
    <UiDialog v-model="open" title="計算モデル"><p>グラフは固定のサンプル値です。</p></UiDialog>
  </main>
</template>
