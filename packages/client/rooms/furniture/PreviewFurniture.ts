import * as PIXI from 'pixi.js-legacy'
import RoomScene from '../RoomScene'
import TilesContainer from '../containers/tiles/TilesContainer'

export const layout = [
    { x:1, y:1, type:'armchair' }, { x:2, y:1, type:'armchair' },
    { x:4, y:3, type:'table' }, { x:7, y:1, type:'plant' },
    { x:1, y:5, type:'bookshelf' }, { x:8, y:6, type:'plant' }
]
export default class PreviewFurniture extends PIXI.Sprite {
    constructor(room: RoomScene, item: typeof layout[0]) {
        const c = document.createElement('canvas')
        c.width=64; c.height=96
        const ctx=c.getContext('2d')
        // Draw directly at native pixel resolution, with the room's 2:1 projection.
        const p=(x:number,y:number,z:number)=>[32+(x-y)*24,80+(x+y)*12-z]
        const poly=(color:string, points:number[][])=>{
            ctx.fillStyle=color;ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fill()
        }
        const box=(x:number,y:number,w:number,d:number,z:number,h:number,colors:string[])=>{
            const a=p(x,y,z),b=p(x+w,y,z),cc=p(x+w,y+d,z),dd=p(x,y+d,z)
            const A=p(x,y,z+h),B=p(x+w,y,z+h),C=p(x+w,y+d,z+h),D=p(x,y+d,z+h)
            poly(colors[1],[D,C,cc,dd]);poly(colors[2],[B,C,cc,b]);poly(colors[0],[A,B,C,D])
        }
        poly('rgba(29,26,25,0.22)',[p(-.48,-.48,0),p(.48,-.48,0),p(.48,.48,0),p(-.48,.48,0)])
        const wood=['#ba9669','#805c42','#684631']
        const fabric=['#80aaa0','#4d8179','#3c655f']
        if(item.type==='armchair'){
            box(-.43,-.43,.86,.86,0,5,wood)
            box(-.43,-.43,.86,.86,5,10,fabric)
            box(-.43,-.43,.86,.19,15,26,fabric)
            box(-.43,-.24,.16,.67,15,12,fabric)
            box(.27,-.24,.16,.67,15,12,fabric)
            box(-.26,-.22,.52,.56,15,4,['#a7c9b7','#67978b','#537e71'])
        } else if(item.type==='table'){
            for(const x of [-.32,.22])for(const y of [-.32,.22])box(x,y,.10,.10,0,22,wood)
            box(-.45,-.45,.9,.9,22,5,wood)
            box(-.13,-.1,.25,.22,27,3,['#ece5d2','#ada994','#928c7d'])
            box(.14,.10,.12,.12,27,7,['#d6c9b3','#a6947c','#8f7d68'])
        } else if(item.type==='bookshelf'){
            box(-.4,-.28,.8,.56,0,5,wood)
            box(-.4,-.28,.8,.12,5,48,wood)
            box(-.4,-.16,.10,.44,5,48,wood)
            box(.3,-.16,.10,.44,5,48,wood)
            for(const z of [8,26]){
                box(-.3,-.16,.6,.44,z,3,wood)
                for(let i=0;i<4;i++)box(-.27+i*.13,-.10,.1,.22,z+3,10+i%2*3,[['#b86e56','#718e9b','#d5bd75','#84976f'][i],'#645e56','#4f4d48'])
            }
            box(-.4,-.28,.8,.56,53,4,wood)
        } else {
            box(-.23,-.23,.46,.46,0,13,['#bc8a67','#97674d','#79513c'])
            box(-.18,-.18,.36,.36,13,2,['#594637','#594637','#594637'])
            box(-.035,-.035,.07,.07,15,25,['#75965b','#536a43','#405635'])
            const leaves=['#80a867','#568552','#416d49']
            box(-.39,-.1,.45,.2,27,6,leaves);box(-.03,-.32,.22,.39,34,6,leaves)
            box(.02,.03,.35,.22,22,6,leaves);box(-.10,-.10,.2,.2,43,7,leaves)
        }
        const texture=PIXI.Texture.from(c);texture.baseTexture.scaleMode=PIXI.SCALE_MODES.NEAREST
        super(texture)
        this.anchor.set(.5,80/96)
        const pos=room.map.getTilePositionAt(item.x,item.y)
        this.position.set(TilesContainer.getScreenX(pos)+32,TilesContainer.getScreenY(pos)+16)
        this.zIndex=this.y
    }
}
