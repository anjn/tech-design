import {readdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
const forbidden=[
 /font-size\s*:\s*calc\([^;{}]*var\(--spacing\)/,
 /--(?:v[0-9]+|space[\w-]*|font[\w-]*|radius[\w-]*|color[\w-]*)\s*:\s*(?:#[\da-f]{3,8}\b|\d+(?:\.\d+)?(?:px|rem)\b)/i,
 /(?:^|[;{\s])(?:padding|margin|gap|border-radius|font-size)(?:-inline|-block|-left|-top|-right|-bottom)?\s*:[^;{}]*?\b\d+(?:\.\d+)?(?:px|rem)\b/,
 /(?:^|[\s'":])(?:p[trblxy]?|m[trblxy]?|gap(?:-[xy])?)-\d+\.\d+\b/,
 /(?:^|[\s'":])(?:bg|text|border|ring|fill|stroke|outline|accent|from|to)-(?:red|slate|gray|zinc|neutral|stone|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d+)?\b/,
 /\b(?:text|bg|font|rounded|gap(?:-[xy])?|[mp][xytrbl]?|border|fill|stroke)-\[/,
 /\b(?:font-(?:bold|medium|light|black|extrabold)|text-(?:xs|[3-9]xl)|rounded-(?:sm|lg|xl|2xl|3xl))\b/,
 /(?:^|[\s'":;])#[\da-f]{3,8}\b/i,
 /(?:font-size|border-radius|padding|margin|gap)\s*:\s*\d+(?:\.\d+)?(?:px|rem)\b/
]
for(const file of readdirSync('src',{recursive:true})){
  if(!/\.(vue|ts|css)$/.test(file)||/styles[\\/](theme|tailwind)\.css$/.test(file))continue
  readFileSync(join('src',file),'utf8').split('\n').forEach((line,i)=>{
    if(forbidden.some(re=>re.test(line))){
      console.error(file+':'+(i+1)+' 共通トークンを使用してください '+line.trim().slice(0,130))
      process.exitCode=1
    }
  })
}
