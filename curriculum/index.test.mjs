import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

import {schedule,validate,movement} from './index.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url))
const catalog=JSON.parse(read('catalog.json')), days=JSON.parse(read('schedule.json'))
const ordered=days.flatMap(d=>d.ids.map(id=>catalog.find(q=>q.id===id)))

test('committed snapshot and extensions',()=>{
 validate(catalog,days)
 assert.deepEqual(ordered.map(q=>q.id).sort(),catalog.map(q=>q.id).sort())
 assert.equal(new Set(ordered.map(q=>q.url)).size,424)
 assert.deepEqual(catalog.filter(q=>q.extension).map(q=>q.sourceKey),
  [34,41,52,59,70,78,79,84,97,114,117,122,126,134,147,160,196])
})

test('outputs match byte for byte and a second build repeats',()=>{
 assert.deepEqual(schedule(catalog),days)
 for(const [name,data] of Object.entries({catalog,schedule:days,movement:movement(catalog,days)}))
  assert.equal(read(name+'.json').toString(),JSON.stringify(data,null,2)+'\n')
})

test('only documented foundations may pass regular questions',()=>{
 const promoted={
  DSA:[49,167,3,560,209,704,153,35,875,852,206,143,20,150,739,232,155,703,215,
   104,102,687,226,98,56,733,695,207,78,39,79,216,201,189],
  SQL:[39,49]
 }
 for(const subject of ['DSA','SQL']){
  const regular=q=>q.subject===subject&&q.difficulty!=='Hard'
  const rows=ordered.filter(regular)
  const overtakers=rows.filter((q,i)=>rows.slice(i+1).some(x=>x.sourceRow<q.sourceRow))
  assert.deepEqual(overtakers.map(q=>q.sourceKey),promoted[subject])
  for(const q of overtakers) assert(catalog.some(x=>x.requires.includes(q.id)))
 }
 const hard=q=>q.difficulty==='Hard'
 assert.deepEqual(ordered.filter(hard),catalog.filter(hard))
})

test('active days, prior foundations, time boxes and hard cap',()=>{
 const done=new Set()
 assert.equal(days.length,90)
 for(const d of days){
  const rows=d.ids.map(id=>catalog.find(q=>q.id===id))
  const hard=rows.filter(q=>q.difficulty==='Hard')
  assert(hard.length<=1)
  for(const q of hard){
   assert(q.requires.every(id=>done.has(id)))
   const levels=q.requires.map(id=>catalog.find(x=>x.id===id).difficulty)
   assert(levels.includes('Easy')&&levels.includes('Medium'))
  }
  assert(d.minutes>=90&&d.minutes<=155)
  for(const q of rows) done.add(q.id)
 }
 assert.equal(done.size,424)
 assert.equal(days.filter(d=>d.ids.length===5).length,64)
 assert.equal(days.reduce((sum,d)=>sum+d.minutes,0),12210)
})

test('reject omissions, duplicates, stale totals, changed extensions and reordering',()=>{
 for(const mutate of [
  d=>d.pop(),d=>d[0].ids.pop(),d=>d[0].ids[0]=d[0].ids[1],
  d=>d[0].minutes++,d=>d[0].ids.reverse()
 ]){
  const copy=structuredClone(days)
  mutate(copy)
  assert.throws(()=>validate(catalog,copy))
 }
 const copy=structuredClone(catalog)
 copy.find(q=>q.extension).extension=''
 assert.throws(()=>validate(copy,days))
})
