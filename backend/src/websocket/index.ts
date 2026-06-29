import { WebSocketServer, WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { Server } from 'http';

export type WsEvent =
  | 'ORDER_CREATED'
  | 'ORDER_STATUS_UPDATED'
  | 'STOCK_ALERT'
  | 'PAYMENT_CONFIRMED'
  | 'TABLE_STATUS_UPDATED';

interface WsMessage {
  event: WsEvent;
  data: unknown;
}

const clients = new Map<string, Set<WebSocket>>();

const addClient = (room: string, ws: WebSocket) => {
  if (!clients.has(room)) clients.set(room, new Set());
  clients.get(room)!.add(ws);
};

const removeClient = (room: string, ws: WebSocket) => {
  clients.get(room)?.delete(ws);
};

export const broadcast = (room: string, event: WsEvent, data: unknown) => {
  const message = JSON.stringify({ event, data } as WsMessage);
  clients.get(room)?.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(message);
  });
};

export const broadcastAll = (event: WsEvent, data: unknown) => {
  const message = JSON.stringify({ event, data } as WsMessage);
  clients.forEach((roomClients) => {
    roomClients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(message);
    });
  });
};

export const createWsServer = (server: Server): WebSocketServer => {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    const room = url.searchParams.get('room') || 'general';

    addClient(room, ws);

    ws.on('close', () => removeClient(room, ws));
    ws.on('error', () => removeClient(room, ws));
  });

  return wss;
};
