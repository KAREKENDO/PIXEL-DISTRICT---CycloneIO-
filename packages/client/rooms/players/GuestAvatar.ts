import * as PIXI from 'pixi.js-legacy'
import RoomScene from '../RoomScene'
import TilesContainer from '../containers/tiles/TilesContainer'
import { HeightMapPosition } from '../map/HeightMap'

/** Original local preview avatar. No external artwork or database dependency. */
export default class GuestAvatar extends PIXI.Sprite {
    private cell: HeightMapPosition
    private route: HeightMapPosition[] = []
    private target: HeightMapPosition | null = null
    private elapsed = 0
    private frame = 0
    private facing = 1
    private back = false
    private frames: PIXI.Texture[] = []
    private readonly room: RoomScene
    private readonly canvas: HTMLCanvasElement
    private readonly occupied: Set<string>
    public constructor(room: RoomScene, canvas: HTMLCanvasElement, occupied: Set<string>) {
        super(PIXI.Texture.EMPTY)
        this.room = room
        this.canvas = canvas
        this.occupied = occupied
        this.cell = room.map.getTilePositionAt(3, 3) || room.map.tilePositions[0]
        this.anchor.set(0.5, 1)
        for (const back of [false, true]) {
            for (let i = 0; i < 4; i++) this.frames.push(this.makeFrame(i, back))
        }
        this.texture = this.frames[0]
        this.position.copyFrom(this.point(this.cell))
        this.report()
    }
    private point(p: HeightMapPosition): PIXI.Point {
        return new PIXI.Point(TilesContainer.getScreenX(p)+32, TilesContainer.getScreenY(p)+16)
    }
    private report() {
        this.canvas.dataset.guestTile = this.cell.x + ',' + this.cell.y
        this.canvas.dataset.guestMoving = String(!!this.target || this.route.length > 0)
    }
    public walkTo(destination: HeightMapPosition): void {
        const start = this.target || this.cell
        const key = (p: HeightMapPosition) => p.x + ',' + p.y
        if (this.occupied.has(key(destination))) return
        const queue = [start]
        const parent = new Map<string, HeightMapPosition>()
        const seen = new Set([key(start)])
        for (let i=0; i<queue.length; i++) {
            const p = queue[i]
            if (key(p) === key(destination)) {
                const result: HeightMapPosition[] = []
                let next = p
                while (key(next) !== key(start)) {
                    result.unshift(next)
                    next = parent.get(key(next))
                }
                this.route = result
                this.canvas.dataset.guestRoute = result.map(key).join(';')
                this.report()
                return
            }
            for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                const n = this.room.map.getTilePositionAt(p.x+dx,p.y+dy)
                if (!n || n.height !== p.height || seen.has(key(n)) || this.occupied.has(key(n))) continue
                seen.add(key(n)); parent.set(key(n),p); queue.push(n)
            }
        }
    }
    public tick(delta: number): void {
        if (!this.target && this.route.length) {
            this.target = this.route.shift()
            const a = this.point(this.cell), b = this.point(this.target)
            this.facing = b.x >= a.x ? 1 : -1
            this.back = b.y < a.y
            this.elapsed = 0
        }
        if (!this.target) {
            this.texture = this.frames[this.back ? 4 : 0]
            this.report()
            return
        }
        this.elapsed += Math.min(delta, 3)
        const t = Math.min(1,this.elapsed/12)
        const a = this.point(this.cell), b = this.point(this.target)
        this.position.set(Math.round(a.x+(b.x-a.x)*t), Math.round(a.y+(b.y-a.y)*t))
        this.frame = Math.min(3, Math.floor(t*4))
        this.texture = this.frames[(this.back ? 4 : 0) + this.frame]
        this.scale.x = this.facing
        if (t >= 1) { this.cell = this.target; this.target = null }
        this.report()
    }
    private makeFrame(frame: number, back: boolean): PIXI.Texture {
        const c = document.createElement('canvas')
        c.width = 32; c.height = 48
        const ctx = c.getContext('2d')
        const r = (color: string,x: number,y: number,w: number,h: number) => { ctx.fillStyle=color;ctx.fillRect(x,y,w,h) }
        const stride = frame === 1 ? 2 : frame === 3 ? -2 : 0
        r('rgba(20,20,20,0.28)',6,45,22,3)
        r('#282936',9,31,7,12+stride); r('#282936',17,31,7,12-stride)
        r('#b6b7ad',7,42+stride,10,3); r('#b6b7ad',16,42-stride,10,3)
        r('#26333b',8,19,17,15); r('#3f8e91',9,19,15,13); r('#60a8a5',10,20,3,11)
        r('#c68e65',5,22+stride,4,9); r('#e3b38b',24,22-stride,4,9)
        r('#704931',8,4,19,16); r('#3e2925',8,3,19,8); r('#604238',9,4,15,3)
        if (!back) { r('#e1b08a',10,10,16,10);r('#bf805e',23,12,3,7);r('#302b2a',21,12,2,3);r('#a56955',21,17,3,1) }
        else { r('#4e332a',10,8,16,10);r('#bd8a68',12,18,11,2) }
        const texture = PIXI.Texture.from(c)
        texture.baseTexture.scaleMode=PIXI.SCALE_MODES.NEAREST
        return texture
    }
}
