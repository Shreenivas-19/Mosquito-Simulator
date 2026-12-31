const esbuild = require('esbuild')
const assert = require('node:assert/strict')
const source = require('node:fs')
  .readFileSync('src/test.js', 'utf8')
  .replace(
    "import {View} from './view'",
    `
import * as T from 'three'
import {world} from './world'
import {person,lizard} from './model'
class View{
 constructor(){
 let s=new T.Scene()
 Object.assign(this,world(s))
 this.people=Array.from({length:7},(_,i)=>person(s,i))
 this.lizards=Array.from({length:3},()=>lizard(s))
 this.shadows=this.people.map(()=>({}))
 this.ren={}
 this.sparks=[];this.shutters=[];this.aid=new T.Group();this.rain={};this.fly=new T.Group();this.smoke=new T.Group();this.spider={};this.gate={}
 }
 setSkin(){}
 flash(){}
 raycast(a,b){
 let dir=b.clone().sub(a),len=dir.length()
 if(!len)return 0
 let r=new T.Ray(a,dir.normalize()),v=new T.Vector3()
 for(let box of this.blocks)if(r.intersectBox(box,v))len=Math.min(len,v.distanceTo(a))
 return len
 }
}
Game.prototype.draw=()=>{}
`,
  )
let js = esbuild.buildSync({
  stdin: { contents: source, resolveDir: './src' },
  bundle: true,
  platform: 'node',
  write: false,
}).outputFiles[0].text
global.window = {}
const ctx = new Proxy(
  {
    createRadialGradient() {
      return { addColorStop() {} }
    },
  },
  { get: (t, k) => t[k] || (() => {}) },
)
global.document = { createElement: () => ({ getContext: () => ctx }) }
new Function(js)()
for (let i = 0; i < 30; i++) {
  let r = window.run(i)
  console.log(...r)
  assert.equal(r[2], 1)
}
for (let j of [5, 7]) assert.equal(window.run(0, j)[2], 1)
console.log('30 missions, time attack and human challenge passed')
