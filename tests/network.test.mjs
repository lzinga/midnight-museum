import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'

// Run the actual inline codec without starting the renderer or making network calls.
const page=readFileSync(new URL('../index.html',import.meta.url),'utf8')
const functions=(from,to)=>page.slice(page.indexOf(from),page.indexOf(to,page.indexOf(from)))
function room(){
 const ctx={performance:{now:()=>100},channel:null,guests:[],paired:false,screenMode:'room',
  transmit(conn,data){
   if(conn.blocked)return false
   conn.queue.push(structuredClone(data))
   return true
  }}
 runInNewContext(functions('let joinNumber=','function phoneStart(')+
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
