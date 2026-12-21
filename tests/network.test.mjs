import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'

// Run the actual inline codec without starting the renderer or making network calls.
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const functions=(from,to)=>page.slice(page.indexOf(from),page.indexOf(to,page.indexOf(from)))
function room(){
 const ctx={performance:{now:()=>100},channel:null,pads:[],guests:[],paired:false,screenMode:'room',
  transmit(conn,data){
   if(conn.blocked)return false
   conn.queue.push(structuredClone(data))
   return true
  }}
 runInNewContext(functions('const hasKeepers=', 'const holds=')+functions('let joinNumber=','function phoneStart(')+
  functions('const wireVersion=','// Smooth remote poses'),ctx)
 return ctx
}
const link=()=>({open:true,metadata:{v:2},queue:[]})
function snapshot(){
 return {seed:7,mode:'play',time:180,charge:0,lit:false,flash:0,strike:167,
  ghost:{x:300,y:500,a:0,d:0,b:0},
  seals:Array.from({length:5},()=>({owner:0,v:0})),
  keepers:Array.from({length:8},()=>({x:210,y:200,a:0,stun:0}))}
}
test('skipped sends, missing deltas and phase changes',()=>{
 const r=room(),tx=link(),rx=link(),game=snapshot()
 const send=()=>{r.publish(tx,game);return tx.queue.shift()}
 const initial=send()
 r.decodeFrame(rx,initial)
 tx.blocked=true;game.time=179
 assert.equal(send(),undefined)
 tx.blocked=false;game.keepers[7].active=true
 const delta=send()
 assert.equal(delta.seq,2)
 assert.ok(JSON.stringify(delta).length<JSON.stringify(initial).length/3)
 const updated=r.decodeFrame(rx,delta)
 assert.equal(updated.state.time,179)
 assert.equal(updated.state.keepers[7].active,true)
 game.ghost.x=375;send()
 game.charge=1
 assert.equal(r.decodeFrame(rx,send()),null)
 assert.equal(rx.queue[0].sync,1)
 r.networkMessage(tx,rx.queue.shift())
 assert.equal(r.decodeFrame(rx,send()).state.ghost.x,375)
 assert.equal(r.decodeFrame(rx,delta),null)
 game.mode='pause'
 assert.equal(send().state.mode,'pause')
})
test('keeper phone gets start permission only in join order and only in lobby',()=>{
 const r=room(),tx=link(),rx=link(),ghost=link()
 r.guests=[{conn:tx}];r.joinOrder(tx)
 const pad={seed:7,slot:1,stunned:false,phase:'lobby',a:0,x:0,y:0,time:180,flash:0,owners:[0,0,0,0,0]}
 const update=()=>{r.publish(tx,pad,true);return r.decodeFrame(rx,tx.queue.shift())}
 assert.equal(update().start,1)
 r.channel=ghost;r.joinOrder(ghost);r.paired=true
 assert.equal(update().start,2)
 pad.phase='play';pad.flash=.72;pad.x=420
 assert.equal(update().start,undefined)
 pad.x=422
 const frame=update()
 assert.equal(frame.flash,.72)
 assert.equal(frame.x,422)
 assert.ok(!('ghost' in frame))
 tx.open=false
 assert.equal(r.firstPhone(),ghost)
})
test('each channel slows and recovers independently',()=>{
 const r=room(),a=link(),b=link()
 r.linkState(a).slowUntil=3000
 assert.equal(r.quality(a,100),2)
 assert.equal(r.quality(b,100),0)
 assert.equal(r.quality(a,3001),0)
 r.linkState(b).rtt=150
 assert.equal(r.quality(b,3001),1)
})
test('hosting and a ghost alone never supply a keeper',()=>{
 const r=room()
 r.paired=true
 assert.equal(r.ready(),false)
 r.pads=[0]
 assert.equal(r.ready(),true)
 r.pads=[null];r.guests=[{conn:link()}]
 assert.equal(r.ready(),true)
})
test('keeper deltas hide the ghost outside reveals and behind walls',()=>{
 const r=room(),tx=link(),rx=link(),s=snapshot()
 r.dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 r.ray=(_,a,d)=>d
 runInNewContext(functions('function lampPulse','function flashLevel')+functions('function visibleGhost','function notifySlot'),r)
 s.keepers[0].active=true
 const pad={slot:0,phase:'play',seed:7,stunned:false,x:210,y:200,a:0,time:180,flash:0,owners:[0,0,0,0,0]}
 function update(){
  r.publish(tx,{...pad,scene:r.keeperScene(s,0)},true)
  const data=r.decodeFrame(rx,tx.queue.shift())
  const copy=snapshot()
  r.unpackState(copy,data.scene)
  return copy.ghost.x
 }
 assert.equal(update(),0)
 s.flash=.69
 assert.ok(r.visibleGhost(s)>.3&&r.visibleGhost(s)<.5)
 assert.equal(update(),300)
 r.ray=()=>20
 assert.equal(update(),0)
 r.ray=(_,a,d)=>d
 s.flash=0;s.mist=.6
 assert.equal(update(),300)
 s.mist=0
 assert.equal(update(),0)
})
test('manor seeds have nine connected rooms and clear tracks',()=>{
 const r={T:Math.PI*2}
 runInNewContext(functions('const N=13,M=9','function ride(dt)')+
  'this.layout=seed=>({seals:generate(seed),paths,rails,chambers,walls})',r)
 for(let seed=0;seed<100;seed++){
  const {paths,seals,rails,chambers,walls}=r.layout(seed)
  assert.equal(seals.length,5)
  assert.equal(chambers.length,9)
  const seen=new Set([0])
  for(const cell of seen)for(const edge of paths[cell])seen.add(edge.to)
  assert.equal(seen.size,117)
  assert.equal(rails.length,7)
  for(const {a,b} of rails){
   assert.ok(walls.every(([x,y,w,h])=>b.x+64<=x||a.x-64>=x+w||b.y+64<=y||a.y-64>=y+h))
  }
 }
})
