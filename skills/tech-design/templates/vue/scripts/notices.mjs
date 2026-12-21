import {readFileSync,writeFileSync} from 'node:fs'
const notices=['vue/LICENSE','@lucide/vue/LICENSE','echarts/LICENSE','echarts/NOTICE','echarts/licenses/LICENSE-d3','zrender/LICENSE','tslib/LICENSE.txt','tslib/CopyrightNotice.txt','tailwindcss/LICENSE']
const content=notices.map(name=>name+'\n'+readFileSync('node_modules/'+name,'utf8')).join('\n\n')
writeFileSync('dist/NOTICE.txt',content)
