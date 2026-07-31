from typing import List, Dict, Any
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import json
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class ConnectionManager:
    def __init__(self):
        # Store active connections: list of websockets
        self.active_connections: List[WebSocket] = []
        # Store connections grouped by channel or role
        self.channel_connections: Dict[str, List[WebSocket]] = {
            "kds": [],
            "pos": [],
            "customer": [],
            "all": []
        }

    async def connect(self, websocket: WebSocket, channel: str = "all"):
        await websocket.accept()
        self.active_connections.append(websocket)
        if channel in self.channel_connections:
            self.channel_connections[channel].append(websocket)
        else:
            self.channel_connections["all"].append(websocket)
        logger.info(f"WebSocket client connected on channel '{channel}'. Total active: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket, channel: str = "all"):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        if channel in self.channel_connections and websocket in self.channel_connections[channel]:
            self.channel_connections[channel].remove(websocket)
        logger.info(f"WebSocket client disconnected from channel '{channel}'.")

    async def broadcast(self, message: dict, channel: str = "all"):
        payload = json.dumps(message)
        target_sockets = self.active_connections if channel == "all" else self.channel_connections.get(channel, [])
        for connection in list(target_sockets):
            try:
                await connection.send_text(payload)
            except Exception as e:
                logger.error(f"Error broadcasting WebSocket message: {e}")
                self.disconnect(connection, channel)

manager = ConnectionManager()

@router.websocket("/ws/{channel}")
async def websocket_endpoint(websocket: WebSocket, channel: str):
    await manager.connect(websocket, channel)
    try:
        while True:
            data = await websocket.receive_text()
            # Heartbeat ping/pong or client action echo
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_text(json.dumps({"type": "pong"}))
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket, channel)
