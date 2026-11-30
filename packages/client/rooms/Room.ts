import * as PIXI from 'pixi.js-legacy'

import RoomScene from './RoomScene'
import RoomData from './data/RoomData'
import RoomMap from './map/RoomMap'

import RoomContainer from './containers/RoomContainer'
import RoomAssetsManager from '../assets/rooms/RoomAssetsManager'
import IAssetsManager from '../assets/IAssetsManager'
import Habbo from '../Habbo'
import GuestAvatar from './players/GuestAvatar'
import PreviewFurniture, { layout } from './furniture/PreviewFurniture'

export default class Room extends RoomScene {
	private readonly id: string

	private game: Habbo
	private roomContainer: RoomContainer
	private loader: IAssetsManager

	public resources: Partial<Record<string, PIXI.LoaderResource>>
	public data: RoomData
	public map: RoomMap

	public constructor(
		data: RoomData,
		game: Habbo
	) {
		super()

		this.game = game

		this.id = data.id
		this.data = data

		this.map = new RoomMap(data.map.room)

		// new RoomMap([
		// 	'xxxxxxxxxx0x',
		// 	'xxxxxxxxx00x',
		// 	'xx0000000000',
		// 	'x00000000000',
		// 	'000000000000',
		// ])

		// TODO: Preloader

		this.loader = new RoomAssetsManager()
		this.loader.loadAssets().then(resources => {
			this.resources = resources

			this.initializeContainers()

			this.centerCamera()
		})
	}

	private initializeContainers(): void {
		this.roomContainer = new RoomContainer(this)

		this.addChild(this.roomContainer)
		const canvas = this.game.application.view
		const occupied = new Set(layout.map(item => item.x + ',' + item.y))
		const objects = new PIXI.Container()
		objects.sortableChildren = true
		for (const item of layout) objects.addChild(new PreviewFurniture(this, item))
		const guest = new GuestAvatar(this, canvas, occupied)
		objects.addChild(guest)
		this.roomContainer.addChild(objects)
		canvas.dataset.furnitureCount = String(layout.length)
		canvas.dataset.occupiedTiles = Array.from(occupied).join(';')
		this.roomContainer.tilesContainer.on('tileSelected', (p) => guest.walkTo(p))
		this.game.application.ticker.add((delta) => { guest.tick(delta); guest.zIndex = guest.y; objects.sortChildren() })
	}

	private centerCamera() {
		const bounds = this.roomContainer.getLocalBounds()
		const zoom = Math.min(1, (window.innerWidth - 40) / bounds.width, (window.innerHeight - 110) / bounds.height)
		this.game.viewport.setZoom(Math.max(0.1, zoom))
		this.game.viewport.moveCenter(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
		const canvas = this.game.application.view
		const points = {}
		for (const p of this.map.tilePositions) {
			const tile = this.roomContainer.tilesContainer.getTileAt(p.x,p.y)
			const point = tile.toGlobal(new PIXI.Point(32,16))
			points[p.x+','+p.y] = {x:point.x,y:point.y}
		}
		canvas.dataset.tilePoints = JSON.stringify(points)
	}
}
