type WsEvent =
  | 'ORDER_CREATED'
  | 'ORDER_STATUS_UPDATED'
  | 'STOCK_ALERT'
  | 'PAYMENT_CONFIRMED'
  | 'TABLE_STATUS_UPDATED';

type WsHandler = (data: unknown) => void;

class WsClient {
  private ws: WebSocket | null = null;
  private handlers = new Map<WsEvent, Set<WsHandler>>();
  private currentRoom = 'general';
  private currentToken: string | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isConnected = false;

  connect(room: string, token?: string) {
    if (this.isConnected && this.currentRoom === room) return;

    this.currentRoom = room;
    this.currentToken = token ?? null;

    const params = new URLSearchParams({ room });
    if (token) params.set('token', token);
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws?${params.toString()}`;

    this.ws?.close();
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.isConnected = true;
    };

    this.ws.onmessage = (e) => {
      try {
        const { event, data } = JSON.parse(e.data as string) as {
          event: WsEvent;
          data: unknown;
        };
        this.handlers.get(event)?.forEach((h) => h(data));
      } catch {
        // ignore malformed ws messages
      }
    };

    this.ws.onclose = () => {
      this.isConnected = false;
      this.reconnectTimer = setTimeout(
        () => this.connect(this.currentRoom, this.currentToken ?? undefined),
        3000
      );
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  on(event: WsEvent, handler: WsHandler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
  }

  off(event: WsEvent, handler: WsHandler) {
    this.handlers.get(event)?.delete(handler);
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.isConnected = false;
    this.ws?.close();
    this.ws = null;
  }
}

export const wsClient = new WsClient();
