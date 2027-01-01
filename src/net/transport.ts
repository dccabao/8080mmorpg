/** Everything the game sends is text or bytes. Nothing outside src/net knows how it travels. */
export type Wire = string | ArrayBuffer;

/** One link between a player and the host. Swap the implementation to move to Colyseus or a WebSocket. */
export interface Connection {
  readonly id: string;
  /** fast = may arrive out of order. Used for snapshots, where only the newest matters. */
  send(data: Wire, fast?: boolean): void;
  onMessage(handler: (data: Wire) => void): void;
  onClose(handler: () => void): void;
  close(): void;
}
