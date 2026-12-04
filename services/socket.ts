import { Message, Conversation, Visitor } from '../types';

export type SocketEventHandler = (data: any) => void;

class SocketService {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<SocketEventHandler>> = new Map();
  private isConnected = false;
  private reconnectTimeout: any = null;
  private token: string | null = null;
  private workspaceId: string | null = null;

  connect(token?: string | null, workspaceId?: string | null) {
    const nextToken = token || (typeof localStorage !== 'undefined' ? localStorage.getItem('omnichat_token') : null);
    const nextWorkspaceId = workspaceId || (typeof localStorage !== 'undefined' ? localStorage.getItem('omnichat_workspace_id') : null);

    if (!nextToken || !nextWorkspaceId) {
      return;
    }

    this.token = nextToken;
    this.workspaceId = nextWorkspaceId;

    if (this.socket) {
      if (this.socket.readyState === WebSocket.OPEN) {
        this.sendAuth();
        return;
      }
      if (this.socket.readyState === WebSocket.CONNECTING) {
        return;
      }
      try {
        this.socket.close();
      } catch (e) {}
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.sendAuth();
        this.emitLocal('connection:status', { status: 'connected' });
        this.emitLocal('connection:change', { connected: true });
      };

      this.socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { type, data, event: legacyEvent } = payload;
          const eventName = type || legacyEvent;
          if (eventName) {
            this.emitLocal(eventName, data);
          }
        } catch (e) {
          // ignore parsing error
        }
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        this.emitLocal('connection:status', { status: 'disconnected' });
        this.emitLocal('connection:change', { connected: false });
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = setTimeout(() => {
          if (this.token && this.workspaceId) {
            this.connect(this.token, this.workspaceId);
          }
        }, 3000);
      };

      this.socket.onerror = () => {
        // WebSocket error event handled silently, onclose will trigger reconnection
      };
    } catch (e) {
      // ignore
    }
  }

  private sendAuth() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN && this.token && this.workspaceId) {
      this.socket.send(
        JSON.stringify({
          event: 'auth:agent',
          data: {
            token: this.token,
            workspaceId: this.workspaceId,
          },
        })
      );
    }
  }

  disconnect() {
    clearTimeout(this.reconnectTimeout);
    this.token = null;
    this.workspaceId = null;
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnected = false;
  }

  on(event: string, handler: SocketEventHandler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);

    return () => {
      this.listeners.get(event)?.delete(handler);
    };
  }

  private emitLocal(event: string, data: any) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach((h) => h(data));
    }
  }

  sendTypingStart(conversationId: string, agentName: string) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          event: 'typing:start',
          data: { conversationId, agentName },
        })
      );
    }
  }

  sendTypingStop(conversationId: string) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          event: 'typing:stop',
          data: { conversationId },
        })
      );
    }
  }

  emit(event: string, data?: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          event,
          data,
        })
      );
    }
  }

  sendConversationView(conversationId: string | null) {
    this.emit('conversation:view', { conversationId });
  }

  get status() {
    return this.isConnected;
  }
}

export const socketService = new SocketService();
