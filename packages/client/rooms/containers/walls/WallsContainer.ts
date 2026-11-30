import * as PIXI from 'pixi.js-legacy'
import RoomScene from '../../RoomScene'
import TilesContainer from '../tiles/TilesContainer'
import Tile from '../../tiles/Tile'

/** Back-facing wall surfaces use the same 2:1 projection as the existing tiles. */
export default class WallsContainer extends PIXI.Container {
    public constructor(room: RoomScene) {
        super()
        if (room.data.hideWalls) return
        const graphics = new PIXI.Graphics()
        const rise = room.data.wallHeight * Tile.HEIGHT
        const thickness = room.data.wallThickness
        const polygon = (color: number, points: number[]) => {
            graphics.beginFill(color)
            graphics.drawPolygon(points)
            graphics.endFill()
        }
        const edge = (ax: number, ay: number, bx: number, by: number, dx: number, color: number) => {
            const dy = -thickness / 2
            polygon(color, [ax, ay, bx, by, bx, by-rise, ax, ay-rise])
            polygon(0x6f717a, [ax, ay-rise, bx, by-rise, bx+dx, by-rise+dy, ax+dx, ay-rise+dy])
            polygon(0x777984, [bx, by, bx+dx, by+dy, bx+dx, by-rise+dy, bx, by-rise])
            graphics.lineStyle(1, 0x797b86, 0.6)
            graphics.moveTo(ax, ay-6)
            graphics.lineTo(bx, by-6)
            graphics.lineStyle(0)
        }
        for (const p of room.map.tilePositions) {
            const x = TilesContainer.getScreenX(p)
            const y = TilesContainer.getScreenY(p)
            if (!room.map.getTilePositionAt(p.x-1, p.y)) {
                edge(x+Tile.WIDTH/2, y, x, y+Tile.HEIGHT/2, -thickness, 0xb6b8c7)
            }
            if (!room.map.getTilePositionAt(p.x, p.y-1)) {
                edge(x+Tile.WIDTH/2, y, x+Tile.WIDTH, y+Tile.HEIGHT/2, thickness, 0x90929e)
            }
        }
        this.addChild(graphics)
    }
}
