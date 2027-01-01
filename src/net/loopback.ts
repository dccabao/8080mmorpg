import type { Connection, Wire } from './transport';

class LoopbackEnd implements Connection {
  other!: LoopbackEnd;
  private message: (data: Wire) => void = () => {};
  private closeHandler: () => void = () => {};
  private open = true;
  constructor(readonly id: string) {}

  send(data: Wire): void {
    if (this.open) queueMicrotask(() => this.other.open && this.other.message(data));
  }
  onMessage(handler: (data: Wire) => void): void {
    this.message = handler;
  }
  onClose(handler: () => void): void {
    this.closeHandler = handler;
  }
  close(): void {
    if (!this.open) return;
    this.open = false;
    this.closeHandler();
    this.other.close();
  }
}

/** Two joined ends in one page: the host's own player talks to the match exactly as a guest does. */
export function createLoopback(id: string): [Connection, Connection] {
  const a = new LoopbackEnd(id);
  const b = new LoopbackEnd(id);
  a.other = b;
  b.other = a;
  return [a, b];
}
