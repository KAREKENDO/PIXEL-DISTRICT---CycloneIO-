import { RoomManager, RoomWithPlayers, PlayerInfo } from '../../../hotel/rooms/RoomManager' 
import {CycloneSocket} from '../types/cycloneSocket'


export const disconnect = async (socket: CycloneSocket, id: any, IO?: SocketIO.Server) => {

    // A connection may disconnect before logging in or entering a room.
    if(socket.cyclone && socket.cyclone.currentRoom) {
        let manager: RoomManager = RoomManager.getInstance()

        let roomId = socket.cyclone.currentRoom.roomData.id

        let removed = manager.removePlayer(socket.id, roomId)

        if(removed && IO) {
            IO.to(roomId).emit('playerLeft', socket.id)
        }
    }

}

export default disconnect