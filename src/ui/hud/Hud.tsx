import { useState } from 'react';
import { inviteLink, leaveRoom } from '../../app';
import { CONTENT } from '../../content';
import { readLoadout } from '../../sim/loadout';
import { playerSlot } from '../../save/storage';
import { useGame } from '../../store/useGame';

const chip = 'rounded-xl border-2 border-bark bg-paper/95 shadow-lg';
const small = 'pointer-events-auto rounded-md border border-bark/40 px-2 py-1 text-sm font-semibold text-bark hover:bg-bark/10';

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold">
      <span className="w-6">{label}</span>
      <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="relative h-5 flex-1 overflow-hidden rounded-full border-2 border-bark bg-ink/80">
        <div className="h-full transition-[width]" style={{ width: `${max ? (value / max) * 100 : 0}%`, background: color }} />
        <span className="absolute inset-0 text-center text-xs leading-4 text-white tabular-nums [text-shadow:0_1px_2px_#000]">{value} / {max}</span>
      </div>
    </div>
  );
}

export function Hud() {
  const { roomCode, roster, myEntityId, reconnecting, pingMs, hp, maxHp, zoneName, profile, isHost } = useGame();
  const [copied, setCopied] = useState(false);
  const loadout = profile && readLoadout(profile);
  const copy = async () => {
    await navigator.clipboard.writeText(inviteLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const leave = () => {
    if (!isHost || roster.length < 2 || confirm('You are the host, so leaving ends the match for everyone. Leave?')) leaveRoom();
  };
  return (
    <div className="pointer-events-none absolute inset-0 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className={`${chip} w-56 p-3`}>
          <h2 className="mb-1 font-display font-bold">Party</h2>
          <ul className="space-y-1 text-sm">
            {roster.map((p) => (
              <li key={p.name + p.entityId} className={`flex justify-between gap-2 ${p.connected ? '' : 'opacity-50'}`}>
                <span className="truncate font-semibold">{p.name}{p.entityId === myEntityId && ' (you)'}</span>
                <span className="shrink-0">{p.connected ? `${CONTENT.classes.get(p.classId)?.name} ${p.level}` : 'Away'}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className={`${chip} px-4 py-1 font-display text-lg font-bold`}>{zoneName}</p>
        <div className={`${chip} w-56 p-3 text-right`}>
          <p className="text-sm">Room <strong className="font-mono text-lg tracking-widest select-text">{roomCode}</strong></p>
          <div className="mt-1 flex flex-wrap justify-end gap-1">
            <button type="button" className={small} onClick={() => void copy()}>{copied ? 'Copied' : 'Copy invite link'}</button>
            <button type="button" className={small} onClick={leave}>Leave</button>
          </div>
          {import.meta.env.DEV && roster.length < 4 && (
            <a className={`${small} mt-1 inline-block`} href={inviteLink(Math.max(playerSlot, roster.length) + 1)} target="_blank" rel="noreferrer">Add a test player</a>
          )}
          {pingMs !== null && !isHost && <p className="mt-1 text-xs text-bark tabular-nums">Delay to host: {Math.round(pingMs)} ms</p>}
        </div>
      </div>
      {loadout && (
        <div className={`${chip} absolute bottom-3 left-1/2 w-80 max-w-[calc(100%-1.5rem)] -translate-x-1/2 space-y-1 p-3`}>
          <p className="flex justify-between font-display font-bold"><span>{loadout.character.name}</span><span>Lv. {loadout.character.baseLevel}</span></p>
          <Bar label="HP" value={hp} max={maxHp} color="#5f9e45" />
          <Bar label="SP" value={loadout.maxSp} max={loadout.maxSp} color="#4a7fc1" />
          <p className="pt-1 text-center text-xs text-bark">WASD, arrows or click to move. Click a dummy, or stand near it, to attack.</p>
        </div>
      )}
      {reconnecting && (
        <p role="status" className={`${chip} absolute top-1/3 left-1/2 -translate-x-1/2 px-6 py-4 font-display text-lg`}>Connection lost. Rejoining your party…</p>
      )}
    </div>
  );
}
