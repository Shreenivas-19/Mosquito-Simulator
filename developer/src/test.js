import {View} from './view'
import {Game} from './game'
import {defaults} from './content'
let v
window.run=(i,m=0,watch=false)=>{
 v??=new View()
 let g=new Game(v,structuredClone(defaults),{award(){},audio:{fx(){}}},m,i)
 let k=g.keys;k.add('KeyG')
 let log=[],last=''
 for(let s=0;s<20200&&!g.done;s++){
 if(g.type==='final'&&g.buzzed.size===7){
  k.delete('KeyG');k.add('KeyW')
  // Aim for centre of the closest safe roof, then circle.
  if(g.pos.x<22)g.aim(g.pos.z<-3?new (g.pos.constructor)(25,1.88,-6):new (g.pos.constructor)(25,1.88,0),.25)
  else{g.yaw+=.035;g.pitch=(1.78-g.pos.y)*.38}
 }
 if(g.web>0&&s%5===0)g.key('KeyX')
 if(g.attack&&g.attack.wind<.51)g.key('KeyX')
 if((g.range<1.18||g.type==='rescue')&&['feed','low','rescue'].includes(g.type))k.add('KeyF')
 if(g.range<1.89&&s%12===0&&g.near===g.focus)g.key('KeyB')
 if(g.type==='land'&&g.pos.distanceTo(g.goal)<.45)g.key('KeyE')
 if(g.type==='human'&&s%16===0)g.key('KeyF')
 if(s%90===0)last=[g.t.toFixed(1),g.room,g.progress,g.pos.toArray().map(n=>n.toFixed(2)),g.guide?.toArray().map(n=>n.toFixed(2)),g.hp,g.near?.i,g.energy.toFixed(0)].join(' ')
 if(watch&&s%90===0)log.push(last)
 g.step(1/60)
 }
 return [i,g.name,g.done,g.cause,Math.round(g.t),g.hp,g.done===1?'':last,...log]
}
