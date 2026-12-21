<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {init,type ECharts} from 'echarts/core'
import {use} from 'echarts/core'
import {LineChart} from 'echarts/charts'
import {GridComponent,TooltipComponent,LegendComponent} from 'echarts/components'
import {CanvasRenderer} from 'echarts/renderers'
import {dark,seriesColors} from '../theme'
use([LineChart,GridComponent,TooltipComponent,LegendComponent,CanvasRenderer])
const props=withDefaults(defineProps<{
  label:string; names:readonly string[]; rows:readonly (readonly number[])[]
  windowSeconds?:number;unit?:string;integer?:boolean
}>(),{windowSeconds:30,unit:'件',integer:true})
const host=ref<HTMLDivElement>()
let chart:ECharts|undefined,observer:ResizeObserver
function configure(){
  if(!chart)return
  const css=getComputedStyle(document.documentElement)
  const color=(name:string)=>css.getPropertyValue('--'+name).trim()
  const axis={axisLabel:{color:color('muted'),fontSize:14,hideOverlap:true},
    splitLine:{show:true,lineStyle:{color:color('rule'),width:1}},axisLine:{lineStyle:{color:color('rule')}}}
  chart.setOption({
    animation:false,textStyle:{fontFamily:getComputedStyle(document.body).fontFamily,fontSize:14,color:color('ink')},
    grid:{left:72,right:32,top:20,bottom:84},
    legend:{icon:'rect',itemWidth:28,itemHeight:3,itemGap:24,bottom:16,textStyle:{color:color('ink'),fontSize:14}},
    tooltip:{trigger:'axis',confine:true,backgroundColor:color('paper'),borderColor:color('rule'),textStyle:{color:color('ink')}},
    xAxis:{...axis,type:'value',min:-props.windowSeconds,max:0,axisLabel:{...axis.axisLabel,formatter:(v:number)=>v===0?'現在':v+' 秒'}},
    yAxis:{...axis,type:'value',minInterval:props.integer?1:undefined,axisLabel:{...axis.axisLabel,formatter:'{value} '+props.unit}},
    series:props.names.map((name,i)=>{
      const c=color(seriesColors[i%seriesColors.length].slice(6,-1))
      return {name,type:'line',showSymbol:false,symbol:'none',lineStyle:{type:'solid',width:2.5,color:c},itemStyle:{color:c},emphasis:{focus:'series'}}
    })
  },{replaceMerge:['series']})
  update()
}
function update(){
  if(!chart)return
  const now=props.rows.at(-1)?.[0]??0
  chart.setOption({series:props.names.map((name,i)=>({name,data:props.rows.map(row=>[(row[0]-now)/1000,row[i+1]])}))})
}
watch([dark,()=>props.names,()=>props.windowSeconds,()=>props.unit,()=>props.integer],configure)
watch(()=>props.rows,update,{deep:true})
onMounted(()=>{
  observer=new ResizeObserver(()=>{
    const el=host.value!
    if(!el.clientWidth||!el.clientHeight)return
    if(!chart){chart=init(el);configure()}else chart.resize()
  })
  observer.observe(host.value!)
})
onBeforeUnmount(()=>{observer.disconnect();chart?.dispose()})
</script>
<template><div ref="host" role="img" :aria-label="label" class="min-h-0 min-w-0"/></template>
