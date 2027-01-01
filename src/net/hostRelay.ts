import type { FromWorker, ToWorker } from '../sim/worker';
import { encodeHost } from './codec';
import type { Connection } from './transport';

/** Lives on the page of the host. WebRTC cannot run in a worker, so this carries messages across. */
export class HostRelay {
  private readonly worker = new Worker(new URL('../sim/worker.ts', import.meta.url), { type: 'module' });
  private readonly links = new Map<string, Connection>();

  constructor(onCrash: () => void) {
    this.worker.onmessage = ({ data: msg }: MessageEvent<FromWorker>) => {
      const link = this.links.get(msg.conn);
      if (msg.type === 'send') link?.send(msg.data, msg.fast);
      else link?.close();
    };
    this.worker.onerror = onCrash;
    this.post({ type: 'start', seed: crypto.getRandomValues(new Uint32Array(1))[0]! });
  }

  add(link: Connection): void {
    this.links.set(link.id, link);
    link.onMessage((data) => this.post({ type: 'data', conn: link.id, data }));
    link.onClose(() => {
      if (this.links.get(link.id) !== link) return;
      this.links.delete(link.id);
      this.post({ type: 'closed', conn: link.id });
    });
  }

  /** Tells everyone the match is over. Also called while the tab is closing, so it must not wait. */
  stop(): void {
    const goodbye = encodeHost({ t: 'closed', reason: 'hostLeft' });
    for (const link of this.links.values()) link.send(goodbye);
    this.worker.terminate();
    this.links.clear();
  }

  private post(msg: ToWorker): void {
    this.worker.postMessage(msg);
  }
}
