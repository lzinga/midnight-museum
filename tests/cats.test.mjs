import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

function lobby(){
 return runInNewContext(readFileSync(new URL('../src/cats.js',import.meta.url),'utf8')+
  '\n;({cats,seats,pickCat,syncCats})')
}
test('every cat has a unique ID and a portrait for phones without WebGL',()=>{
 const {cats}=lobby()
 assert.equal(new Set(cats.map(c=>c.id)).size,cats.length)
 for(const {id} of cats)assert.ok(existsSync(new URL('../assets/cats/'+id+'.png',import.meta.url)),id)
})
test('the TV protects other players, including a controller or a reconnecting phone',()=>{
 const {cats,seats,pickCat}=lobby()
 const active=[true,true,true]
 const i=cats.findIndex(c=>c.id==='bluebell')
 assert.ok(pickCat(0,i,active))
 assert.equal(seats[i],0)
 assert.equal(pickCat(1,i,active),false)
 assert.equal(pickCat(0,2,active),false)
 for(const id of [-1,1.5,cats.length,'7',null])assert.equal(pickCat(1,id,active),false)
 assert.equal(seats[0],i)
 assert.equal(new Set(seats).size,8)
})
test('adding a ninth portrait leaves eight seats and syncs to a returning phone',()=>{
 const tv=lobby(),phone=lobby()
 for(const {cats} of [tv,phone])cats.push({...cats[0],id:'extra'})
 assert.ok(tv.pickCat(2,8,[]))
 assert.ok(phone.syncCats(tv.seats))
 assert.equal(phone.syncCats(Array(8).fill(0)),false)
 assert.equal(phone.syncCats([8]),false)
 assert.deepEqual([...phone.seats],[0,1,8,3,4,5,6,7])
})
