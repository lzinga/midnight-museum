const $=id=>document.getElementById(id),T=Math.PI*2
const W=3120,H=2160,VW=1920,VH=1080,tilt=.80
const lime='#ffca5a',violet='#80ead8',sun=lime,mint='#76fbff'
// Coordinates on the painted 768 × 512 plan. Third value is path half-width.
// Node zero is the keeper plaza. Shuttles follow numbered paths in both directions.
const parks=[
 {name:'Wild Waves',place:'Federal Way',image:'waves',den:16,goals:[9,34,20,23,32],
 nodes:[
 [141,446,33],[47,437],[16,388,15],[17,318,15],[61,255],[170,252,16],[301,245,24],[309,196,20],[263,145,20],[144,135,15],
 [40,128,17],[23,85,15],[55,42,15],[14,172,14],[16,224,16],[378,162,24],[422,111,24],[435,48,20],[493,206,21],[475,252,21],
 [387,277,16],[303,299,18],[267,345,15],[268,429,19],[390,476,17],[519,433,21],[534,361,17],[452,293,16],[625,271,16],[728,268,19],
 [757,347,12],[744,422,14],[679,470,17],[608,465,17],[578,147,16],[705,141,16],[745,91,14],[720,38,15],[750,152,13],[755,232,12],
 [346,123,20],[138,385,19],[217,447,20],[523,151,19],[394,29,16]],
 lines:[[0,1,2,3,4,5,6,7,8,9,10,11,12],[10,13,14,4],[8,40,16,17,44],[40,15,7],[15,16,43,18,15],[6,20,19,18],[6,21,22,23,42,0,41],[21,20,27,26,25,24,23],[27,19,28,29,30,31,32,33,25],[43,34,35,36,37],[35,38,39,29]],
 rides:[[4,5,6,7,8],[18,19,28,29],[23,24,25,26]],
 lights:[[340,194],[429,193],[346,239],[425,239],[50,27],[179,111],[510,299],[246,324],[708,303],[97,475],[470,433],[216,222]]},
 {name:'Seattle Waterfront',place:'Elliott Bay',image:'seattle',den:14,goals:[6,9,33,26,30],
 nodes:[
 [319,418,27],[222,489],[281,445],[247,365,14],[334,359,24],[332,293,26],[193,292,18],[86,289,20],[47,248,22],[93,177,23],
 [36,140,17],[24,92,18],[63,41,16],[181,161,17],[216,114,18],[205,69,16],[164,30,15],[300,168,22],[295,241,18],[383,141,17],
 [458,116,22],[451,54,19],[490,19,16],[507,178,22],[506,248,23],[531,283,20],[625,133,18],[717,106,17],[599,309,22],[577,365,22],
 [543,427,25],[420,422,19],[658,486,22],[392,279,19],[389,35,15],[600,469,19],[365,419,21],[452,154,17]],
 lines:[[1,2,0,4,5,6,7,8,9,10,11,12],[2,3],[9,13,14,15,16],[13,17,18,5],[14,17,19,37,20,21,22],[34,21],[37,23,24,25,33,5],[23,26,27],[25,28,29,30,31,36,0],[30,35,32]],
 rides:[[7,6,5,4],[14,17,19,37,20],[28,29,30,31]],
 lights:[[178,305],[336,209],[350,166],[480,250],[445,451],[630,312],[340,438],[66,157],[516,16],[126,191]]},
 {name:'Rainier After Dark',place:'Mount Rainier',image:'rainier',den:15,goals:[5,11,20,25,32],
 nodes:[
 [385,393,32],[384,469,29],[252,401,18],[187,383,15],[151,313,18],[80,317,17],[32,300,15],[13,225,13],[37,161,15],[82,139,14],
 [182,129,14],[224,101,15],[222,52,14],[246,135,16],[304,178,19],[385,151,16],[483,156,16],[545,109,16],[541,55,16],[564,139,14],
 [625,165,17],[716,151,15],[753,112,11],[755,197,12],[750,265,14],[706,307,15],[603,310,15],[544,284,21],[538,218,17],[287,219,17],
 [285,282,19],[211,298,15],[384,312,18],[466,309,16],[388,367,23],[490,397,18],[532,446,15],[535,485,14],[659,489,14],[731,465,14],
 [749,403,13],[735,345,14],[243,481,14],[154,491,14],[53,471,14],[17,421,14],[23,368,14],[258,445,15],[589,334,13],[502,365,13]],
 lines:[[0,1,42,43,44,45,46,5,4,3,2,0],[2,47,42],[5,6,7,8,9,10,11,12],[11,13,14,15,16,17,18],[14,29,30,31,4],[30,32,34,0],[32,33,27,28,16],[17,19,20,21,22],[21,23,24,25,26,27],[20,28],[25,41,40,39,38,37,1],[37,36,35,0],[26,48,49,35]],
 rides:[[4,31,30,29,14],[16,28,27,26],[35,36,37,38]],
 lights:[[150,256],[208,257],[255,236],[313,237],[509,239],[572,239],[343,450],[424,450],[195,172],[663,280],[664,412]]}
]
let selectedMap=0,nodes=[],den,paths=[],chambers=[],rails=[],seedSeen=-1,art=[],overview=false,cam={x:0,y:0,z:0}
const center=i=>({...nodes[i]})
const at=p=>nodes.reduce((best,q,i)=>dist(q,p)<dist(nodes[best],p)?i:best,0)
const cell=8,cols=W/cell,ground=new Uint8Array(cols*H/cell)
const openAt=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&ground[Math.floor(y/cell)*cols+Math.floor(x/cell)]
function generate(seed){
 seedSeen=seed;cam.z=0;overview=false
 const map=parks[seed%parks.length]
 den=map.den
 nodes=map.nodes.map(([x,y,r=19])=>({x:x*W/768,y:y*H/512,r:r*4}))
 chambers=Array.from({length:9},(_,i)=>({x:i%3*W/3,y:Math.floor(i/3)*H/3,w:W/3,h:H/3,window:(i%3+.5)*W/3}))
 art=map.lights.map(([x,y])=>({x:x*W/768,y:y*H/512,type:1}))
 paths=nodes.map(()=>[])
 ground.fill(0)
 // Both movement and beams sample the same union of tapered paths.
 for(const line of map.lines)for(let j=1;j<line.length;j++){
  const i=line[j-1],k=line[j],a=nodes[i],b=nodes[k],dx=b.x-a.x,dy=b.y-a.y
  const door={x:a.x+dx/2,y:a.y+dy/2}
  paths[i].push({to:k,door});paths[k].push({to:i,door})
  const r=Math.max(a.r,b.r)
  for(let y=Math.max(4,4+cell*Math.floor((Math.min(a.y,b.y)-r)/cell));y<Math.min(H,Math.max(a.y,b.y)+r);y+=cell)
   for(let x=Math.max(4,4+cell*Math.floor((Math.min(a.x,b.x)-r)/cell));x<Math.min(W,Math.max(a.x,b.x)+r);x+=cell){
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)))
    if((x-a.x-t*dx)**2+(y-a.y-t*dy)**2<=(a.r+t*(b.r-a.r))**2)ground[Math.floor(y/cell)*cols+Math.floor(x/cell)]=1
   }
 }
 rails=map.rides.map(ids=>{
  const stops=[center(ids[0])]
  for(let i=1;i<ids.length;i++){
   const a=nodes[ids[i-1]],b=nodes[ids[i]],n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/225)
   for(let j=1;j<=n;j++)stops.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n})
  }
  const loop=stops.concat(stops.slice(1,-1).reverse())
  return {route:Array.from({length:151},(_,i)=>loop[i%loop.length])}
 })
 return map.goals.map(i=>({...center(i),i,v:0,owner:0}))
}
function carriage(r,time){
 const u=Math.max(0,Math.min(150,(180-time)/1.2)),i=Math.min(149,Math.floor(u))
 const a=r.route[i],b=r.route[i+1],dx=b.x-a.x,dy=b.y-a.y
 const f=u-i,s=f-.48*Math.sin(f*T)/T
 return {x:a.x+dx*s,y:a.y+dy*s,angle:Math.atan2(dy,dx),next:b,stop:!dx&&!dy}
}
function ride(dt){
 for(const r of rails){
  const a=carriage(r,game.time+dt),b=carriage(r,game.time)
  for(const p of [...game.keepers,game.ghost]){
   if(p!==game.ghost&&!p.active||Math.abs(p.x-a.x)>51||Math.abs(p.y-a.y)>51)continue
   const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
   if(d)move(p,dx/d,dy/d,d)
  }
 }
}
function platforms(){
 for(const r of rails){
  const {x,y,angle,next,stop}=carriage(r,game.time)
  if(!stop){
   c.save();c.setLineDash([6,13]);line(x,y,next.x,next.y,'#8ffae697',3);c.restore()
  }
  glow(x,y,112,'#73f6d459')
  slab(x-51,y-51,102,102,0,13,'#c2924d','#61412a','#453421')
  box(x-44,y-53,92,89,'#153638',7)
  for(const i of [-37,37])for(const j of [-37,37])dot(x+i,y-9+j,4,'#ffdc83')
  c.save();c.translate(x,y-9);c.rotate(angle)
  if(stop)dot(0,0,12,'#99ffe5',4)
  else for(const i of [-19,4])for(const j of [-1,1])line(i,j*17,i+16,0,'#99ffe5',6)
  c.restore()
 }
}
window.fright=remaining=>{
 const t=2-remaining,f=Math.max(0,Math.min(1,(t-.065)/.49))
 const jump=4*f*(1-f),flinch=Math.min(1,t*9,remaining*2)
 const shake=Math.sin(t*44)*flinch*(1-jump)
 const squash=jump*.17-.22*Math.max(0,1-Math.abs(t-.06)/.06)-.21*Math.max(0,1-Math.abs(t-.57)/.12)
 return {jump,flinch,shake,squash}
}
function flicker(dt){
 game.flash=Math.max(0,game.flash-dt)
 if(game.time<=game.strike){
  game.flash=.82;effect('storm')
  game.strike-=12+Math.random()*17
 }
}
const gentle=matchMedia('(prefers-reduced-motion: reduce)')
// Only the room lighting changes. The same short envelope controls the
// window light, wall sconces and partial silhouette on every screen.
function lampPulse(f){
 if(!(f>0))return 0
 const elapsed=Math.max(0,.82-f)
 const peak=(center,width)=>Math.exp(-(((elapsed-center)/width)**2))
 return Math.min(1,peak(.13,.105)+.61*peak(.395,.16))*Math.min(1,f*7)
}
function flashLevel(f){return gentle.matches?0:lampPulse(f)}
function lightRooms(){
 const level=flashLevel(game.flash)
 if(!level)return
 c.save()
 c.scale(cam.z,cam.z*tilt);c.translate(-cam.x,-cam.y)
 c.globalCompositeOperation='screen'
 c.globalAlpha=level
 glow(W*.32,H*.18,W*.68,'#c8e6ffa8')
 glow(W*.78,H*.74,W*.48,'#adcfff85')
 for(const [x,y] of lamps)glow(x,y,235,'#ffe3a98c')
 c.restore()
}
function chartShadow(ctx,m){
 if(m.phase!=='play')return
 const flash=flashLevel(m.flash)
 const night=ctx.createRadialGradient(m.x,m.y,120,m.x,m.y,1040)
 night.addColorStop(0,'#03041116');night.addColorStop(.5,'#02041094');night.addColorStop(1,'#01030ac7')
 ctx.save()
 ctx.globalAlpha=1-.83*flash
 ctx.fillStyle=night;ctx.fillRect(0,0,W,H)
 ctx.globalAlpha=1
 if(flash){ctx.fillStyle='rgba(170,206,255,'+flash*.26+')';ctx.fillRect(0,0,W,H)}
 if(fogSeed===m.seed){
  ctx.save();ctx.globalAlpha=.53;ctx.drawImage(shade,0,0,W,H);ctx.restore()
 }
 if(!m.stunned){
  const {half,range:r}=lensFor(controllerInput())
  const beam=ctx.createRadialGradient(m.x,m.y,15,m.x,m.y,r+12)
  beam.addColorStop(0,'#fff2ae');beam.addColorStop(.72,'#ffc15dab');beam.addColorStop(1,'#ffc15d1a')
  ctx.beginPath();ctx.moveTo(m.x,m.y)
  for(let i=-20;i<=20;i++){
   const a=m.a+i*half/20,d=ray(m,a,r)
   ctx.lineTo(m.x+Math.cos(a)*d,m.y+Math.sin(a)*d)
  }
  ctx.fillStyle=beam;ctx.fill()
 }
 ctx.restore()
}
const paint=$('screen1').getContext('2d'),bg=document.createElement('canvas')
bg.width=W;bg.height=H
let c=paint
function box(x,y,w,h,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function dot(x,y,r,col,width=0){c.beginPath();c.arc(x,y,r,0,T);if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}else{c.fillStyle=col;c.fill()}}
function poly(points,col){c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
function line(x,y,X,Y,col,w=2){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.lineCap='butt';c.stroke()}
function glow(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');dot(x,y,r,g)}
function label(s,x,y,size,color='#fff'){c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(s,x,y)}
// Oblique projection for extruded walls, plinths and sculpture meshes.
function slab(x,y,w,h,z,depth,top,front,side){
 let a=x+z*.16,b=y-z*.73,u=depth*.16,v=depth*.73
 poly([[a,b],[a+u,b-v],[a+u,b+h-v],[a,b+h]],side)
 poly([[a,b+h],[a+w,b+h],[a+w+u,b+h-v],[a+u,b+h-v]],front)
 box(a+u,b-v,w,h,top)
 line(a+u,b+h-v,a+w+u,b+h-v,'#fdf9ff7d',2)
}
const faces=cats.map(cat=>{
 const img=new Image()
 img.onload=portraits
 img.src='assets/cats/'+cat.id+'.png'
 return img
})
function catPortrait(ctx,index,x,y,h,w=h){
 const img=faces[index]
 if(img?.naturalWidth)ctx.drawImage(img,x-w/2,y-h/2,w,h)
}
const atlas=new Image()
atlas.src='assets/sprites.png'
function portrait(ctx,id,x,y,h,w=h){
 if(!atlas.naturalWidth)return
 const row=id>>2,top=[0,318,623,940][row],end=[313,619,938,1262][row]
 const a=[0,329,624,923,1245],j=id%4
 ctx.drawImage(atlas,a[j]+2,top,a[j+1]-a[j]-4,end-top,x-w/2,y-h/2,w,h)
}
function portraits(){
 document.querySelectorAll('.cat').forEach((el,i)=>{const ctx=el.getContext('2d');ctx.clearRect(0,0,240,240);avatar(ctx,seats[i],240)})
}
atlas.onload=portraits
const lamps=[]
let engine=null,tried=false
function getEngine(){
 if(!tried){
  tried=true
  try{engine=createMuseum(cats,seats);engine.renderer.domElement.addEventListener('webglcontextlost',()=>{engine=null;paintFloor()})}catch(e){console.warn('Using illustrated mode',e)}
 }
 return engine
}
function avatar(ctx,i,size){catPortrait(ctx,i,size/2,size/2,size)}
let chosen=0,turn=0,dragX=null,lastView=-100
function selectCat(delta){
 chosen=(chosen+delta+cats.length)%cats.length;turn=0
 $('number').textContent='Cat '+(chosen+1)+'   /   '+cats.length
 $('breed').textContent=cats[chosen].name;$('coat').textContent=cats[chosen].coat
}
$('roster').onclick=()=>{menu('gallery');selectCat(0)}
$('prevCat').onclick=()=>selectCat(-1);$('nextCat').onclick=()=>selectCat(1)
$('figure').onpointerdown=e=>{dragX=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('figure').onpointermove=e=>{if(dragX!=null){turn+=(e.clientX-dragX)*.017;dragX=e.clientX}}
$('figure').onlostpointercapture=()=>dragX=null
function gallery(t){
 if(t-lastView<33)return
 lastView=t
 const ctx=$('figure').getContext('2d');ctx.clearRect(0,0,600,600)
 if(getEngine())ctx.drawImage(engine.view(chosen,t,turn+.32*Math.sin(t/1100),600),0,0)
 else avatar(ctx,chosen,600)
}

const plates={},emptyScenery=[]
const chartPlate=document.createElement('canvas')
let chartSeed=-1
function tracePark(ctx){
 if(chartSeed!==seedSeen){
  chartSeed=seedSeen
  chartPlate.width=cols;chartPlate.height=H/cell
  const map=chartPlate.getContext('2d')
  map.fillStyle='#091522';map.fillRect(0,0,cols,H/cell)
  map.fillStyle='#596762'
  for(let i=0;i<ground.length;i++)if(ground[i])map.fillRect(i%cols,Math.floor(i/cols),1,1)
 }
 ctx.drawImage(chartPlate,0,0,W,H)
}
function paintFloor(){
 const ctx=bg.getContext('2d'),key=parks[seedSeen%parks.length].image
 lamps.length=0
 for(const a of art)lamps.push([a.x,a.y])
 if(!plates[key]){
  const img=plates[key]=new Image()
  img.onload=()=>{if(parks[seedSeen%parks.length].image===key)paintFloor()}
  img.src='maps/'+key+'.webp'
 }
 const img=plates[key]
 if(img.naturalWidth){
  ctx.drawImage(img,0,0,W,H)
  if(typeof scenery!=='undefined')scenery.build(ctx,seedSeen%parks.length)
 }
 else tracePark(ctx)
}
function showPark(){
 const map=parks[selectedMap]
 for(const b of document.querySelectorAll('.park')){
  b.style.backgroundImage='linear-gradient(90deg,#05161df5,#071b24c9 53%,#04131e33),url(maps/'+map.image+'.webp)'
  b.textContent='Map  ·  '+map.name+'  ›'
  b.title=map.place+' · Change location'
 }
}
for(const b of document.querySelectorAll('.park'))b.onclick=()=>{
 if(game.mode!=='lobby'||phone)return
 selectedMap=(selectedMap+1)%parks.length
 showPark();reset('lobby')
}
showPark()
let ritual=null,emptyPause=false
function reset(mode){
 if(ritual)hideDraw()
 if(mode==='lobby'&&game?.human&&ghostSlot>=0)returnGhost()
 emptyPause=false
 if(mode==='play')getEngine()
 let seed=crypto.getRandomValues(new Uint32Array(1))[0]%1000000000*parks.length+selectedMap,seals=generate(seed)
 paintFloor()
 game={mode,seed,seals,time:180,charge:0,lit:false,ghost:{...center(den),a:Math.PI,d:0,b:0},
 keepers:Array.from({length:8},(_,i)=>({x:nodes[0].x+(i%4-1.5)*46,y:nodes[0].y+(Math.floor(i/4)-.5)*56,a:0,stun:0})),mist:0,flash:0,strike:172-Math.random()*7}
 botPath=[]
}
const pace={keeper:285,focus:175,ghost:245}
let botPath=[]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let game,paired=false,remote={},lastInput=0,pads=Array(8).fill(null),keys={},mouse,joy={x:0,y:0},actions={},usingPad=false
// Find the nearest unclaimed seal by routing through room centres and doors.
function bot(g,k){
 if(botPath.length&&dist(g,botPath[0])<12)botPath.shift()
 if(!botPath.length){
  const root=at(g)
  let queue=[{i:root,steps:[]}],seen=new Set([root])
  while(queue.length){
   let {i,steps}=queue.shift()
   if(game.seals.some(s=>s.i===i&&!s.owner)){
    botPath=steps.length?steps:[center(i)];break
   }
   for(let {to,door} of paths[i])if(!seen.has(to)){
    seen.add(to);queue.push({i:to,steps:[...steps,door,center(to)]})
   }
  }
 }
 const aim=botPath[0]||g,r=Math.max(1,dist(g,aim))
 return {x:(aim.x-g.x)/r*.84,y:(aim.y-g.y)/r*.84,b:k.some(p=>p.active&&dist(p,g)<126)}
}
const scores=side=>game.seals.filter(s=>s.owner===side).length
function objectives(dt){
 const g=game.ghost
 const hauntSeconds=game.human?Math.max(4,6.5-.5*game.keepers.filter(p=>p.active).length):11
 for(let s of game.seals){
  if(s.owner)continue
  let guards=game.keepers.filter(p=>p.active&&!p.stun&&dist(p,s)<88).length
  let haunting=dist(g,s)<88&&!game.lit
  // Clear opposing progress quickly, then build your own at the normal rate.
  if(guards&&!haunting)s.v+=dt*(guards>1?1.25:1)*(s.v<0?2:1)/6
  if(haunting&&!guards)s.v-=dt*(s.v>0?2:1)/hauntSeconds
  if(Math.abs(s.v)>=1){
   if(s.v<0)g.d=0
   s.v=s.owner=Math.sign(s.v);effect(s.owner>0?'restore':'haunt')
  }
 }
 const keep=scores(1),haunt=scores(-1)
 let reason=game.charge>=4?'Ghost captured':keep>=3?'Three seals restored':haunt>=3?'Three seals haunted':game.time<=0?'Midnight struck':''
 if(reason){
  game.won=game.charge>=4||keep>=3
  game.reason=reason;game.mode='end';tone(game.won?740:150,.8)
 }
}
function paintHUD(){
 let sec=Math.max(0,Math.ceil(game.time))
 $('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 $('suns').textContent='Keepers  '+scores(1)+' / 3'
 $('moons').textContent='Ghost  '+scores(-1)+' / 3'
 $('caught').textContent='Capture '+Math.floor(game.charge*25)+'%'
 $('role').textContent=phone?'Hold rings · Haunt 3':'Hold rings · Restore 3'
}
reset('lobby')
let phone=false,peer=null,channel=null,code='',screenMode='home',timer,invite='',lastPacket=0
const guests=Array(8).fill(null)
let handheld=false,remoteSlot=-1
const sticks=[{x:0,y:0},{x:0,y:0}]
function clearSticks(){
 for(let stick of sticks){stick.x=stick.y=0;stick.pointer=null}
 for(let id of ['movePad','aimPad'])$(id).firstChild.style.transform=''
}
for(const [index,id] of ['movePad','aimPad'].entries()){
 const el=$(id),s=sticks[index]
 function drag(e){
  if(s.pointer!==e.pointerId)return
  let r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  let k=Math.max(r.width*.32,Math.hypot(x,y))
  s.x=x/k;s.y=y/k
  el.firstChild.style.transform='translate('+s.x*75+'%,'+s.y*75+'%)'
 }
 el.onpointerdown=e=>{if(s.pointer!=null)return;s.pointer=e.pointerId;el.setPointerCapture(e.pointerId);drag(e)}
 el.onpointermove=drag
 el.onlostpointercapture=e=>{if(s.pointer===e.pointerId){s.x=s.y=0;s.pointer=null;el.firstChild.style.transform=''}}
}
addEventListener('blur',clearSticks)
$('exitPad').onclick=()=>leave()
$('focusPad').onclick=()=>{let el=$('focusPad');el.setAttribute('aria-pressed',String(el.getAttribute('aria-pressed')!=='true'))}
function controllerInput(){
 const p=devices.find(Boolean)
 return {x:axis(p,0)||sticks[0].x||key('KeyD')-key('KeyA'),y:axis(p,1)||sticks[0].y||key('KeyS')-key('KeyW'),
 u:axis(p,2)||sticks[1].x||key('ArrowRight')-key('ArrowLeft'),v:axis(p,3)||sticks[1].y||key('ArrowDown')-key('ArrowUp'),
 focus:btn(p,7)||!!keys.Space||$('focusPad').getAttribute('aria-pressed')==='true'}
}
const hasKeepers=()=>guests.some(Boolean)||pads.some(id=>id!=null)
let ghostSlot=-1,ghostSeat=null,previousGhost=null
function playerCount(){return guests.filter(Boolean).length+pads.filter(id=>id!=null).length+(paired?1:0)}
function ready(){
 if(paired)return hasKeepers()
 return ghostSlot<0&&guests.some(g=>g?.conn.open)&&playerCount()>=2
}
const holds=Array(8).fill(null)
const token=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('')
const identity=c=>/^[a-f0-9]{32}$/.test(c?.metadata?.seat)?c.metadata.seat:null
function available(i){return i!==ghostSlot&&!guests[i]&&pads[i]==null&&!(holds[i]?.until>performance.now())}
function addPad(id){if(!guests.some(Boolean)&&ghostSlot<0&&playerCount()>=7)return;let i=guests.findIndex((_,i)=>available(i));if(i>=0)pads[i]=id}
// A storm can reveal a silhouette, but only flashlight contact adds capture.
function visibleGhost(s){
 const storm=s.mode==='play'?.48*lampPulse(s.flash):0
 return Math.max(s.mist||0,storm,Math.min(1,Math.max(0,(s.ghost.b-6.38)*3)))
}
function keeperScene(s,i){
 const p=s.keepers[i],g=s.ghost,d=dist(p,g)
 const alpha=p.active&&d<900&&ray(p,Math.atan2(g.y-p.y,g.x-p.x),d)>=d?visibleGhost(s):0
 // Redact before encoding. Neither full snapshots nor patches expose a hidden pose.
 const safe={...s,keepers:s.keepers.map((cat,j)=>j===i?cat:{...cat,fear:0}),ghost:alpha?g:{x:0,y:0,a:0,b:0,d:0},
  seals:s.seals.map(o=>o.v<0&&!o.owner&&!s.lit?{...o,v:0}:o)}
 return [...packState(safe),Math.round(alpha*100)]
}
function notifySlot(i){
 const guest=guests[i]
 if(!guest)return
 const scene=game.mode==='play'&&guest.conn.metadata?.view3d?keeperScene(game,i):undefined
 const {x,y,a,stun}=game.keepers[i]
 publish(guest.conn,{scene,slot:i,phase:game.mode,stunned:stun>0,result:game.reason,
  seed:game.seed,x:Math.round(x),y:Math.round(y),a:+a.toFixed(2),time:+game.time.toFixed(2),
  flash:+game.flash.toFixed(2),owners:game.seals.map(s=>s.owner||0)},true)
}
// Join order is assigned only after the TV accepts a seat. A replacement
// connection inherits the old seat's priority if it is still connected.
let joinNumber=0
function joinOrder(conn,old){
 if(conn.metadata?.v===wireVersion)linkState(conn).order=old?.net?.order||++joinNumber
}
function firstPhone(){
 const players=[channel,...guests.map(g=>g?.conn)].filter(c=>c?.open&&c.net?.order)
 return players.sort((a,b)=>a.net.order-b.net.order)[0]
}
function phoneStart(m){
 const visible=!!m.start,keeper=m.slot!=null
 $('padStart').hidden=!keeper||!visible
 $('padStart').disabled=m.start!==2
 $('padStart').textContent=m.start===1?'Waiting for player 2…':'Start hunt ▸'
 $('focusPad').hidden=keeper&&visible
}
$('padStart').onclick=()=>send({startHunt:true})
// The chosen player's seat stays reserved while its connection carries ghost frames.
function asPlayer(conn){
 linkState(conn).base=null
 return {conn,at:performance.now(),input:{x:0,y:0,u:0,v:0}}
}
function returnGhost(){
 if(ghostSlot<0)return
 if(channel?.open)guests[ghostSlot]=asPlayer(channel)
 ghostSlot=-1;ghostSeat=null;channel=null;paired=false;remote={};autoPaused=false
 $('hint').textContent='Scan to join'
 lastLineup=''
}
function drawGhost(){
 returnGhost()
 const phones=guests.flatMap((g,i)=>g?.conn.open?[i]:[])
 const others=phones.filter(i=>identity(guests[i].conn)!==previousGhost)
 const pool=others.length?others:phones
 if(!pool.length)return false
 ghostSlot=pool[Math.floor(Math.random()*pool.length)]
 channel=guests[ghostSlot].conn;guests[ghostSlot]=null
 previousGhost=ghostSeat=identity(channel)
 linkState(channel).base=null
 paired=true;lastPacket=performance.now();nextSend=0;latest=''
 return true
}
function acceptKeeper(conn){
 const id=identity(conn)
 const saved=id?guests.findIndex((g,i)=>identity(g?.conn)===id||holds[i]?.id===id&&holds[i].until>performance.now()):-1
 const i=saved>=0?saved:[0,1,2,3,4,5,6,7].find(available)
 if(i===undefined){conn.send({full:true});setTimeout(()=>conn.close(),500);return}
 const old=guests[i]?.conn
 joinOrder(conn,old)
 holds[i]=null
 guests[i]=asPlayer(conn)
 old?.close()
 notifySlot(i)
}
function updateSeats(now){
 for(let i=0;i<8;i++){
 const g=guests[i]
 if(!g)continue
 if(now-g.at>10000){lost(g.conn);continue}
 const n=linkState(g.conn)
 probe(g.conn,now)
 if(now>=n.due||n.mode!==game.mode){
  notifySlot(i)
  n.due=now+(game.mode==='play'?[80,120,180][quality(g.conn,now)]:400)
 }
 }
}
let chartSeals=[]
function drawChart(m){
 if(!Number.isInteger(m.seed)||!m.owners)return
 if(seedSeen!==m.seed||!chartSeals.length)chartSeals=generate(m.seed)
 const ctx=$('chart').getContext('2d')
 ctx.save();ctx.scale(.2,.2)
 tracePark(ctx)
 for(const r of rails){
  const {x,y,next}=carriage(r,m.time)
  ctx.strokeStyle='#478f85';ctx.lineWidth=16
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(next.x,next.y);ctx.stroke()
  ctx.fillStyle='#63ae9f';ctx.fillRect(x-51,y-51,102,102)
 }
 chartSeals.forEach(({x,y},i)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4)
  ctx.fillStyle=m.owners[i]===1?lime:m.owners[i]?violet:'#fff1cd'
  ctx.fillRect(-50,-50,100,100);ctx.restore()
 })
 chartShadow(ctx,m)
 ctx.translate(m.x,m.y);ctx.rotate(m.a)
 const col=seatColor(m.slot)

 ctx.fillStyle=col;ctx.strokeStyle='#061017';ctx.lineWidth=20
 ctx.beginPath();ctx.arc(0,0,80,0,T);ctx.fill();ctx.stroke()
 ctx.lineWidth=12;ctx.strokeStyle='white';ctx.stroke()
 ctx.fillStyle='#10111b';ctx.beginPath();ctx.moveTo(55,0);ctx.lineTo(-32,-39);ctx.lineTo(-32,39);ctx.fill()
 ctx.restore()
}
// The TV confirms choices, including races between phones.
let pickerKey=''
function showPicker(slot,occupied){
 const key=JSON.stringify([slot,seats,occupied])
 if(key===pickerKey)return
 pickerKey=key
 const grid=$('catChoices')
 grid.replaceChildren()
 cats.forEach((cat,index)=>{
  const owner=seats.indexOf(index),mine=owner===slot
  const taken=!mine&&owner>=0&&occupied[owner]
  const button=document.createElement('button')
  button.type='button'
  button.dataset.cat=cat.id
  button.disabled=taken
  button.style.setProperty('--coat',cat.color)
  button.setAttribute('aria-pressed',String(mine))
  const img=faces[index].cloneNode()
  img.alt=''
  const label=document.createElement('span')
  label.textContent=cat.name
  const tag=document.createElement('small')
  tag.textContent=mine?'✓ Yours':taken?'P'+(owner+1):''
  button.append(img,label,tag)
  button.onclick=()=>{if(!mine)send({pickCat:index})}
  grid.append(button)
 })
}
function padStatus(m){
 if(!Number.isInteger(m.slot)||m.slot<0||m.slot>7)return
 if(padFrame?.seed!==m.seed||padFrame?.phase!==m.phase)resetView()
 padFrame=m
 $('remotePad').classList.toggle('choosing',m.phase==='lobby')
 const live=m.phase==='play'&&!!m.scene
 setKeeperView(live)
 if(!live||seedSeen!==m.seed||!chartSeals.length)drawChart(m)
 clearTimeout(timer);phone=handheld=true;remoteSlot=m.slot
 $('padNumber').textContent=(m.phase==='lobby'?'Player ':'Keeper ')+(remoteSlot+1)
 if(m.phase==='lobby')$('padNumber').textContent+=' · '+cats[seats[remoteSlot]].name
 $('padNumber').style.color=seatColor(remoteSlot)
 $('padStatus').textContent=m.phase==='play'?(m.stunned?'Stunned!':live?keeperScore(m):'You’re the arrow · Diamonds are seals'):m.phase==='end'?m.result:m.phase==='pause'?'Paused':'Ghost drawn at start'
 if(m.phase==='lobby')$('padStatus').textContent='Choose your cat · Ghost drawn at start'
 $('remotePad').hidden=false
 $('app').hidden=true
}

const prefix='midnightmuseum-manor03-',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function menu(name,msg=''){
 screenMode=name;mix();document.querySelector('aside').dataset.view=name;document.activeElement?.blur()
 for(const id of ['home','room','entry','how','gallery'])$(id).hidden=id!==name
 $('cancel').hidden=name==='home'
 $('status').textContent=name==='entry'?'':msg
 $('joinNote').textContent=msg||'2–8 players · One phone becomes the ghost.'
 $('enterRoom').disabled=$('code').readOnly=name==='entry'&&!!msg&&joiningRoom
 $('enterRoom').textContent=$('enterRoom').disabled?'Joining…':'Join lobby'
 document.querySelector('aside').classList.toggle('compact',name!=='home')
}
let joiningRoom=false,retryTimer,signalTimer,seat,attempts=0,autoPaused=false,wake,latest='',nextSend=0
const sessionKey='museum-seat'
function remember(value){
 try{if(value)sessionStorage.setItem(sessionKey,JSON.stringify(value));else sessionStorage.removeItem(sessionKey)}catch{}
}
function savedSeat(){
 try{return JSON.parse(sessionStorage.getItem(sessionKey))}catch{return null}
}
async function keepAwake(){
 if(!navigator.wakeLock||document.hidden||wake&&!wake.released||!peer)return
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(!peer||wake&&!wake.released)await lock.release()
  else wake=lock
 }catch{}
}
function clearConnection(){
 hideDraw();audioFrame=null
 joiningRoom=false;ghostSlot=-1;ghostSeat=null;previousGhost=null
 setKeeperView(false);joinNumber=0;phoneStart({});resetView();$('link').hidden=$('padNet').hidden=true
 clearTimeout(timer);clearTimeout(retryTimer);clearTimeout(signalTimer)
 const old=peer
 seats.forEach((_,i)=>seats[i]=i)
 guests.fill(null);holds.fill(null);handheld=false;remoteSlot=-1;clearSticks();$('remotePad').hidden=true;$('app').hidden=false
 peer=null;channel=null;paired=false;remote={};phone=false;autoPaused=false;latest='';nextSend=0
 actions={};joy={x:0,y:0};keys={}
 wake?.release().catch(()=>{});wake=null
 old?.destroy()
}
function leave(){
 if(phone)send({bye:true})
 remember(null)
 clearConnection();reset('lobby');menu('home')
 setInvite('')
}
function fail(msg){
 const joining=screenMode==='entry'
 leave()
 menu(joining?'entry':'home',msg)
}
// The TV owns the simulation. Each ordered channel has its own baseline and clock.
const wireVersion=2
function linkState(conn){
 return conn.net??={seq:0,base:null,fullAt:0,due:0,probeAt:0,rtt:null,jitter:0,slowUntil:0,route:''}
}
function quality(conn,now){
 const n=linkState(conn)
 const latency=(n.rtt||0)+n.jitter
 return now<n.slowUntil||latency>220?2:latency>100?1:0
}
async function checkRoute(conn){
 const n=linkState(conn)
 if(relayOrigin){n.route='Relay';return}
 try{
  const stats=await conn.peerConnection.getStats()
  let pair
  stats.forEach(s=>{
   if(s.type==='transport'&&s.selectedCandidatePairId)pair=stats.get(s.selectedCandidatePairId)
   if(!pair&&s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded')pair=s
  })
  if(pair){
   const types=[pair.localCandidateId,pair.remoteCandidateId].map(k=>stats.get(k)?.candidateType)
   if(types.every(Boolean))n.route=types.includes('relay')?'Relay':'Direct'
  }
 }catch{} // Some mobile browsers omit ICE statistics.
}
function probe(conn,now){
 const n=linkState(conn)
 if(now<n.probeAt)return
 if(n.pending)n.slowUntil=now+2500
 const id=Math.round(now)
 if(transmit(conn,{probe:id})){
  n.pending=id;n.probeAt=now+1500
  if(!n.checked||now-n.checked>15000){n.checked=now;checkRoute(conn)}
 }
}
function networkMessage(conn,m){
 const n=linkState(conn)
 if(Number.isSafeInteger(m.probe)){
  transmit(conn,{echo:m.probe})
  return true
 }
 if(m.echo!==undefined){
  if(n.pending&&m.echo===n.pending){
   const sample=Math.max(1,performance.now()-n.pending)
   n.pending=0
   if(n.rtt!=null)n.jitter=.7*n.jitter+.3*Math.abs(sample-n.rtt)
   n.rtt=n.rtt==null?sample:.7*n.rtt+.3*sample
  }
  return true
 }
 if(m.sync===1&&screenMode==='room'){n.fullAt=0;return true}
 return false
}
function connectionLabel(conn,at,now){
 const n=linkState(conn)
 if(now-at>1800)return 'Waiting for data'
 if(n.rtt==null)return 'Measuring…'
 const health=['Good','Fair','Slow'][quality(conn,now)]
 return [n.route,health,Math.round(n.rtt)+' ms'].filter(Boolean).join(' · ')
}
function displayNetwork(now){
 const devices=phone?[]:guests.flatMap((g,i)=>g?[[g.conn,g.at,'P'+(i+1)]]:[])
 if(channel)devices.push([channel,lastPacket,phone?'':'Ghost'])
 // During play show the worst link so the shared HUD stays compact.
 const score=([c,at])=>Math.max(now-at>1800?1e5:0,quality(c,now)*1000+(c.net?.rtt||0))
 const worst=devices.sort((a,b)=>score(b)-score(a))[0]
 let label=''
 if(worst){
  const [conn,at,name]=worst
  label=(name?name+' · ':'')+connectionLabel(conn,at,now)
 }
 const node=handheld?$('padNet'):$('link')
 node.textContent=label;node.hidden=!label
 if(screenMode==='room'&&game.mode==='lobby'){
  if(channel)$('hint').textContent=connectionLabel(channel,lastPacket,now)
  guests.forEach((g,i)=>{
   const slot=$('cast').children[i]?.lastElementChild
   if(!g||!slot)return
   const ms=g.conn.net?.rtt
   slot.textContent='P'+(i+1)+' · '+(now-g.at>1800?'Waiting':ms?Math.round(ms)+' ms':'Phone')
  })
 }
}
// Quantize for comparison only. Full frames retain the complete game structure.
// The vector contains only fields that can change during a round.
function packState(s){
 const g=s.ghost,q=Math.round
 const v=[q(s.time*100),q(s.charge*1000),+s.lit,q(s.flash*100),q(s.strike*100),
  q(g.x*4),q(g.y*4),q(g.a*100),q(g.d*100),q(g.b*100)]
 for(const seal of s.seals)v.push(q(seal.v*1000),seal.owner||0)
 for(const p of s.keepers)v.push(q(p.x*4),q(p.y*4),q(p.a*100),q(p.stun*100),
  (p.active?1:0)|(p.walk?2:0)|(p.focus?4:0)|((p.fear||0)<<3))
 return v
}
function unpackState(s,v){
 let i=0
 s.time=v[i++]/100;s.charge=v[i++]/1000;s.lit=!!v[i++];s.flash=v[i++]/100;s.strike=v[i++]/100
 const g=s.ghost
 g.x=v[i++]/4;g.y=v[i++]/4;g.a=v[i++]/100;g.d=v[i++]/100;g.b=v[i++]/100
 for(const seal of s.seals){seal.v=v[i++]/1000;seal.owner=v[i++]}
 for(const p of s.keepers){
  p.x=v[i++]/4;p.y=v[i++]/4;p.a=v[i++]/100;p.stun=v[i++]/100
  const bits=v[i++];p.active=!!(bits&1);p.walk=!!(bits&2);p.focus=!!(bits&4);p.fear=bits>>3
 }
}
function packPad(p){return [p.x,p.y,Math.round(p.a*100),+p.stunned,Math.round(p.time*100),Math.round(p.flash*100),...p.owners,...(p.scene||[])]}
function publish(conn,s,pad=false){
 const n=linkState(conn),now=performance.now(),mode=pad?s.phase:s.mode
 const full=pad?s:{state:s}
 if(conn.metadata?.v!==wireVersion){n.mode=mode;return transmit(conn,full)}
 const values=pad?packPad(s):packState(s)
 const seq=n.seq+1
 const key=!n.base||n.base.length!==values.length||n.seed!==s.seed||n.mode!==mode||now>=n.fullAt
 let msg
 if(key)msg={...full,seq}
 else{
  const d=[]
  for(let i=0;i<values.length;i++)if(values[i]!==n.base[i])d.push(i,values[i])
  msg={seq,d}
 }
 if(key||mode==='lobby')msg.cats=seats.slice()
 if(mode==='lobby')msg.occupied=seats.map((_,i)=>!available(i))
 if(mode==='draw'&&ritual)msg.draw={winner:ritual.winner,slots:ritual.slots,elapsed:Math.round(now-ritual.at)}
 if(mode==='lobby'&&firstPhone()===conn)msg.start=ready()?2:1
 // Never advance the baseline when congestion skips a send.
 if(!transmit(conn,msg))return false
 n.base=values;n.seq=seq;n.seed=s.seed;n.mode=mode
 if(key)n.fullAt=now+2000
 return true
}
function decodeFrame(conn,m){
 const n=linkState(conn)
 if(!Number.isSafeInteger(m.seq))return m
 if(m.seq<=n.seq)return null
 if(m.state||m.slot!=null){
  if(m.state&&(!Array.isArray(m.state.keepers)||!Array.isArray(m.state.seals)||!m.state.ghost))return null
  if(m.slot!=null&&!Array.isArray(m.owners))return null
  n.pad=m.slot!=null;n.frame=n.pad?m:m.state
  n.base=n.pad?packPad(m):packState(m.state);n.seq=m.seq;n.waiting=false
  return m
 }
 if(!n.base||m.seq!==n.seq+1||!Array.isArray(m.d)||m.d.length%2){
  if(!n.waiting)n.waiting=transmit(conn,{sync:1})
  return null
 }
 const v=n.base
 for(let i=0;i<m.d.length;i+=2){
  const k=m.d[i]
  if(!Number.isInteger(k)||k<0||k>=v.length||!Number.isFinite(m.d[i+1]))return null
  v[k]=m.d[i+1]
 }
 n.seq=m.seq
 if(n.pad)return {...n.frame,start:m.start,x:v[0],y:v[1],a:v[2]/100,stunned:!!v[3],time:v[4]/100,flash:v[5]/100,owners:v.slice(6,11),scene:n.frame.scene?v.slice(11):undefined}
 unpackState(n.frame,v)
 return {state:n.frame,start:m.start}
}

// Smooth remote poses between snapshots. Predict the local player only, using
// the same wall collision function as the TV. Never mutate received snapshots.
let localPose=null,remotePoses=[],padFrame=null,chartAt=0
function resetView(){
 localPose=null;remotePoses=[];padFrame=null;chartAt=0
}
function blendPose(p,target,dt){
 if(!p||dist(p,target)>100)return {...target}
 const a=1-Math.exp(-dt*22)
 const turn=target.a-p.a
 return {...target,x:p.x+(target.x-p.x)*a,y:p.y+(target.y-p.y)*a,
  a:p.a+Math.atan2(Math.sin(turn),Math.cos(turn))*a}
}
function prediction(target,input,dt,pad){
 const now=performance.now(),age=Math.max(0,now-lastPacket)
 if(!localPose||target.stunned||age>320||dist(localPose,target)>125){
  localPose={...target};return localPose
 }
 const speed=pad?(input.focus?pace.focus:pace.keeper):pace.ghost
 let {x,y}=input
 if(!pad&&target.d>3.78)return localPose={...target}
 const rate=speed
 const aim=pad&&(input.u||input.v)?Math.atan2(input.v,input.u):x||y?Math.atan2(y,x):target.a
 // Bound speculative movement. Correct drift from turns, platforms and late input.
 const goal={...target,a:aim}
 const lead=Math.min(.16,(age+(channel?.net?.rtt||0))/1000)
 for(let left=lead;left>0;left-=.025)move(goal,x,y,rate*Math.min(left,.025))
 move(localPose,x,y,rate*dt)
 localPose=blendPose(localPose,goal,dt*.49)
 return localPose
}
function phoneView(dt){
 if(game.mode!=='play'||seedSeen!==game.seed)return game
 const ghost=prediction(game.ghost,ghostInput(),dt,false)
 remotePoses=game.keepers.map((p,i)=>blendPose(remotePoses[i],p,dt))
 return {...game,ghost,keepers:remotePoses}
}
let floorSeed=null,keeperLive=false
function setKeeperView(live){
 if(!live)stopPulse()
 if(live===keeperLive)return
 keeperLive=live
 const root=$('remotePad')
 root.classList.toggle('live',live);root.classList.remove('mapping')
 $('padMap').textContent='Map'
 if(live)root.prepend($('screen1'))
 else $('touch').before($('screen1'))
 cam.z=0;floorSeed=null
}
$('padMap').onclick=()=>{
 const open=$('remotePad').classList.toggle('mapping')
 $('padMap').textContent=open?'Close':'Map'
}
function keeperScore(m){
 const sec=Math.max(0,Math.ceil(m.time))
 return '☀ '+m.owners.filter(o=>o>0).length+'   ·   '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'   ·   ☾ '+m.owners.filter(o=>o<0).length
}
// Visibility is local on a keeper phone and shared on the TV. The persistent
// mask remembers architecture. Moving characters never get baked into it.
const lantern={wide:{range:340,half:.54},focus:{range:495,half:.27}}
const lensFor=p=>p.focus?lantern.focus:lantern.wide
const explored=document.createElement('canvas'),shade=document.createElement('canvas')
for(const layer of [explored,shade]){layer.width=W/4;layer.height=H/4}
let fogSeed=null
function conePath(p,half,range,steps){
 const path=new Path2D()
 path.moveTo(p.x,p.y)
 for(let i=0;i<=steps;i++){
  const a=p.a+half*(2*i/steps-1),d=ray(p,a,range)
  path.lineTo(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d)
 }
 path.closePath()
 return path
}
function fog(team,show){
 const memory=explored.getContext('2d'),mask=shade.getContext('2d')
 if(fogSeed!==game.seed){memory.clearRect(0,0,explored.width,explored.height);fogSeed=game.seed}
 mask.save()
 mask.fillStyle='#03081a';mask.fillRect(0,0,shade.width,shade.height)
 mask.globalCompositeOperation='destination-out'
 mask.globalAlpha=.44;mask.drawImage(explored,0,0);mask.globalAlpha=1
 mask.scale(.25,.25);memory.save();memory.scale(.25,.25);memory.fillStyle='black'
 function pool(x,y,r,amount){
  const grad=mask.createRadialGradient(x,y,r*.32,x,y,r)
  grad.addColorStop(0,'rgba(0,0,0,'+amount+')');grad.addColorStop(1,'transparent')
  mask.fillStyle=grad;mask.fillRect(x-r,y-r,r*2,r*2)
 }
 for(const s of game.seals)pool(s.x,s.y,168,.74)
 for(const [x,y] of lamps)pool(x,y,144,.5)
 for(const p of team){
  const vicinity=conePath(p,Math.PI,208,68)
  memory.fill(vicinity)
  mask.save();mask.clip(vicinity);pool(p.x,p.y,209,.94);mask.restore()
  pool(p.x,p.y-58,128,1)
  if(p.stun)continue
  const {half,range}=lensFor(p)
  const light=conePath(p,half,range,66)
  memory.fill(light)
  mask.fillStyle='#000';mask.fill(light)
 }
 if(show)pool(game.ghost.x,game.ghost.y-54,155,Math.min(1,show*1.8))
 memory.restore();mask.restore()
 c.save();c.scale(cam.z,cam.z*tilt);c.translate(-cam.x,-cam.y)
 c.globalAlpha=(handheld?.68:.32)*(1-.48*flashLevel(game.flash))
 c.drawImage(shade,0,0,W,H);c.restore()
}
function fearLevel(distance){
 return distance>=500?0:distance>=380?1:distance>=275?2:distance>=180?3:distance>=100?4:5
}
window.calmMotion=()=>gentle.matches
window.shiver=(p,t)=>gentle.matches?0:(p.fear||0)/5*Math.sin(t*.057+p.y*.08)*(.8+.2*Math.cos(t*.023))
const pulses=[[0,0],[18,1100],[27,810],[38,565],[53,375],[72,235]]
let buzzOn=true,pulseAt=0,lastFear=0,lightningUntil=0
try{buzzOn=localStorage.getItem('museum-buzz')!=='off'}catch{}
function stopPulse(){
 if((lastFear||lightningUntil)&&navigator.vibrate)try{navigator.vibrate(0)}catch{}
 pulseAt=lastFear=lightningUntil=0
}
function lightningBuzz(now){
 if(!buzzOn||document.hidden||!navigator.vibrate||now<lightningUntil)return
 try{navigator.vibrate([68,54,36])}catch{return}
 lightningUntil=now+240
 pulseAt=now+320;lastFear=0
}
function pulse(level,now){
 // Do not let a proximity pulse or an all-clear cancel the lightning pattern.
 if(now<lightningUntil&&buzzOn&&keeperLive&&!document.hidden)return
 lightningUntil=0
 if(!level||!buzzOn||!keeperLive||document.hidden||now-lastPacket>650||!navigator.vibrate)return stopPulse()
 if(now>=pulseAt||lastFear!==level&&level>lastFear){
  const [duration,interval]=pulses[level]
  try{navigator.vibrate(duration)}catch{}
  pulseAt=now+interval
 }
 lastFear=level
}
function buzzLabel(){
 $('ghostBuzz').textContent=buzzOn?'Buzz on':'Buzz off'
 $('ghostBuzz').setAttribute('aria-pressed',String(buzzOn))
 $('buzz').hidden=!navigator.vibrate
 $('buzz').textContent=buzzOn?'Buzz on':'Buzz off'
 $('buzz').setAttribute('aria-pressed',String(buzzOn))
}
$('ghostBuzz').onclick=$('buzz').onclick=()=>{
 buzzOn=!buzzOn
 if(!buzzOn)stopPulse()
 try{localStorage.setItem('museum-buzz',buzzOn?'on':'off')}catch{}
 buzzLabel()
}
buzzLabel()
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPulse()})
function warning(p,t){
 if(!p.fear||p.stun)return
 const level=p.fear,color=level>=4?'#ff856c':'#ffda85',y=p.y+42
 c.save()
 c.translate(p.x,y);c.scale(1,.84)
 glow(0,0,44,color+'5c')
 const v=gentle.matches?0:(t/pulses[level][1])%1
 dot(0,0,19,'#111426');dot(0,0,19,color,3)
 c.globalAlpha=1-v;dot(0,0,21+v*25,color,2+level*.45);c.globalAlpha=1
 label(level>=4?'!':'?',0,10,30,color);c.restore()
}
function chartLoop(now,dt){
 if(!padFrame||padFrame.phase!=='play'||now<chartAt)return
 const step=chartAt?Math.min(.065,(now-chartAt+32)/1000):dt
 chartAt=now+32
 const input=controllerInput(),view=prediction(padFrame,input,step,true)
 if(!keeperLive||$('remotePad').classList.contains('mapping'))drawChart(view)
 if(!keeperLive)return
 if(floorSeed!==view.seed){
  floorSeed=view.seed
  getEngine();paintFloor();cam.z=0
 }
 const frame={mode:'play',human:true,seed:view.seed,ghost:{},seals:chartSeals.map(s=>({...s})),
  keepers:Array.from({length:8},()=>({})),mist:view.scene[view.scene.length-1]/100}
 unpackState(frame,view.scene)
 // Advance the local carriage clock between snapshots, never past a short outage.
 frame.time=Math.max(0,frame.time-Math.min(.16,Math.max(0,now-lastPacket)/1000))
 remotePoses=frame.keepers.map((p,i)=>i===remoteSlot?{...p,x:view.x,y:view.y,a:view.a,
  active:true,focus:input.focus,walk:!p.stun&&!!(input.x||input.y)}:blendPose(remotePoses[i],p,step))
 frame.keepers=remotePoses
 const own=frame.keepers[remoteSlot]
 if(now-lastPacket<650)catBreath(frame.seed,frame.time,own.fear>=3&&!own.stun)
 pulse(own.fear,now)
 game=frame
 draw(now,step)
}
function transmit(conn,data){
 if(!conn?.open||!['open',1].includes(conn.dataChannel?.readyState))return false
 if(conn.dataChannel.bufferedAmount>(relayOrigin?12000:3200)){
  linkState(conn).slowUntil=performance.now()+2500
  return false
 }
 try{conn.send(data);return true}catch{lost(conn);return false}
}
function send(data){return transmit(channel,data)}
function retry(reason){
 if(!peer||screenMode!=='entry')return
 clearConnection()
 game.mode='lobby'
 if(navigator.onLine!==false&&++attempts>6)return fail(reason+' Refresh the TV, create a new room and scan again.')
 joiningRoom=true
 menu('entry',reason+' Retrying '+attempts+'/6…')
 function resume(){
  if(navigator.onLine===false){menu('entry','Offline · Waiting for network…');retryTimer=setTimeout(resume,800);return}
  openRoom(false,Math.max(1,attempts))
 }
 retryTimer=setTimeout(resume,Math.min(5000,450*2**(attempts-1)))
}
function pauseForGhost(){
 if(game.human&&game.mode==='play'){autoPaused=true;game.mode='pause'}
}
function lost(conn,bye=false){
 const index=guests.findIndex(g=>g?.conn===conn)
 if(index>=0){
  const id=identity(conn)
  if(id&&!bye)holds[index]={id,until:performance.now()+45000}
  guests[index]=null;conn.close();return
 }
 if(channel!==conn)return
 if(screenMode==='entry')return retry('Connection lost.')
 channel=null;paired=false;remote={}
 conn.close()
 pauseForGhost()
 if(bye){autoPaused=false;emptyPause=false;reset('lobby')}
 $('start').disabled=true;$('start').textContent='Waiting for players…'
 $('hint').textContent='Scan to join'
}
function attach(conn,owner){
 conn.on('error',()=>lost(conn))
 conn.on('close',()=>lost(conn))
 conn.on('open',()=>{
  if(peer!==owner)return conn.close()
  if(screenMode==='entry')$('joinNote').textContent='Connected · Waiting for a seat…'
  if(screenMode==='room'&&(ghostSlot<0||!ghostSeat||identity(conn)!==ghostSeat))return acceptKeeper(conn)
  const old=channel
  if(old&&(!identity(conn)||identity(conn)!==identity(old))){conn.send({busy:true});setTimeout(()=>conn.close(),500);return}
  if(screenMode==='room')joinOrder(conn,old)
  channel=conn;lastPacket=performance.now();nextSend=0
  old?.close()
  if(screenMode==='room'){
   paired=true;remote={}
   updateStart()
   $('hint').textContent='Ghost connected'
   publish(conn,game)
  }
 })
 conn.on('data',m=>{
  if(!m||owner!==peer||networkMessage(conn,m))return
  if(m.pickCat!=null&&screenMode==='room'){
   const i=guests.findIndex(g=>g?.conn===conn)
   if(i>=0&&game.mode==='lobby'){
    pickCat(i,m.pickCat,seats.map((_,j)=>!available(j)))
    notifySlot(i)
   }
   return
  }
  if(m.startHunt&&screenMode==='room'){
   if(game.mode==='lobby'&&ready()&&conn===firstPhone())start()
   return
  }
  if(m.bye&&screenMode==='room')return lost(conn,true)
  const guest=guests.find(g=>g?.conn===conn)
  if(guest){
   if([m.x,m.y,m.u,m.v].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)){
    guest.at=performance.now();guest.input={x:m.x,y:m.y,u:m.u,v:m.v,focus:!!m.focus}
   }
   return
  }
  if(channel!==conn)return
  lastPacket=performance.now()
  if(screenMode==='entry'){
   const draw=m.draw,order=m.cats,occupied=m.occupied
   m=decodeFrame(conn,m)
   if(!m)return
   if(order)syncCats(order)
   if(m.phase==='lobby'&&m.slot!=null&&Array.isArray(occupied))showPicker(m.slot,occupied)
   if(m.full)return fail('All eight places are taken. Try again when someone leaves.')
   if(m.state&&handheld){
    setKeeperView(false);resetView();clearSticks();handheld=false;remoteSlot=-1
    $('remotePad').hidden=true;$('app').hidden=false;latest='';nextSend=0
   }
   if(m.slot!=null&&!handheld){actions={};joy={x:0,y:0};resetView();latest='';nextSend=0}
   if(!phone&&(m.slot!=null||m.state)){
    attempts=0;remember({code,seat})
    setInvite(code)
   }
   if(draw)showDraw(draw,m.slot??draw.winner,draw.elapsed)
   else if(ritual)hideDraw()
   if(m.slot!=null||m.state)phoneEffects(m)
   if(m.state&&m.state.mode!=='play')stopPulse()
   phoneStart(m)
   if(m.slot!=null)return padStatus(m)
   if(m.busy)return fail('This room already has a ghost.')
   if(!m.state||!Array.isArray(m.state.seals)||!Array.isArray(m.state.keepers)||!m.state.ghost)return
   if(game.seed!==m.state.seed||game.mode!==m.state.mode)resetView()
   clearTimeout(timer);phone=paired=true;game=m.state
  }else if([m.x,m.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)){
   if(autoPaused&&game.mode==='pause'&&ready()){game.mode='play';autoPaused=false}
   remote={x:m.x,y:m.y,d:!!m.d||remote.d,b:!!m.b||remote.b};lastInput=lastPacket
  }
 })
}
// Set this to the deployed Worker origin (wss://...) to use relayed rooms.
const relayOrigin=''
class RoomEvents{
 constructor(){this.handlers={}}
 on(name,fn){this.handlers[name]=fn}
 emit(name,value){this.handlers[name]?.(value)}
}
class RoomSocket extends RoomEvents{
 constructor(hosting,room,metadata){
  super()
  this.hosting=hosting;this.room=room;this.metadata=metadata
  this.links=new Map();this.key=token()
  this.reconnect()
 }
 reconnect(){
  this.disconnected=false
  const ws=this.ws=new WebSocket(relayOrigin+'/'+this.room)
  const timeout=setTimeout(()=>ws.close(),8000)
  ws.onopen=()=>ws.send(JSON.stringify(this.hosting?{role:'tv',key:this.key}:this.metadata))
  ws.onmessage=e=>{
   if(this.destroyed||ws!==this.ws)return
   const m=JSON.parse(e.data)
   if(m.ready){
    clearTimeout(timeout);this.open=true;this.emit('open');return
   }
   const id=this.hosting?m.id:'tv'
   if(m.join){
    const link=this.makeLink(id,m.join)
    this.emit('connection',link);link.emit('open');return
   }
   const link=this.links.get(id)
   if(m.drop)link?.finish()
   else link?.emit('data',m.data)
  }
  ws.onclose=e=>{
   clearTimeout(timeout)
   if(this.destroyed||ws!==this.ws)return
   const wasOpen=this.open
   this.open=false;this.disconnected=true
   for(const link of this.links.values())link.finish()
   if(!wasOpen)this.emit('error',{type:e.code===4001?'unavailable-id':e.code===4004?'peer-unavailable':'relay'})
   this.emit('disconnected')
  }
 }
 makeLink(id,metadata){
  const link=new RoomEvents(),ws=this.ws
  link.metadata=metadata;link.open=true;link.dataChannel=ws
  link.send=data=>ws.send(JSON.stringify({id,data}))
  link.finish=()=>{
   if(!link.open)return
   link.open=false;this.links.delete(id);link.emit('close')
  }
  link.close=()=>{
   if(!link.open)return
   if(!this.hosting)ws.close()
   else if(ws.readyState===1)ws.send(JSON.stringify({id,drop:true}))
   link.finish()
  }
  this.links.set(id,link)
  return link
 }
 connect(){
  const link=this.makeLink('tv',this.metadata)
  queueMicrotask(()=>link.emit('open'))
  return link
 }
 disconnect(){this.ws.close()}
 destroy(){this.destroyed=true;this.ws.close();this.links.clear()}
}
function openRoom(hosting,attempt=0){
 clearConnection()
 joiningRoom=!hosting
 menu(hosting?'pending':'entry',hosting?'Creating room…':attempt?'Reconnecting to '+code+' · '+attempt+'/6':'Connecting to room…')
 if(hosting)pads.fill(null)
 if(hosting)code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%32]).join('')
 else if(!attempt){
  code=$('code').value.trim().toUpperCase()
  if(!/^[A-Z0-9]{6}$/.test(code)){joiningRoom=false;return menu('entry','Enter six letters or numbers.')}
  const saved=savedSeat()
  attempts=0
  seat=saved?.code===code?saved.seat:token()
 }
 const target=prefix+code
 let p
 // Trickle ICE starts with local candidates. Keep direct and relay routes eligible.
 const config={iceTransportPolicy:'all',iceCandidatePoolSize:0,iceServers:[
  {urls:'stun:stun.cloudflare.com:3478'},
  {urls:'stun:stun.l.google.com:19302'},
  {urls:'stun:stun1.l.google.com:19302'},
  {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}
 ]}
 try{p=peer=relayOrigin?new RoomSocket(hosting,code,{role:'keeper',seat,v:wireVersion,view3d:true}):new Peer(hosting?target:'museum-'+token(),{debug:0,config})}
 catch{return fail(relayOrigin?'Check the relay address.':'WebRTC unavailable. Try a recent Chrome or Safari browser.')}
 keepAwake()
 timer=setTimeout(()=>hosting?fail('Room creation timed out. Please retry.'):retry('Room service timed out.'),hosting?21000:12000)
 p.on('open',()=>{
  if(peer!==p)return
  if(!hosting){
   clearTimeout(timer)
   $('joinNote').textContent='Finding TV '+code+'…'+(attempt?' · Retry '+attempt+'/6':'')
   timer=setTimeout(()=>retry('No link to TV. Try the same home Wi-Fi.'),16000)
   try{
    const conn=p.connect(target,{metadata:{role:'keeper',seat,v:wireVersion,view3d:true},serialization:'json',reliable:true})
    attach(conn,p)
    const rtc=conn.peerConnection
    rtc?.addEventListener('signalingstatechange',()=>{
     if(peer===p&&!phone&&rtc.remoteDescription)$('joinNote').textContent='TV found · Connecting devices…'
    })
   }
   catch{retry('Could not contact the TV.')}
   return
  }
  clearTimeout(timer);clearTimeout(signalTimer);clearTimeout(retryTimer)
  if(screenMode==='room'){$('status').textContent='';return}
  const url=new URL(location.href);url.search='?room='+code;url.hash='join='+code;invite=url.href
  const qr=qrcode(0,'M');qr.addData(invite);qr.make()
  $('digits').textContent=code;$('qr').src=qr.createDataURL(6)
  $('start').disabled=true;$('start').textContent='Waiting for players…'
  $('hint').textContent='Scan to join';$('copy').textContent='Copy invite link'
  menu('room')
 })
 p.on('connection',conn=>{if(hosting&&peer===p)attach(conn,p);else conn.close()})
 // Losing the directory socket does not invalidate open WebRTC channels.
 function restoreDirectory(){
  if(p!==peer||!hosting||p.destroyed||p.open)return
  if(screenMode==='room')$('status').textContent='Restoring room code…'
  clearTimeout(signalTimer)
  signalTimer=setTimeout(()=>{
   if(p!==peer||p.destroyed||p.open)return
   if(p.disconnected){p.reconnect();restoreDirectory()}
   else p.disconnect()
  },p.disconnected?1500:10000)
 }
 p.on('disconnected',()=>{
  if(peer!==p)return
  if(hosting){if(screenMode==='room')restoreDirectory()}
  else if(!phone)retry('Cannot reach the room service.')
 })
 p.on('error',err=>{
  if(peer!==p)return
  if(hosting&&screenMode==='room'){restoreDirectory();return}
  if(hosting&&err.type==='unavailable-id'&&attempt<4)return openRoom(true,attempt+1)
  if(hosting&&screenMode==='pending'&&attempt<3&&['network','socket-error','socket-closed'].includes(err.type)){
   clearTimeout(timer);clearTimeout(retryTimer)
   menu('pending','Retrying room service…')
   retryTimer=setTimeout(()=>{if(peer===p)openRoom(true,attempt+1)},800*2**attempt)
   return
  }
  if(!hosting){
   if(!phone){
    if(err.type==='peer-unavailable'&&attempt>=2&&savedSeat()?.code!==code)return fail('Room not found. Check the TV code or refresh the TV and scan a new room.')
    retry(err.type==='peer-unavailable'?'Room not found.':'Could not reach the TV.')
   }
   return
  }
  fail('Could not reach multiplayer ('+err.type+'). Check your internet and retry.')
 })
}
$('host').onclick=()=>openRoom(true)
$('joinGame').onclick=()=>{menu('entry');$('code').focus()}
$('entry').onsubmit=e=>{e.preventDefault();unlock();if(!joiningRoom)openRoom(false)}
$('code').onpaste=e=>{
 const raw=e.clipboardData?.getData('text')||''
 const value=raw.match(/[?#&](?:room|join)=([a-z0-9]{6})\b/i)?.[1]||raw.replace(/[\s-]/g,'')
 if(/^[a-z0-9]{6}$/i.test(value)){e.preventDefault();$('code').value=value.toUpperCase()}
}
$('cancel').onclick=leave
$('practice').onclick=()=>start()
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(invite);$('copy').textContent='Invite copied!'}
 catch{prompt('Copy the invite link',invite)}
}
window.addEventListener('pagehide',clearConnection)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function refreshLink(){
 if(document.hidden)return
 keepAwake()
 if(phone&&channel){
  if(channel.dataChannel?.readyState==='closed')return lost(channel)
  resetView();latest='';nextSend=0
  transmit(channel,{sync:1})
 }
 if(screenMode==='room'&&peer?.disconnected&&!peer.destroyed)peer.reconnect()
}
document.addEventListener('visibilitychange',refreshLink)
addEventListener('online',refreshLink)
// The TV alone selects the seat. Each screen rolls the same portraits against
// the TV's elapsed time, including a phone reconnecting during the reveal.
const revealAt=2460,drawDuration=4350
function showDraw(info,slot,elapsed=0){
 if(ritual){
  // Catch up if the local animation was suspended between snapshots.
  ritual.at=Math.min(ritual.at,performance.now()-elapsed)
  return
 }
 ritual={...info,slot,at:performance.now()-elapsed,step:-1}
 $('ritual').hidden=false
 $('ritual').classList.remove('chosen')
 $('drawTitle').textContent='Who will haunt?'
 $('drawHint').textContent=slot==null?'The museum is choosing…':'You are Player '+(slot+1)
}
function hideDraw(){
 ritual=null;$('ritual').hidden=true
}
function rollDraw(now){
 const r=ritual,age=Math.max(0,now-r.at)
 const final=age>=revealAt
 const steps=gentle.matches?1:16
 const step=final?steps:Math.min(steps-1,Math.floor(steps*(1-Math.pow(1-age/revealAt,1.62))))
 if(step!==r.step){
  r.step=step
  const index=r.slots.indexOf(r.winner)
  const i=r.slots[(index+step-steps+steps*r.slots.length)%r.slots.length]
  const ghost=final&&(r.slot==null||r.slot===r.winner)
  const face=final&&r.slot!=null?r.slot:i
  const mystery=!final&&r.slots.length===1&&step%2===0
  $('drawCat').hidden=ghost
  $('drawCat').style.filter=mystery?'brightness(.12) drop-shadow(0 0 10px #91dfce)':''
  $('wisp').toggleAttribute('hidden',!ghost)
  if(!ghost){
   const ctx=$('drawCat').getContext('2d')
   ctx.clearRect(0,0,240,240);avatar(ctx,seats[face],240)
   if(!gentle.matches)$('drawCat').animate?.([{transform:'scale(.84) rotate(-5deg)'},{transform:'scale(1)'}],{duration:final?380:105})
  }
  if(final){
   $('ritual').classList.add('chosen')
   $('drawTitle').textContent='The hunt begins'
   $('drawName').textContent=r.slot==null?'Player '+(r.winner+1)+' is the ghost!':ghost?'You’re the ghost!':'You’re a keeper!'
   $('drawHint').textContent=r.slot==null?'Keepers, light your lanterns':ghost?'Dash through walls · Boo to scare':'Light the ghost · Restore three seals'
   effect(ghost?'haunt':'restore')
  }else{
   $('drawName').textContent=mystery?'Who’s there?':'Player '+(i+1)
   effect('roll',step)
  }
 }
 if(!phone&&age>=drawDuration){
  hideDraw()
  if(!ready()){reset('lobby');return}
  remote={};lastInput=0;game.mode='play'
 }
}
function start(){
 if(ritual||phone||!(screenMode==='home'||(screenMode==='room'&&ready())))return
 if(screenMode==='room'&&!drawGhost())return
 document.querySelector('footer span').textContent=paired?'Spectator · P pause · Esc lobby':'WASD move · Mouse or arrows aim · Space focus'
 autoPaused=false;reset('play');game.human=paired;mouse=null;remote={}
 roundIndex++;pressure=0;duckUntil=0;startTrack()
 if(paired){
  game.mode='draw'
  const slots=guests.flatMap((g,i)=>g?.conn.open||i===ghostSlot?[i]:[])
  showDraw({winner:ghostSlot,slots},null)
 }else tone(550,.2)
}
function pause(){if(phone)return;if(game.mode==='play')game.mode='pause';else if(game.mode==='pause'&&(!game.human||ready()))game.mode='play'}
$('start').onclick=start;$('again').onclick=()=>game.mode==='pause'?pause():start()
$('back').onclick=()=>phone?leave():reset('lobby')
let ac,musicBus,fxBus
const sound={music:true,effects:true}
for(const kind of Object.keys(sound)){
 try{sound[kind]=localStorage.getItem('museum-'+kind)!=='off'}catch{}
 for(const group of document.querySelectorAll('.sound')){
  const b=document.createElement('button')
  b.className='glass';b.dataset.sound=kind
  b.onclick=()=>{
   unlock()
   sound[kind]=!sound[kind]
   try{localStorage.setItem('museum-'+kind,sound[kind]?'on':'off')}catch{}
   showSound()
   if(sound[kind])tone(660,.14)
  }
  group.append(b)
 }
}
function showSound(){
 for(const b of document.querySelectorAll('[data-sound]')){
  const k=b.dataset.sound
  b.textContent=(k==='music'?'♫ Music':'Effects')+(sound[k]?' on':' off')
  b.setAttribute('aria-pressed',sound[k])
 }
 mix()
}
function mix(){
 if(!ac)return
 const audible=!document.hidden
 if(!audible||!sound.music||phone||screenMode==='entry')musicBus.gain.setTargetAtTime(0,ac.currentTime,.025)
 startTrack();score();mixRain()
 fxBus.gain.setTargetAtTime(sound.effects&&audible?1:0,ac.currentTime,.012)
}
function unlock(e){
 const eventTarget=e?.target?.closest?.('button')
 if(!window.AudioContext&&!window.webkitAudioContext)return
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)()
   musicBus=ac.createGain();fxBus=ac.createGain()
   for(const bus of [musicBus,fxBus]){bus.gain.value=0;bus.connect(ac.destination)}
   loadRecordings();setupScore()
   if(eventTarget?.id!=='joinGame')mix()
   else fxBus.gain.value=sound.effects?1:0
  }
  if(ac.state!=='running')ac.resume().catch(()=>{})
  if(song?.paused&&eventTarget?.id!=='joinGame')startTrack()
 }catch{}
}
function voice(bus,hz,at,len,vol,wave='sine',attack=.008,end=hz){
 const o=ac.createOscillator(),v=ac.createGain()
 o.type=wave;o.frequency.setValueAtTime(hz,at)
 o.frequency.exponentialRampToValueAtTime(end,at+len)
 v.gain.setValueAtTime(.00001,at)
 v.gain.linearRampToValueAtTime(vol,at+attack)
 v.gain.exponentialRampToValueAtTime(.00001,at+len)
 o.connect(v);v.connect(bus);o.start(at);o.stop(at+len+.02)
}
// Short filtered air bursts and sliding harmonics share the device's FX mute.
let airBuffer
function effect(name,step=0){
 if(!ac||!sound.effects||document.hidden||ac.state!=='running')return
 const t=ac.currentTime+.005
 function note(hz,end,len,vol,delay=0,wave='sine',attack=.008){
  voice(fxBus,hz,t+delay,len,vol,wave,attack,end)
 }
 function air(from,to,len,level,delay=0){
  if(!airBuffer){
   airBuffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
   const data=airBuffer.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),v=ac.createGain(),at=t+delay
  src.buffer=airBuffer;filter.type='bandpass';filter.Q.value=1.25
  filter.frequency.setValueAtTime(from,at);filter.frequency.exponentialRampToValueAtTime(to,at+len)
  v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(level,at+.028)
  v.gain.exponentialRampToValueAtTime(.0001,at+len)
  src.connect(filter);filter.connect(v);v.connect(fxBus);src.start(at);src.stop(at+len)
 }
 switch(name){
  case 'roll':
   note(450+step*32,330,.104,.068,0,'triangle')
   note(1460+step*24,1270,.073,.03)
   break
  case 'scare':
   accent(true)
   break
  case 'boo':
   accent(false)
   break
  case 'dash':
   air(2900,210,.52,.24);note(810,99,.3,.078,0,'triangle')
   break
  case 'storm':
   foley('switch',.125,.045);foley('arc',.093,.109);foley('switch',.088,.385)
   thunder()
   break
  case 'restore':
   [523,659,784,1047].forEach((f,i)=>note(f,f,1,.068,.105*i))
   break
  case 'haunt':
   air(480,1800,.85,.13);
   [587,440,349,147].forEach((f,i)=>note(f,f*.88,1.25,.086,.126*i,'triangle',.032))
   break
  case 'beam':
   note(730,1190,.26,.048);note(1460,2200,.29,.023,.04)
   break
 }
}
// Compare primitive values because the network decoder reuses its state object.
let audioFrame
function phoneEffects(m){
 const s=m.state,seed=s?.seed??m.seed
 const phase=s?.mode??m.phase
 if(phase!=='play'){if(phase!=='pause')audioFrame=null;return}
 const next={seed,flash:s?.flash??m.flash??0,stunned:!!m.stunned,boo:s?.ghost.b||0,dash:s?.ghost.d||0,
  lit:!!s?.lit,owners:m.owners||s.seals.map(o=>o.owner||0)}
 const prev=audioFrame
 audioFrame=next
 if(next.stunned&&(!prev?.stunned||prev.seed!==seed))effect('scare')
 if(!prev||prev.seed!==seed)return
 if(next.flash>0&&next.flash>prev.flash+.05)lightningBuzz(performance.now())
 if(next.boo>prev.boo+1)effect('boo')
 if(next.dash>prev.dash+1)effect('dash')
 if(next.lit&&!prev.lit)effect('beam')
 next.owners.forEach((side,i)=>{if(side&&!prev.owners[i])effect(side>0?'restore':'haunt')})
}
function tone(hz,sec,end=hz,delay=0){
 if(!ac||!sound.effects)return
 voice(fxBus,hz,ac.currentTime+delay,sec,.085,'sine',.005,end)
}
// Stream only on the shared screen. Media playbackRate keeps the original pitch
// on browsers supporting time stretching, with no decoded songs held in memory.
const songs=['audio/ghouls.mp3','audio/mansion.mp3','audio/manor.mp3'],decks=[]
let song,filter,roundIndex=-1,lastRound=-2,loadedSong=-1,wanted=0,fade=null
let pressure=0,duckUntil=0
function threat(state){
 if(state.mode!=='play')return 0
 const g=state.ghost
 let closest=Infinity
 for(const cat of state.keepers)if(cat.active)closest=Math.min(closest,dist(cat,g))
 const x=Math.max(0,Math.min(1,(560-closest)/480))
 const proximity=x*x*(3-2*x)
 const attack=closest<350&&g.b>5.9?1:closest<500&&g.d>3.48?.84:0
 return Math.max(proximity,attack)
}
function startTrack(){
 if(!song)return
 if(phone||screenMode==='entry'||document.hidden||!sound.music){
  for(const d of decks)d.audio.pause()
  return
 }
 if(lastRound!==roundIndex){
  lastRound=roundIndex
  wanted=roundIndex<=0?selectedMap:(loadedSong+1)%songs.length
 }
 if(fade&&fade.old.audio.paused&&!fade.old.audio.ended){
  fade.time=ac.currentTime
  fade.old.audio.play().catch(()=>{})
 }
 if(loadedSong!==wanted&&!fade)changeTrack(wanted)
 else if(song.paused)song.play().catch(()=>{})
}
function prepare(d,i){
 if(d.track===i)return
 d.track=i;d.audio.src=songs[i];d.audio.preload='auto'
}
function changeTrack(i){
 const old=decks.find(d=>d.audio===song)
 const next=loadedSong<0?old:decks.find(d=>d!==old)
 prepare(next,i)
 next.audio.currentTime=0
 next.audio.playbackRate=song.playbackRate
 if(next!==old){
  next.gain.gain.value=0
  fade={old,next,elapsed:0,time:ac.currentTime}
 }
 song=next.audio;loadedSong=i
 song.play().catch(()=>{})
}
function setupScore(){
 filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=-4
 filter.connect(musicBus)
 for(let j=0;j<2;j++){
  const audio=new Audio(),gain=ac.createGain()
  audio.preservesPitch=true;audio.webkitPreservesPitch=true
  ac.createMediaElementSource(audio).connect(gain).connect(filter)
  decks.push({audio,gain,track:-1})
 }
 song=decks[0].audio
 setInterval(score,100)
}
function blend(rate){
 const now=ac.currentTime
 for(const d of decks)if(Math.abs(d.audio.playbackRate-rate)>.003)d.audio.playbackRate=rate
 if(fade){
  const {old,next}=fade
  // Keep the outgoing track up until the incoming stream actually starts.
  if(song.readyState>=3&&!song.paused)fade.elapsed+=Math.min(.2,now-fade.time)
  fade.time=now
  const f=Math.min(1,fade.elapsed/3.5)
  old.gain.gain.setTargetAtTime(Math.cos(f*Math.PI/2),now,.055)
  next.gain.gain.setTargetAtTime(Math.sin(f*Math.PI/2),now,.055)
  if(f===1){
   old.audio.pause();fade=null
   if(wanted!==loadedSong)changeTrack(wanted)
  }
  return
 }
 const remaining=(song.duration-song.currentTime)/rate
 const i=(loadedSong+1)%songs.length
 if(remaining<14)prepare(decks.find(d=>d.audio!==song),i)
 if(song.ended||remaining<=4.4)changeTrack(wanted=i)
}
function score(){
 if(!song||phone||screenMode==='entry'||document.hidden||!sound.music)return
 const target=threat(game)
 // Danger rises quickly, then ebbs slowly as the ghost leaves the room.
 pressure+=(target-pressure)*(target>pressure?.22:.052)
 const rate=game.mode==='play'?.96+pressure*.24:1
 blend(rate)
 const t=ac.currentTime
 filter.frequency.setTargetAtTime(game.mode==='play'?6700+pressure*11500:17500,t,.25)
 const base=game.mode==='pause'?.09:game.mode==='draw'?.16:game.mode==='play'?.33+pressure*.10:.30
 const duck=t<duckUntil
 musicBus.gain.setTargetAtTime(base*(duck?.32:1),t,duck?.028:.26)
}
// Separate clips keep the cat audible over the short orchestral accents.
// Silas by Dan Crosby, CC BY-SA 3.0. Instrument credits and edits in README.
const clips={}
let nextSting=0
function loadRecordings(){
 for(const id of ['silas','sting','sting2','boo'])fetchClip(id)
}
// Ambience stays on the TV. The only proximity sound on a phone uses the
// same coarse fear band already sent to that keeper. No left/right cues.
const roomClips=['wood1','wood2','frame','glass','bell','tick','tock','voices','voices2','switch','arc']
const playerClips=['ghost','cry','breath','breath2']
function foley(id,gain,delay=0){
 if(!ac||!sound.effects||document.hidden||ac.state!=='running')return
 sample('foley/'+id,gain,delay)
}
let breathSeed,breathAt=0,breathVariant=0
function catBreath(seed,remaining,afraid){
 const elapsed=180-remaining
 if(seed!==breathSeed){breathSeed=seed;breathAt=0}
 if(!afraid||elapsed<breathAt)return
 breathAt=elapsed+6+Math.random()*5
 foley(breathVariant++%2?'breath2':'breath',.078)
}
let house
function houseSounds(state){
 const elapsed=180-state.time,second=Math.max(0,Math.ceil(state.time))
 if(house?.seed!==state.seed)house={seed:state.seed,second:180,visited:new Set(),scan:0,
  step:1.2,whisper:5,rattle:4,nearFrame:false,pending:null,wood:0,voice:0}
 const h=house
 if(second!==h.second){
  h.second=second
  if([120,60,30,0].includes(second))foley('bell',second===0?.16:.079)
  else if(second<=12)foley(second%2?'tick':'tock',.079)
 }
 if(elapsed<h.scan)return
 h.scan=elapsed+.12
 const cats=state.keepers.filter(p=>p.active)
 if(elapsed>=h.step&&cats.some(p=>p.walk&&!p.stun)){
  foley(h.wood++%2?'wood2':'wood1',.046)
  h.step=elapsed+3.5+Math.random()*5
 }
 // Only a TV-controlled cat needs its breathing here. Remote cats hear it privately.
 catBreath(state.seed,state.time,state.keepers.some((p,i)=>p.active&&!p.stun&&p.fear>=3&&(!state.human||pads[i]!=null)))
 // First crossing into a room, once per team. The ghost never triggers a whisper.
 for(const room of chambers){
  if(h.visited.has(room)||!cats.some(p=>p.x>=room.x&&p.x<room.x+room.w&&p.y>=room.y&&p.y<room.y+room.h))continue
  h.visited.add(room)
  if(elapsed<h.whisper)continue
  h.whisper=elapsed+13+Math.random()*6
  foley(h.voice++%2?'voices2':'voices',.057)
 }
 // A passing ghost can disturb a wall display. Wait a variable interval
 // before playing the rattle, independent of movement speed or distance.
 const g=state.ghost,near=art.some(o=>o.type<5&&dist(o,g)<245)
 if(near&&!h.nearFrame&&elapsed>=h.rattle&&Math.random()<.68){
  h.pending=elapsed+.75+Math.random()*1.65
  h.rattle=elapsed+12+Math.random()*9
 }
 h.nearFrame=near
 if(h.pending!=null&&elapsed>=h.pending){
  h.pending=null
  foley('frame',.051);foley('glass',.032,.074)
 }
}
function sample(id,level,delay=0){
 if(!clips[id])return
 const player=ac.createBufferSource(),gain=ac.createGain()
 player.buffer=clips[id];gain.gain.value=level
 player.connect(gain).connect(fxBus)
 player.start(ac.currentTime+.005+delay)
}
// Only the host and local practice need the weather recordings.
const thunderNames=['clap','strike','rumble','crack','dry']
let rainSource,rainGain,lastThunder='',thunderBag=[]
const pendingClips=new Set()
async function fetchClip(id){
 if(clips[id]||pendingClips.has(id))return
 pendingClips.add(id)
 try{
  const res=await fetch('audio/'+id+'.mp3')
  if(!res.ok)throw Error(res.status)
  clips[id]=await ac.decodeAudioData(await res.arrayBuffer())
  if(id==='rain')mixRain()
 }catch(err){console.warn('Audio unavailable',id,err)}
 finally{pendingClips.delete(id)}
}
function mixRain(){
 const active=!phone&&(screenMode==='room'||screenMode==='home'&&game.mode==='play')
 const audible=active&&sound.effects&&!document.hidden
 if(sound.effects&&(active||screenMode==='entry'||phone)){
  for(const id of playerClips)fetchClip('foley/'+id)
 }
 if(audible){
  for(const id of roomClips)fetchClip('foley/'+id)
  fetchClip('rain')
  for(const id of thunderNames)fetchClip(id)
  if(clips.rain&&!rainSource){
   rainSource=ac.createBufferSource();rainGain=ac.createGain()
   rainSource.buffer=clips.rain;rainSource.loop=true
   rainGain.gain.value=0;rainSource.connect(rainGain).connect(fxBus);rainSource.start()
  }
 }
 if(rainGain)rainGain.gain.setTargetAtTime(audible?(game.mode==='play'?.105:.065):0,ac.currentTime,.4)
}
function thunder(){
 if(phone)return
 if(!thunderBag.length)thunderBag=thunderNames.filter(id=>clips[id])
 if(!thunderBag.length)return
 const options=thunderBag.filter(id=>id!==lastThunder)
 const pool=options.length?options:thunderBag
 lastThunder=pool[Math.floor(Math.random()*pool.length)]
 thunderBag.splice(thunderBag.indexOf(lastThunder),1)
 sample(lastThunder,.38,.075)
}
function accent(hit){
 duckUntil=ac.currentTime+(hit?1.55:.48)
 score()
 // TV and ghost hear the cry on Boo. Only struck keepers hear it on their phones.
 if(!hit||handheld)foley('cry',.185)
 if(hit){
  foley('ghost',.42)
  sample(nextSting++%2?'sting2':'sting',.22)
  sample('silas',.58,.24)
 }else sample('boo',.34)
}
showSound()
document.addEventListener('visibilitychange',mix)
addEventListener('keydown',unlock,true)
addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.dataset.sound)return
 unlock(e)
 const back=['cancel','back','exitPad','prevCat'].includes(b.id)
 tone(back?520:680,.1,back?290:930)
 tone(back?330:1020,.17,back?260:980,.045)
},true)
onkeydown=e=>{
 if(e.target.dataset?.sound&&['Enter','Space'].includes(e.code))return
 if(e.code==='KeyM'&&!e.repeat&&e.target.tagName!=='INPUT'){if(keeperLive)$('padMap').click();else overview=!overview}
 if(e.target.tagName==='INPUT'){if(e.key==='Escape')leave();return}
 if(!phone&&game.mode==='lobby'){
 if(e.code==='Enter'&&screenMode==='entry'&&e.target.tagName==='BUTTON')return
 if(e.code==='Escape'){leave();return}
 if(screenMode==='gallery'&&['ArrowRight','ArrowLeft'].includes(e.code)){selectCat(e.code==='ArrowLeft'?-1:1);return}
 if(['ArrowUp','ArrowDown','Enter'].includes(e.code)){
 e.preventDefault()
 if(e.code==='Enter'&&screenMode==='room'&&e.target.tagName!=='BUTTON')start()
 else navigate(e.code==='Enter'?0:e.code==='ArrowUp'?-1:1)
 return}
 }
 unlock();keys[e.code]=true
 if(e.repeat||phone)return
 if(e.code==='Escape')reset('lobby')
 if(e.code==='KeyP')pause()
 if(e.code==='Enter'){e.preventDefault();if(game.mode==='pause')pause();else if(game.mode!=='play')start()}
 if(e.code==='Space')e.preventDefault()
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};actions={};joy={x:0,y:0}}
onpointerdown=unlock
addEventListener('touchend',unlock,{passive:true})
$('screen1').onpointermove=e=>{let r=e.target.getBoundingClientRect();mouse={x:(e.clientX-r.left)*VW/r.width,y:(e.clientY-r.top)*VH/r.height}}
for(let [name,action] of [['dash','d'],['boo','b'],['stick','move']]){
 const el=$(name)
 function drag(e){
 const r=el.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.max(r.width*.28,Math.hypot(x,y))
 joy={x:x/k,y:y/k};el.firstChild.style.transform='translate('+joy.x*58+'%,'+joy.y*58+'%)'
 }
 el.onpointerdown=e=>{usingPad=false;el.setPointerCapture(e.pointerId);if(action==='move')drag(e);else {actions[action]=true;send(ghostInput())}}
 el.onpointermove=e=>{if(action==='move'&&el.hasPointerCapture(e.pointerId))drag(e)}
 el.onlostpointercapture=()=>{if(action==='move'){joy={x:0,y:0};el.firstChild.style.transform=''}else actions[action]=false}
}
const key=k=>+!!keys[k],axis=(p,i)=>Math.abs(p?.axes[i])>.18?p.axes[i]:0,btn=(p,i)=>!!p?.buttons[i]?.pressed
let devices=[],prev={}
$('rules').onclick=()=>menu('how')
const screenButtons=document.querySelectorAll('button.expand')
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
let helpTimer
function screenLabel(){
 const on=isFull(),label=on?'Exit fullscreen':'Fullscreen'
 const path=on?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6'
 for(const btn of screenButtons){
  btn.title=label;btn.setAttribute('aria-label',label);btn.setAttribute('aria-pressed',String(on))
  btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg><span>'+label+'</span>'
 }
}
async function toggleScreen(){
 const root=document.documentElement,help=$('screenHelp')
 help.hidden=true;clearTimeout(helpTimer)
 try{
  if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
  screenLabel()
 }catch{
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
  help.textContent=navigator.standalone||matchMedia('(display-mode: standalone)').matches?'Already running as a home screen app.':ios?'For fullscreen, open this page in Safari, tap Share → Add to Home Screen, then launch it from there.':'Fullscreen is unavailable here. Open the game directly in your browser and use its fullscreen option.'
  help.hidden=false;helpTimer=setTimeout(()=>help.hidden=true,7000)
 }
}
for(const btn of screenButtons)btn.onclick=toggleScreen
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,screenLabel)
screenLabel()
let lastLineup=''
function updateStart(){
 $('start').disabled=!ready()
 $('start').textContent=ready()?'Start hunt  ▸':guests.some(Boolean)?'Waiting for player 2…':'Join with a phone…'
}
function lineup(){
 const state=seats.join(',')+'|'+guests.map(Boolean).join()+pads.join(',')+'-'+paired
 if(state===lastLineup)return
 lastLineup=state;updateStart()
 $('cast').innerHTML=seats.map((id,i)=>{
 const col=seatColor(i)
 const active=pads[i]!=null||guests[i]
 const name=guests[i]?'Phone':pads[i]!=null?'Pad '+(pads[i]+1):'Open'
 return '<div class="seat '+(active?'':'off')+'" style="--color:'+col+'"><canvas class=cat width=240 height=240></canvas><span class=breed></span><span>P'+(i+1)+' · '+name+'</span></div>'
 }).join('')
 $('cast').querySelectorAll('.breed').forEach((el,i)=>el.textContent=cats[seats[i]].name)
 portraits();$('ticket').classList.toggle('ready',ready())
 $('tip').textContent=playerCount()+' / 8 players · One random phone becomes the ghost · A joins as keeper'
}
function navigate(n){
 let buttons=[...document.querySelectorAll('aside button')].filter(b=>!b.disabled&&b.offsetWidth&&b.id!=='full')
 if(!$('full').hidden)buttons.push($('full'))
 const i=buttons.indexOf(document.activeElement)
 if(n===0)(buttons[i]||buttons[0])?.click()
 else {tone(490,.08,600);buttons[i<0?0:(i+n+buttons.length)%buttons.length]?.focus()}
}
function poll(){
 try{devices=Array.from(navigator.getGamepads?.()||[])}catch{devices=[]}
 let mapDown=devices.some(p=>btn(p,4))
 if(mapDown&&!prev.mapDown){if(keeperLive)$('padMap').click();else overview=!overview}
 prev.mapDown=mapDown
 if(phone)return
 pads=pads.map(i=>devices[i]?i:null)
 for(let p of devices)if(p){
 let i=p.index,old=prev[i]||{},now={a:btn(p,0),b:btn(p,1),start:btn(p,9),up:btn(p,12)||axis(p,1)<-.6,down:btn(p,13)||axis(p,1)>.6}
 prev[i]=now
 let a=now.a&&!old.a,b=now.b&&!old.b,go=now.start&&!old.start
 if(game.mode==='lobby'){
  if(now.up&&!old.up)navigate(-1)
  if(now.down&&!old.down)navigate(1)
  if(screenMode==='room'){
   if(b){if(pads.includes(i))pads[pads.indexOf(i)]=null;else leave()}
   if(a&&!pads.includes(i))addPad(i)
   else if(go)start()
   else if(a&&document.activeElement?.offsetWidth&&document.activeElement.tagName==='BUTTON')document.activeElement.click()
  }else if(b)leave()
  else if(a||go){
   if(screenMode==='home'&&document.activeElement===$('practice')&&!pads.includes(i))addPad(i)
   navigate(0)
  }
 }else{
 if(a&&!pads.includes(i))addPad(i)
 if(go){if(game.mode==='end')start();else pause()}
 if(b&&game.mode!=='play')reset('lobby')
 }
 }
}
function ghostInput(){
 let p=devices.find(Boolean),x=axis(p,0),y=axis(p,1)
 if(x||y||btn(p,0)||btn(p,1))usingPad=true
 if(!p)usingPad=false
 return {x:x||joy.x||key('KeyD')-key('KeyA'),y:y||joy.y||key('KeyS')-key('KeyW'),d:btn(p,0)||actions.d||keys.Space,b:btn(p,1)||actions.b||keys.KeyB}
}
function move(p,x,y,s){
 let k=s/Math.max(1,Math.hypot(x,y))
 let old=p.x,Y=p.y
 if(clear(p.x+x*k,p.y))p.x+=x*k
 if(clear(p.x,p.y+y*k))p.y+=y*k
 return Math.hypot(p.x-old,p.y-Y)
}
function clear(a,b){
 if(a<=38||a>=W-38||b<=38||b>=H-38)return false
 for(const [x,y] of [[18,0],[-18,0],[0,18],[0,-18],[13,13],[13,-13],[-13,13],[-13,-13]])if(!openAt(a+x,b+y))return false
 return true
}
// Phase to the furthest legal landing. Never simulate a tick inside a wall.
function phaseDash(g){
 const dx=Math.cos(g.a),dy=Math.sin(g.a)
 for(let reach=210;reach>=12;reach-=3){
  const x=g.x+dx*reach,y=g.y+dy*reach
  if(!clear(x,y))continue
  g.x=x;g.y=y;g.d=4
  return true
 }
 return false
}
// Ray intersection with the same path mask as movement.
function ray(p,a,max){
 const x=Math.cos(a),y=Math.sin(a)
 for(let d=0;d<max;d+=4)if(!openAt(p.x+x*d,p.y+y*d))return d
 return max
}
function tick(dt){
 let g=game.ghost,k=game.keepers
 game.time-=dt;ride(dt);flicker(dt)
 g.d=Math.max(0,g.d-dt);g.b=Math.max(0,g.b-dt)
 let input=performance.now()-lastInput<400?remote:{}
 if(game.human)remote={x:remote.x,y:remote.y}
 if(!game.human)input=bot(g,k)
 if(input.x||input.y)g.a=Math.atan2(input.y,input.x)
 if(input.d&&!g.d&&phaseDash(g))effect('dash')
 else move(g,input.x||0,input.y||0,dt*pace.ghost)
 if(input.b&&!g.b){
 g.b=7;effect('boo')
 let hit=false
 for(let p of k)if(p.active&&dist(p,g)<135&&ray(g,Math.atan2(p.y-g.y,p.x-g.x),135)>=dist(p,g)){p.stun=2;hit=true}
 if(hit)effect('scare')
 }
 let count=0,reveal=0,clearSight=false
 k.forEach((p,i)=>{
 let pad=devices[pads[i]],guest=guests[i],active=(!game.human&&i===0)||!!pad||!!guest
 p.fear=active?fearLevel(dist(p,g)):0
 p.active=active;p.stun=Math.max(0,p.stun-dt)
 if(!active||p.stun)return
 let x=axis(pad,0),y=axis(pad,1),u=axis(pad,2),v=axis(pad,3)
 if(guest&&performance.now()-guest.at<400)({x,y,u,v}=guest.input)
 if(!game.human&&!i&&!guest){x||=key('KeyD')-key('KeyA');y||=key('KeyS')-key('KeyW');u||=key('ArrowRight')-key('ArrowLeft');v||=key('ArrowDown')-key('ArrowUp')}
 p.focus=guest?performance.now()-guest.at<400&&!!guest.input.focus:btn(pad,7)||(!i&&keys.Space)
 p.walk=move(p,x,y,dt*(p.focus?pace.focus:pace.keeper))>.01
 if(u||v){p.a=Math.atan2(v,u);if(!i)mouse=null}
 else if(!game.human&&!i&&!guest&&mouse)p.a=Math.atan2(mouse.y/(cam.z*tilt)+cam.y-p.y,mouse.x/cam.z+cam.x-p.x)
 else if(x||y)p.a=Math.atan2(y,x)
 let a=Math.atan2(g.y-p.y,g.x-p.x),d=dist(p,g)
 const {range,half}=lensFor(p)
 if(ray(p,a,d)<d)return
 clearSight=true
 const angle=Math.acos(Math.min(1,Math.cos(a-p.a)))
 const offset=Math.max(d-range,(angle-half)*Math.max(d,65))
 const level=Math.max(0,Math.min(1,(44-offset)/85))
 reveal=Math.max(reveal,level*level*(3-2*level))
 if(angle<half&&d<=range)count+=p.focus?1.6:1
 })
 if(count&&!game.lit)effect('beam')
 game.lit=count>0
 game.charge=Math.min(4,game.charge+count*dt)
 game.mist=clearSight?game.mist+(reveal-game.mist)*(1-Math.exp(-dt*(reveal>game.mist?14:6))):0
 if(game.mist<.01)game.mist=0
 houseSounds(game)
 objectives(dt)
}
function beam(p){
 const {range:r,half:f}=lensFor(p)
 const cone=conePath(p,f,r,84)
 c.save();c.clip(cone);c.globalCompositeOperation='screen'
 const color=c.createRadialGradient(p.x,p.y,9,p.x,p.y,r)
 color.addColorStop(0,'#fffce2');color.addColorStop(.34,'#ffdc8cb0')
 color.addColorStop(.78,'#ffc47163');color.addColorStop(1,'#ffbb4220')
 c.fillStyle=color;c.fill(cone)
 // A soft core with a brighter spot where the beam meets the first surface.
 const reach=ray(p,p.a,r),cs=Math.cos(p.a),sn=Math.sin(p.a)
 c.translate(p.x,p.y);c.rotate(p.a)
 c.scale(1,f*.72)
 glow(reach*.75,0,reach*.78,p.focus?'#fff4ceb0':'#ffe49d88')
 glow(reach,0,Math.min(103,reach*.44),reach<r?'#fff5c9ef':'#ffe9ae6e')
 c.restore()
}
function caughtSpirit(g,t,alpha){
 const x=g.x,y=g.y-51
 c.save();c.globalAlpha=alpha
 const energy=gentle.matches?0:Math.sin(t*.019)
 glow(x,y,142+energy*12,'#ffd17084')
 for(let j=0;j<12;j++){
  const angle=j*T/12+.2*energy,phase=gentle.matches?.55:(t/590+j*.379)%1
  const radius=57+phase*60,dx=Math.cos(angle),dy=Math.sin(angle)
  const u=x+dx*radius,v=y+dy*radius
  c.globalAlpha=alpha*Math.sin(phase*Math.PI)
  line(u,v,u+dx*13,v+dy*13,'#fff1b1',4)
  dot(u,v,3,'#fff')
 }
 c.restore()
}
function sculpture({x,y,type},t){
 if(type===9){
  box(x-78,y-85,156,104,'#192e38',5)
  for(const i of [-1,1])for(const j of [-1,1])box(x+i*34-29,y-55+j*21,58,36,'#acdcf8')
  return
 }
 if(type>=5){portrait(c,10+(type%4),x,y-47,111);return}
 slab(x-80,y-26,160,52,0,55,type===2?'#873846':'#734127','#3f2425','#221719')
 if(type===0)for(let j=0;j<14;j++)box(x-68+j*11,y-9,9,28,['#695944','#833446','#397070'][j%3])
 if(type===1)for(let j=0;j<20;j++)box(x-61+j*7,y-27,6,14,'#ffedcc')
 if(type===2)for(let j of [-1,1])box(x+j*36-32,y-50,64,37,'#a44450',7)
 if(type===4)portrait(c,9,x+30,y-81,81)
}
function drawSeal(s,t){
 const {x,y,v,owner}=s,col=owner<0?violet:owner>0?lime:'#fff1c1'
 glow(x,y,150,owner?col+'80':'#6aeccd64')
 dot(x,y,86,col,3)
 dot(x,y,76,'#0b1415b0');dot(x,y,67,'#cca979',2)
 for(let k=0;k<12;k++){
  let a=k*T/12+t/6300
  dot(x+78*Math.cos(a),y+78*Math.sin(a),4,col)
 }
 if(v&&(v>0||owner||(phone&&!handheld)||game.lit)){
  c.beginPath();c.arc(x,y,79,-Math.PI/2,T*Math.abs(v)-Math.PI/2)
  c.lineWidth=12;c.strokeStyle=v>0?lime:violet;c.stroke()
 }
 if(!engine||owner)portrait(c,owner>0?9:owner<0?8:14,x,y-10+6*Math.sin(t/330+s.i),105)
}
function keeper(p,i,t){
 const col=seatColor(i),{x,y,a}=p
 c.save();c.translate(x,y)
 glow(0,0,111,'#ffba5066')
 c.save();c.scale(1,.5);dot(0,2,40,'#040916bb');dot(0,2,42,col,5);c.restore()
 const step=p.walk?Math.sin(t/72):0
 c.save()
 if(p.stun){
  const {jump,shake,squash}=fright(p.stun)
  c.translate(4*shake,-jump*84);c.scale(1-squash*.5,1+squash);c.rotate(shake*.13)
 }
 if(p.fear&&!p.stun){const w=shiver(p,t);c.translate(w*5,0);c.rotate(w*.15)}
 c.rotate(step*.085)
 if(Math.cos(a)<0)c.scale(-1,1)
 catPortrait(c,seats[i],-4,-39-Math.abs(step)*6,111,98)
 c.restore()
 const ax=Math.cos(a)*49,ay=Math.sin(a)*43-13
 if(!p.stun){glow(ax,ay,56,'#ffc857bb');portrait(c,9,ax,ay,47,40);glow(ax,ay,23,'#ffdd787e')}
 else label('✧ ✧',0,36,26)
 c.restore()
 if(game.keepers.filter(k=>k.active).length>1){
  let Y=y<133?y+39:y-113
  dot(x,Y,22,'#0c1018');dot(x,Y,19,col)
  label(i+1,x,Y+10,27,'#171117')
 }
}
function spirit(g,t){
 const hit=game.lit&&!gentle.matches
 const h=g.y-39+Math.sin(t/270)*11-(hit?14:0)
 glow(g.x,h,150,'#82efdbbc')
 for(let j=0;j<9;j++)dot(g.x+Math.sin(j*19+t/790)*60,h+60-(j*41+t/24)%120,2,'#e8ffefbe')
 c.save();c.translate(g.x+(hit?6*Math.sin(t*.044):0),h)
 c.rotate(hit?.15*Math.sin(t*.026):.04*Math.sin(t*.004))
 for(const side of [-1,1])poly([[side*11,-30],[side*36,-62],[side*33,-20]],'#88e4d7')
 dot(0,0,43,hit?'#ffedc1':'#bbfff0')
 for(let j=0;j<6;j++)dot(-35+j*14,32+6*Math.sin(j+t*.009),15,'#78dacf')
 c.save();c.translate(Math.cos(g.a)*10,Math.sin(g.a)*8)
 dot(0,-5,31,'#152438')
 for(let i of [-1,1]){
  if(hit)line(i*8,-8,i*21,-14,'#fff4bf',5)
  else {c.beginPath();c.ellipse(i*13,-8,5,10,0,0,T);c.fillStyle='#ffefb7';c.fill()}
 }
 dot(0,6,hit?6:3,'#95fff1')
 c.restore()
 for(const i of [-1,1])dot(i*(hit?28:46),hit?-6:16,10,'#d6fff7')
 poly([[0,24],[7,33],[0,43],[-7,33]],'#ffbc56')
 c.restore()
}
function camera(team,dt,ghost){
 if(!phone&&game.human&&!overview){
  // Give spectators a stable cutaway of the entire house.
  cam.z=Math.min((VW-128)/W,(VH-92)/(H*tilt))
  cam.x=(W-VW/cam.z)/2;cam.y=(H-VH/(cam.z*tilt))/2-40
  return
 }
 if(handheld){
  const p=game.keepers[remoteSlot],ease=cam.z?1-Math.exp(-dt*12):1
  cam.z=innerHeight>innerWidth?1.48:1.86
  const w=VW/cam.z,h=VH/(cam.z*tilt)
  // Allow margins at the museum boundary so portrait cropping never loses the cat.
  const look=innerHeight>innerWidth?54:92
  cam.x+=((p.x+Math.cos(p.a)*look-w/2)-cam.x)*ease
  cam.y+=((p.y+Math.sin(p.a)*56-h/2)-cam.y)*ease
  return
 }
 const points=phone?[ghost]:team
 if(!points.length)points.push({x:W/2,y:H/2})
 let xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const l=Math.min(...xs),r=Math.max(...xs),a=Math.min(...ys),b=Math.max(...ys)
 let full=(!phone&&game.human?false:overview)||game.mode==='end'
 const margin=phone?145:0
 let z=full?(phone?Math.min(VW/(W+margin*2),VH/((H+margin*2)*tilt)):VW/W):Math.min(VW/(r-l+865),VH/((b-a+620)*tilt),phone?1.65:1.73)
 if(!phone)z=Math.max(VW/W,z)
 let ease=cam.z?Math.min(1,dt*6):1
 cam.z=cam.z>z?z:cam.z+(z-cam.z)*ease
 let w=VW/cam.z,h=VH/(cam.z*tilt)
 cam.x=Math.max(-margin,Math.min(W+margin-w,cam.x+((r+l-w)/2-cam.x)*ease))
 cam.y=Math.max(-margin,Math.min(H+margin-h,cam.y+((b+a-h)/2-cam.y)*ease))
 if(phone&&full){cam.x=(W-w)/2;cam.y=(H-h)/2}
}
// A private heading marker stays locked to the dash direction, even at rest.
function ghostHeading(g){
 c.save();c.translate(g.x,g.y-44)
 c.rotate(g.a)
 const d=101
 glow(d-12,0,35,'#4effcd9e')
 c.beginPath();c.moveTo(d,0);c.lineTo(d-27,-15);c.lineTo(d-20,0);c.lineTo(d-27,15);c.closePath()
 c.lineJoin='round';c.strokeStyle='#082b32';c.lineWidth=6;c.stroke()
 c.fillStyle=g.d?'#a5dcd5':'#fff2af';c.fill();c.restore()
}
function radar(team,game){
 if(cam.z<=VW/W+.015)return
 let f=phone?.099:.091,w=W*f,h=H*f,x=VW-w-25,y=23
 if(team.some(p=>(p.x-cam.x)*cam.z>x-85&&(p.y-cam.y)*cam.z*tilt<y+h+100))x=25
 c.save();c.translate(x,y);c.scale(f,f)
 box(-90,-90,W+180,H+180,'#05161aeb',50)
 tracePark(c)
 for(let s of game.seals){c.save();c.translate(s.x,s.y);c.rotate(.785);box(-59,-59,118,118,s.owner===1?lime:s.owner?violet:'#fff');c.restore()}
 for(let p of team)dot(p.x,p.y,64,seatColor(game.keepers.indexOf(p)))
 if(phone&&!handheld){
  const g=game.ghost
  c.save();c.translate(g.x,g.y);c.rotate(g.a)
  dot(0,0,86,violet);poly([[70,0],[-40,-44],[-17,0],[-40,44]],'#09292a')
  c.restore()
 }
 c.strokeStyle='#ffffff92';c.lineWidth=13;c.strokeRect(cam.x,cam.y,VW/cam.z,VH/(cam.z*tilt))
 c.restore()
}
function draw(t,dt,gameView=game){
 const game=gameView
 let {mode,keepers,ghost:g}=game
 const show=handheld?game.mist:phone||mode==='end'?1:visibleGhost(game)
 box(0,0,VW,VH,'#040b12')
 if(!tried&&getEngine())paintFloor()
 if(seedSeen!==game.seed){generate(game.seed);paintFloor()}
 let team=keepers.filter(p=>p.active)
 camera(team,dt,game.ghost)
 c.save();c.scale(cam.z,cam.z*tilt);c.translate(-cam.x,-cam.y)
 c.drawImage(bg,0,0)
 if(typeof scenery!=='undefined'&&plates[parks[game.seed%parks.length].image]?.naturalWidth)
  scenery.draw(c,game.seed%parks.length,gentle.matches?0:180-game.time,cam)
 // Thin bands of drifting mist in the window light.
 for(const room of chambers){
  const x=room.window,y=room.y
  if(x+380<cam.x||x-380>cam.x+VW/cam.z||y+480<cam.y||y>cam.y+VH/(cam.z*tilt))continue
  c.save();c.translate(x,y+164);c.scale(1,.45)
  for(let i=0;i<3;i++)glow(Math.sin(t/5200+i+x)*129,Math.cos(i*3+y+t/7200)*136,210,'#a4d6ff16')
  c.restore()
 }
 platforms()
 for(let [x,y] of lamps){
  if(x<cam.x-140||x>cam.x+VW/cam.z+140||y<cam.y-130||y>cam.y+VH/(cam.z*tilt)+140)continue

  glow(x,y,42+5*Math.sin(x+t*.007)+3*Math.sin(y+t*.018),'#ffb838aa')
  dot(x,y,5,'#fff3b2')
 }
 for(let k=0;k<230;k++){
  let a=(k*417.71+Math.sin(t/3400+k)*29)%W,b=(k*175.43+H-t*.007%H)%H
  dot(a,b,2,'#ffeab873')
 }

 for(let s of game.seals)drawSeal(s,t)

 for(let p of team)if(!p.stun&&(!handheld||dist(p,keepers[remoteSlot])<800))beam(p)
 if(g.b>6.4)dot(g.x,g.y,(7-g.b)*225,violet,5)
 if(engine){
  for(let p of team){
   let col=seatColor(keepers.indexOf(p))
   glow(p.x,p.y,110,col+'44')
   dot(p.x,p.y,46,'#02061580');dot(p.x,p.y,47,col,4)
  }
  if(show){c.globalAlpha=show;glow(g.x,g.y,145,'#71ffdcaa');c.globalAlpha=1}
  c.restore()
  engine.play(c,game,cam,tilt,emptyScenery,emptyScenery,emptyScenery,show,t)
  c.save();c.scale(cam.z,cam.z*tilt);c.translate(-cam.x,-cam.y)
  for(let p of team){
   let i=keepers.indexOf(p),col=seatColor(i),y=p.y<123?p.y+48:p.y-99
   if(p.stun)y-=fright(p.stun).jump*70
   if(handheld&&i===remoteSlot){glow(p.x,y,32,col+"bb");label("YOU",p.x,y,23,"#fff2ca")}
   else if(team.length>1||p.stun){dot(p.x,y,22,'#0c1018');dot(p.x,y,19,col);label(p.stun?'✧':i+1,p.x,y+10,27,'#171117')}
   if(!p.stun)glow(p.x+Math.cos(p.a)*52,p.y+Math.sin(p.a)*49-21,32,'#ffe98dad')
  }
 }else{
 keepers.forEach((p,i)=>{if(p.active)keeper(p,i,t)})
 if(show){c.globalAlpha=show;spirit(g,t);c.globalAlpha=1}
 }
 c.restore()
 if((!phone||handheld)&&mode!=='end')fog(handheld?[keepers[remoteSlot]]:team,show)
 lightRooms()
 c.save();c.scale(cam.z,cam.z*tilt);c.translate(-cam.x,-cam.y)
 if(phone&&!handheld&&g.d>3.62&&!gentle.matches){
  const fade=(g.d-3.62)/.38
  c.save();c.globalAlpha=fade
  for(let j=1;j<=8;j++){
   const x=g.x-Math.cos(g.a)*j*21,y=g.y-Math.sin(g.a)*j*21-37+Math.sin(j)*9
   glow(x,y,48-j*3,'#75ffdfb0');dot(x,y,9-j,'#dcfff4')
  }
  dot(g.x,g.y,(1-fade)*95+26,mint,4);c.restore()
 }
 if(show&&game.lit)caughtSpirit(g,t,show)
 if(phone&&!handheld&&mode==='play')ghostHeading(g)
 if(mode==='play'&&(!phone||handheld))for(const p of handheld?[keepers[remoteSlot]]:team)warning(p,t)
 c.restore()
 if(!handheld){radar(team,game);paintHUD()}
 if(mode==='play')huntCue(game,team,t)
}
// Use only the current viewer's snapshot, including redacted keeper frames.
function huntCue(view,team,t){
 const ghost=phone&&!handheld
 const open=view.seals.filter(s=>!s.owner)
 const player=ghost?view.ghost:handheld?view.keepers[remoteSlot]:team[0]
 if(!player||!open.length)return
 const here=open.find(s=>dist(player,s)<88)
 const final=open.length===1
 let msg=''
 if(view.time>177)msg=ghost?'YOU ARE THE GHOST  ·  Dash through walls':handheld?'KEEPER  ·  Hold rings or catch the ghost':'Hold three rings or catch the ghost'
 else if(here&&(ghost||handheld||!view.human)){
  const amount=here.v*(ghost?-1:1)
  msg=ghost&&view.lit?'In the light!':player.stun?'Stunned':amount<0?'Clearing seal':(ghost?'Haunting ':'Restoring ')+Math.floor(amount*100)+'%'
 }else if(final)msg='Final seal'
 if(final&&!here){
  const s=open[0],dx=(s.x-cam.x)*cam.z-VW/2,dy=(s.y-cam.y)*cam.z*tilt-VH/2
  const scale=Math.max(1,Math.abs(dx)/(VW/2-85),Math.abs(dy)/(VH/2-115))
  const x=VW/2+dx/scale,y=VH/2+dy/scale
  c.save();c.translate(x,y);c.rotate(scale>1?Math.atan2(dy,dx):Math.PI/2)
  const a=scale>1?0:-123+(gentle.matches?0:8*Math.sin(t/250))
  glow(a,0,64,'#ffbf3bcc');c.fillStyle='#fff2ad'
  c.beginPath();c.moveTo(a+24,0);c.lineTo(a-17,24);c.lineTo(a-7,0);c.lineTo(a-17,-24);c.fill();c.restore()
 }
 if(msg){
  const width=msg.length*20+65
  box((VW-width)/2,75,width,64,'#09181bf2',26)
  label(msg,VW/2,119,32,ghost?mint:'#ffe4a9')
 }

}

$('mapView').onclick=()=>{overview=!overview}
// Independent clocks for input, per-connection snapshots and low-rate probes.
let nextDisplay=0
setInterval(()=>{
 if(!peer)return
 const now=performance.now()
 if(screenMode==='room'){
  updateSeats(now)
  if(channel&&now-lastPacket>3500)pauseForGhost()
 }
 if(now>=nextDisplay){displayNetwork(now);nextDisplay=now+500}
 if(channel&&now-lastPacket>10000)return lost(channel)
 if(!channel)return
 probe(channel,now)
 const level=quality(channel,now),n=linkState(channel)
 if(phone){
  const input=handheld?controllerInput():ghostInput()
  for(const k of ['x','y','u','v'])if(k in input)input[k]=Math.round(input[k]*100)/100
  const key=JSON.stringify(input)
  const stop=!(input.x||input.y||input.u||input.v)
  if((now>=nextSend||key!==latest&&(stop||now>=n.due))&&send(input)){
   latest=key;nextSend=now+140;n.due=now+[20,40,60][level]
  }
 }else if(paired&&(now>=nextSend||latest!==game.mode)){
  if(publish(channel,game)){
   latest=game.mode;nextSend=now+(game.mode==='play'?[40,60,100][level]:350)
  }
 }
},20)
let last=0,prior=0,mixedMode
function loop(now){
 let dt=Math.min(.05,(now-last)/1000);last=now
 poll()
 if(ritual){
  rollDraw(now);prior=now
  requestAnimationFrame(loop);return
 }
 if(mixedMode!==game.mode){mixedMode=game.mode;mix()}
 if(!phone&&game.mode==='play'&&game.human&&!hasKeepers()){game.mode='pause';emptyPause=true}
 if(!phone&&emptyPause&&game.mode==='pause'&&ready()&&now-lastPacket<1500){emptyPause=false;game.mode='play'}
 if(!phone&&game.mode==='play'){
  let left=Math.min(.2,(now-(prior||now))/1000)
  while(left>0&&game.mode==='play'){let step=Math.min(left,.035);tick(step);left-=step}
 }
 prior=now
 if(handheld){chartLoop(now,dt);requestAnimationFrame(loop);return}
 let m=game.mode,L=m==='lobby',waiting=phone&&(!paired||L||!game.human)
 $('mapView').textContent=!phone&&game.human?(overview?'Map':'Follow'):'Map'
 $('ghostBuzz').hidden=!phone||!navigator.vibrate
 $('back').textContent=phone?'Leave':'Lobby · Esc'
 app.className=phone?'phone':L?'lobby':''
 $('role').textContent=phone?'Ghost · Avoid light':game.human?'Keepers':'Practice hunt'
 $('modal').hidden=!(waiting||m==='end'||m==='pause')
 $('again').hidden=phone
 $('touch').hidden=!phone||waiting||usingPad||m!=='play'
 if(!$('modal').hidden){
 $('sub').textContent=waiting?'Stay on diamonds to haunt three seals · Avoid light':m==='pause'?'Intermission':game.reason
 $('result').textContent=waiting?(!paired?'Waiting for TV':'Ready · Waiting for start'):m==='pause'?(game.human&&!ready()?'Rejoin · '+code:'Paused'):game.won?'Keepers win!':'Ghost wins!'
 $('again').textContent=m==='pause'?'Resume':'Play again'
 }
 for(let [id,v] of [['dash',game.ghost.d],['boo',game.ghost.b]])$(id).textContent=v?Math.ceil(v):id==='dash'?'Dash':'Boo!'
 if(!phone&&L){if(screenMode==='room')lineup();else if(screenMode==='gallery')gallery(now)}else draw(now,dt,phone?phoneView(dt):game);requestAnimationFrame(loop)
}
function setInvite(value){
 const url=new URL(location.href)
 if(!value)url.searchParams.delete('room')
 url.hash=value?'join='+value:''
 try{history.replaceState(null,'',url)}catch{}
}
function readInvite(){
 if(peer||joiningRoom||game.mode!=='lobby'||!['home','entry'].includes(screenMode))return
 const value=new URLSearchParams(location.hash.slice(1)).get('join')||new URLSearchParams(location.search).get('room')
 if(!/^[a-z0-9]{6}$/i.test(value||''))return
 const autoCode=value.toUpperCase()
 $('code').value=autoCode;menu('entry')
 const saved=savedSeat()
 if(saved?.code===autoCode)openRoom(false)
}
addEventListener('hashchange',readInvite)
readInvite()
requestAnimationFrame(loop)
