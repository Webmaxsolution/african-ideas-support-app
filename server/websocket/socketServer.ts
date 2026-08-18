import { WebSocketServer, WebSocket } from 'ws';
import { Server as HttpServer } from 'http';

class SocketHub {
  private wss: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();

  public init(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws: WebSocket) => {
      this.clients.add(ws);
      console.log(`[WebSocket] Client connected. Total: ${this.clients.size}`);

      // Send initial heartbeat acknowledgment
      ws.send(JSON.stringify({ type: 'CONNECTED', data: { timestamp: new Date().toISOString() } }));

      ws.on('message', (message: string) => {
        try {
          const parsed = JSON.parse(message.toString());
          if (parsed.type === 'PING') {
            ws.send(JSON.stringify({ type: 'PONG' }));
          }
        } catch {
          // ignore invalid message
        }
      });

      ws.on('close', () => {
        this.clients.delete(ws);
        console.log(`[WebSocket] Client disconnected. Total: ${this.clients.size}`);
      });

      ws.on('error', (err) => {
        console.error('[WebSocket] Error:', err);
        this.clients.delete(ws);
      });
    });
  }

  public broadcast(event: string, payload: any) {
    const message = JSON.stringify({ type: event, data: payload, timestamp: new Date().toISOString() });
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
        } catch (err) {
          console.error('[WebSocket] Failed to send to client:', err);
        }
      }
    }
  }
}

export const socketHub = new SocketHub();
