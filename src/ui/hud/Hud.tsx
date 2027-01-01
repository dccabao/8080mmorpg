import { useState } from 'react';
import { inviteLink, leaveRoom } from '../../app';
import { CONTENT } from '../../content';
import { readLoadout } from '../../sim/loadout';
import { playerSlot } from '../../save/storage';
import { useGame } from '../../store/useGame';
import { copyText } from '../copyText';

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
    const link = inviteLink();
    if (!(await copyText(link))) {
      prompt('Copy this link:', link);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const leave = () => {
    if (!isHost || roster.length < 2 || confirm('You are the host, so leaving ends the match for everyone. Leave?')) leaveRoom();
  };
  return (
    <div className="pointer-events-none absolute inset-0 p-2 sm:p-3">
      <div className="grid grid-cols-2 items-start gap-2 sm:flex sm:justify-between sm:gap-3">
        <div className={`${chip} min-w-0 p-2 sm:w-56 sm:p-3`}>
          <h2 className="mb-1 font-display font-bold">Party</h2>
          <ul className="space-y-1 text-sm">
            {roster.map((p) => (
              <li key={p.name + p.entityId} className={`flex justify-between gap-2 ${p.connected ? '' : 'opacity-50'}`} title={p.connected ? undefined : 'Away'}>
                <span className="truncate font-semibold">{p.name}{p.entityId === myEntityId && ' (you)'}</span>
                <span className="hidden shrink-0 sm:inline">{p.connected ? `${CONTENT.classes.get(p.classId)?.name} ${p.level}` : 'Away'}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className={`${chip} order-last col-span-2 mx-auto px-4 py-1 font-display font-bold sm:order-none sm:mx-0 sm:text-lg`}>{zoneName}</p>
        <div className={`${chip} min-w-0 p-2 text-right sm:w-56 sm:p-3`}>
          <p className="text-sm">Room <strong className="font-mono text-lg tracking-widest select-text">{roomCode}</strong></p>
          <div className="mt-1 flex flex-wrap justify-end gap-1">
            <button type="button" className={small} onClick={() => void copy()}>{copied ? 'Copied' : 'Copy invite link'}</button>
            <button type="button" className={small} onClick={leave}>Leave</button>
          </div>
          {import.meta.env.DEV && roster.length < 4 && (
            <a className={`${small} mt-1 inline-block pointer-coarse:hidden`} href={inviteLink(Math.max(playerSlot, roster.length) + 1)} target="_blank" rel="noreferrer">Add a test player</a>
          )}
          {pingMs !== null && !isHost && <p className="mt-1 text-xs text-bark tabular-nums">Delay to host: {Math.round(pingMs)} ms</p>}
        </div>
      </div>
      {loadout && (
        <div className={`${chip} absolute bottom-3 left-1/2 w-80 max-w-[calc(100%-1.5rem)] -translate-x-1/2 space-y-1 p-3 short:w-64 short:p-2`}>
          <p className="flex justify-between font-display font-bold"><span>{loadout.character.name}</span><span>Lv. {loadout.character.baseLevel}</span></p>
          <Bar label="HP" value={hp} max={maxHp} color="#5f9e45" />
          <Bar label="SP" value={loadout.maxSp} max={loadout.maxSp} color="#4a7fc1" />
          <p className="pt-1 short:hidden text-center text-xs text-bark"><span className="pointer-coarse:hidden">WASD, arrows or click to move. Click a dummy, or stand near it, to attack.</span><span className="hidden pointer-coarse:inline">Touch and hold to walk. Tap a dummy, or stand near it, to attack.</span></p>
        </div>
      )}
      {reconnecting && (
        <p role="status" className={`${chip} absolute top-1/3 left-1/2 -translate-x-1/2 px-6 py-4 font-display text-lg`}>Connection lost. Rejoining your party…</p>
      )}
    </div>
  );
}
