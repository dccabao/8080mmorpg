import { createProfile } from '../src/content/createProfile';
import type { HostMessage } from '../src/content/schema';
import { PROTOCOL, decodeHost, encodeClient } from '../src/net/codec';
import { HostRoom } from '../src/net/host';

/** A room with no network: everything it sends is kept, per connection. */
export function testRoom(seed = 1) {
  const sent = new Map<string, HostMessage[]>();
  const dropped: string[] = [];
  const room = new HostRoom(seed, {
    send: (conn, data) => void sent.set(conn, [...(sent.get(conn) ?? []), decodeHost(data)]),
    drop: (conn) => void dropped.push(conn),
  });
  const of = <T extends HostMessage['t']>(conn: string, t: T) => (sent.get(conn) ?? []).filter((m): m is Extract<HostMessage, { t: T }> => m.t === t);
  const join = (conn: string, profile = createProfile(conn, 'swordsman')) => {
    room.receive(conn, encodeClient({ t: 'join', protocol: PROTOCOL, profile }));
    return profile;
  };
  const ticks = (n: number, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      each?.();
      room.tick();
    }
  };
  return { room, sent, dropped, of, join, ticks };
}
