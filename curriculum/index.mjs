import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

const file = name => new URL(name, import.meta.url)
const read = name => readFileSync(file(name),'utf8')
const levels = ['Easy','Medium','Hard']
const times = {DSA:[20,35,55],SQL:[15,25,40]}

// Hard key -> Easy and Medium foundations. DSA uses LeetCode numbers.
// SQL uses immutable 1-based positions in the pinned original, resolved to URL IDs.
const foundations = {
 DSA:{
  30:[242,49],42:[283,167],76:[383,3],995:[1480,560],239:[1299,209],
  154:[704,153],410:[35,875],1095:[704,852],25:[206,143],
  224:[20,150],1944:[20,739],895:[232,155],480:[703,215],
  297:[104,102],968:[104,687],1373:[226,98],1028:[104,199],
  1326:[121,56],827:[733,695],2050:[1971,207],778:[733,994],
  60:[217,78],51:[217,39],37:[217,36,79],282:[20,22,216],
  123:[121,198],1235:[70,435,198],115:[70,300],552:[70,91],
  1611:[191,201],41:[268,189],212:[733,208,79],135:[121,55],
  987:[104,102],220:[217,3],1697:[1971,684],295:[703,215],
  84:[20,739],124:[104,687],23:[21,215]
 },
 SQL:{
  34:[13,2],41:[27,12],45:[11,39],52:[13,49],55:[23,38],
  59:[21,4],66:[21,28,24],70:[25,38],74:[17,24],78:[31,64],
  79:[13,49],82:[13,49],84:[58,28],91:[53,28],97:[23,24],
  99:[50,24],107:[33,19],114:[13,39],116:[13,49],117:[25,90],
  122:[58,73,24],124:[58,104],126:[13,39],130:[93,24],134:[15,60],
  139:[53,87],141:[13,49],147:[58,138],151:[53,87],155:[58,138],
  160:[13,142],165:[53,28],171:[11,39],182:[25,103],186:[11,39],
  192:[53,104],196:[98,158],198:[58,24],204:[131,112],210:[53,87]
 }
}

function parseRow(line){
 const fields = [...(line+',').matchAll(/(?:"((?:[^"]|"")*)"|([^",]*)),/g)]
 assert.equal(fields.map(m=>m[0]).join(''),line+',')
 return fields.map(m=>m[1]?.replaceAll('""','"') ?? m[2])
}

export function importCatalog(){
 const source = name => read('../source-backup/original/'+name)
 const html = source('index.html')
 const embedded = key => JSON.parse(html.split('const '+key+'=')[1].split(/\r?\n/)[0].trim().replace(/;$/,''))
 const {plan,names} = embedded('curriculum')
 const sql = embedded('sqlDays'), level = embedded('level')
 assert.deepEqual([plan.length,sql.length,Object.keys(names).length,Object.keys(level).length],[100,100,212,212])
 const csv = source('plan.csv').trimEnd().replace(/^\uFEFF/,'').split(/\r?\n/).map(parseRow)
 assert.equal(csv.shift().join(','),'Day,Subject,Concept or platform,Question,Level,Practice URL,Extension')
 const catalog = [], ids = {DSA:{},SQL:{}}
 let ordinal = 0
 function add(subject,key,day,concept,title,difficulty,url,extension=''){
  const sourceRow = catalog.length+2
  assert.deepEqual(csv[sourceRow-2],[String(day),subject,concept,title,difficulty,url,extension], 'CSV row '+sourceRow)
  const id = subject==='DSA' ? 'dsa-lc-'+key : 'sql-'+createHash('sha256').update(url).digest('hex').slice(0,24)
  ids[subject][key]=id
  catalog.push({id,subject,sourceDay:day,sourceRow,sourceKey:key,concept,title,difficulty,url,extension,
   minutes:times[subject][levels.indexOf(difficulty)]+(extension?10:0)})
 }
 plan.forEach(({topic,ids},i)=>{
  for(const k of ids) add('DSA',k,i+1,topic,names[k],level[k],'https://leetcode.com/problemset/?search='+k)
  for(const [title,url,difficulty,extension] of sql[i]) add('SQL',++ordinal,i+1,new URL(url).hostname,title,difficulty,url,extension)
 })
 assert.equal(csv.length,catalog.length)
 for(const q of catalog) q.requires=(foundations[q.subject][q.sourceKey]??[]).map(k=>ids[q.subject][k])
 return catalog
}

// A state records prefixes consumed from three stable queues.
// Keep only the cheapest path to each state, breaking ties by iteration order.
const hard = q=>q.difficulty==='Hard'
const sum = rows=>rows.reduce((n,q)=>n+q.minutes,0)
function prepareQueues(catalog){
 const queues=['DSA','SQL'].map(subject=>catalog.filter(q=>q.subject===subject&&!hard(q)))
 const hards=catalog.filter(hard)
 // Reserve prerequisite slots from the last Hard back to the first.
 // Ten possible introductory days, 172 regular tasks per track, six slots of slack.
 for(const queue of queues){
  for(let i=hards.length-1;i>=0;i--){
   const limit=Math.floor((10+i)*172/90)+6
   for(const id of hards[i].requires.slice().reverse()){
    const j=queue.findIndex(q=>q.id===id)
    if(j>=limit) queue.splice(limit-1,0,...queue.splice(j,1))
   }
  }
 }
 return {queues,hards}
}

export function schedule(catalog){
 const {queues,hards}=prepareQueues(catalog)
 const ranks=new Map()
 queues.forEach((queue,i)=>queue.forEach((q,j)=>ranks.set(q.id,[i,j])))
 const target=sum(catalog)/90
 let states=new Map([['0,0,0',{pos:[0,0,0],cost:0}]])
 for(let day=1;day<=90;day++){
  const next=new Map()
  for(const prev of states.values()){
   const [a,b,h]=prev.pos
   for(const take of [0,1]){
    if(h+take<day-10 || h+take>80) continue
    const extra=take?hards[h]:null
    if(extra?.requires.some(id=>{
     const [i,j]=ranks.get(id)
     return prev.pos[i]<=j
    })) continue
    for(const [d,s] of [[2,2],[3,2],[2,3]]){
     const x=a+d-Number(extra?.subject==='DSA'), y=b+s-Number(extra?.subject==='SQL')
     if(x>172||y>172||Math.abs(x-y)>10) continue
     const pos=[x,y,h+take]
     const rows=[...queues[0].slice(a,x),...queues[1].slice(b,y)]
     if(extra) rows.push(extra)
     const minutes=sum(rows)
     if(minutes<90||minutes>155) continue
     const cost=prev.cost+(minutes-target)**2+
      rows.reduce((n,q)=>n+3*(day-q.sourceDay*.9)**2,0)
     const key=pos.join(',')
     if(!next.has(key)||next.get(key).cost>cost)
      next.set(key,{pos,cost,prev,entry:{day,minutes,ids:rows.map(q=>q.id)}})
    }
   }
  }
  states=next
 }
 let state=states.get('172,172,80')
 assert(state,'No feasible schedule')
 const days=[]
 while(state.prev){ days.unshift(state.entry); state=state.prev }
 return days
}

export function validate(catalog,days){
 assert.equal(createHash('sha256').update(JSON.stringify(catalog)).digest('hex'),
  '277b61657373288b9388452840cdeaa8f92940936a2261ac0d64076c6ab3298c')
 assert.equal(catalog.length,424)
 const byId=new Map(catalog.map(q=>[q.id,q]))
 const unique=values=>assert.equal(new Set(values).size,values.length)
 unique(catalog.map(q=>q.id))
 unique(catalog.map(q=>q.title.trim().toLowerCase()+'|'+q.subject))
 unique(catalog.map(q=>new URL(q.url).href))
 for(const q of catalog){
  assert.match(q.url,/^https:\/\/(leetcode\.com|www\.hackerrank\.com|sqlbolt\.com|pgexercises\.com)\//)
  if(q.extension) assert(q.subject==='SQL'&&hard(q))
 }
 assert.equal(catalog.filter(q=>q.extension).length,17)
 assert.equal(days.length,90)
 const seen=new Map()
 for(const [i,{day,minutes,ids}] of days.entries()){
  assert.equal(day,i+1)
  const rows=ids.map(id=>byId.get(id))
  assert([4,5].includes(rows.length)&&rows.every(Boolean))
  assert(rows.filter(hard).length<=1)
  for(const subject of ['DSA','SQL']) assert(rows.filter(q=>q.subject===subject).length>=2)
  assert(minutes===sum(rows)&&minutes>=90&&minutes<=155)
  for(const q of rows){
   assert(!seen.has(q.id))
   if(hard(q)){
    for(const level of levels.slice(0,2))
     assert(q.requires.some(id=>byId.get(id).difficulty===level))
    assert(q.requires.every(id=>seen.get(id)<day&&byId.get(id).subject===q.subject))
   }
   seen.set(q.id,day)
  }
 }
 assert.equal(seen.size,424)
 const ordered=[...seen.keys()].map(id=>byId.get(id))
 for(const subject of ['DSA','SQL']){
  const rows=catalog.filter(q=>q.subject===subject)
  assert.deepEqual(levels.map(l=>rows.filter(q=>q.difficulty===l).length),
   subject==='DSA'?[60,112,40]:[118,54,40])
  const expected=prepareQueues(catalog).queues[subject==="DSA"?0:1]
  const regular=q=>q.subject===subject&&!hard(q)
  assert.deepEqual(ordered.filter(regular),expected)
 }
 assert.deepEqual(ordered.filter(hard),catalog.filter(hard))
}

export function movement(catalog,days){
 const byId=new Map(catalog.map(q=>[q.id,q]))
 const ordered=days.flatMap(d=>d.ids.map(id=>byId.get(id)))
 const dayOf=id=>days.find(d=>d.ids.includes(id)).day
 const report=[]
 for(const subject of ['DSA','SQL']){
  const before=catalog.filter(q=>q.subject===subject)
  const after=ordered.filter(q=>q.subject===subject)
  after.forEach((q,i)=>{
   const previous=before.indexOf(q)
   const crossed=after.slice(i+1).filter(x=>before.indexOf(x)<previous)
   const reason=hard(q)?'Hard sequence':catalog.some(x=>x.requires.includes(q.id))?'Foundation':'Regular sequence'
   report.push({id:q.id,sourcePosition:previous+1,position:i+1,sourceDay:q.sourceDay,
    day:dayOf(q.id),reason,overtook:crossed.map(x=>x.id)})
  })
 }
 return report
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const catalog=importCatalog(), days=schedule(catalog)
 validate(catalog,days)
 for(const [name,data] of Object.entries({catalog,schedule:days,movement:movement(catalog,days)}))
  writeFileSync(file(name+'.json'),JSON.stringify(data,null,2)+'\n')
 console.log('Validated 424 assignments across 90 active days')
}
