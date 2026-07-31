type MessageCallback = (data: any) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<MessageCallback>> = new Map();
  private reconnectInterval: number = 3000;
  private isConnecting: boolean = false;
  private channel: string = 'all';

  public connect(channel: string = 'all') {
    this.channel = channel;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isConnecting = true;

    // Production fallback auto-detection
    const isLocal = typeof window !== 'undefined' && 
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.'));
    
    let wsUrl: string;
    if (import.meta.env.VITE_WS_URL) {
      wsUrl = `${import.meta.env.VITE_WS_URL}/ws/${channel}`;
    } else if (!isLocal) {
      wsUrl = `wss://ck-rms-production.up.railway.app/ws/${channel}`;
    } else {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host;
      wsUrl = `${protocol}//${host}/ws/${channel}`;
    }




    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log(`⚡ WebSocket connected to channel: ${channel}`);
        this.isConnecting = false;
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const eventType = data.type || 'message';
          
          // Notify type-specific listeners
          if (this.listeners.has(eventType)) {
            this.listeners.get(eventType)?.forEach(cb => cb(data));
          }
          // Notify global listeners
          if (this.listeners.has('*')) {
            this.listeners.get('*')?.forEach(cb => cb(data));
          }
        } catch (e) {
          console.error("Error parsing WebSocket message:", e);
        }
      };

      this.ws.onclose = () => {
        console.log("WebSocket disconnected. Attempting reconnect in 3s...");
        this.isConnecting = false;
        setTimeout(() => this.connect(this.channel), this.reconnectInterval);
      };

      this.ws.onerror = (err) => {
        console.error("WebSocket error:", err);
        this.ws?.close();
      };
    } catch (e) {
      console.error("Failed to initialize WebSocket:", e);
      setTimeout(() => this.connect(this.channel), this.reconnectInterval);
    }
  }

  public subscribe(eventType: string, callback: MessageCallback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Set());
    }
    this.listeners.get(eventType)?.add(callback);

    return () => {
      this.listeners.get(eventType)?.delete(callback);
    };
  }

  public disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const wsService = new WebSocketService();
