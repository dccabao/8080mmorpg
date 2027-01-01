import { BALANCE } from '../content';
import { HostRoom } from '../net/host';
import type { Wire } from '../net/transport';

/**
 * Runs the match on the host's machine. It lives in a worker because browsers slow down
 * page timers to one a second when the tab is hidden, and worker timers keep going.
 */
export type ToWorker = { type: 'start'; seed: number } | { type: 'data'; conn: string; data: Wire } | { type: 'closed'; conn: string };
export type FromWorker = { type: 'send'; conn: string; data: Wire; fast: boolean } | { type: 'drop'; conn: string };

const scope = self as unknown as { postMessage(m: FromWorker): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null };
const STEP_MS = 1000 / BALANCE.simHz;
const MAX_CATCH_UP = 10;
let room: HostRoom | null = null;

function start(seed: number): void {
  const host = new HostRoom(seed, {
    send: (conn, data, fast) => scope.postMessage({ type: 'send', conn, data, fast }),
    drop: (conn) => scope.postMessage({ type: 'drop', conn }),
  });
  room = host;
  let next = performance.now() + STEP_MS;
  setInterval(() => {
    const now = performance.now();
    // After the PC sleeps, carry on from now instead of replaying the gap.
    if (now - next > MAX_CATCH_UP * STEP_MS) next = now;
    while (now >= next) {
      host.tick();
      next += STEP_MS;
    }
  }, STEP_MS / 3);
}

scope.onmessage = ({ data: msg }) => {
  if (msg.type === 'start') start(msg.seed);
  else if (msg.type === 'data') room?.receive(msg.conn, msg.data);
  else room?.closed(msg.conn);
};
