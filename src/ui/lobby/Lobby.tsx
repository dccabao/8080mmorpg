import { useRef, useState, type FormEvent } from 'react';
import { hostRoom, joinAsGuest, keepProfile } from '../../app';
import { CONTENT } from '../../content';
import { createCharacter, createProfile } from '../../content/createProfile';
import type { PlayerProfile } from '../../content/schema';
import { cleanCode, isCode } from '../../net/peerTransport';
import { SaveError, fileNameFor, parseProfileText, profileToText } from '../../save/profileFile';
import { playerSlot } from '../../save/storage';
import { useGame } from '../../store/useGame';
import { Backdrop, Button, Panel } from '../kit';

const MAX_CHARACTERS = 4;
const field = 'w-full rounded-lg border-2 border-bark/40 bg-white px-3 py-2 select-text';
const notify = (notice: string | null) => useGame.setState({ notice });

export function Lobby() {
  const profile = useGame((s) => s.profile);
  const notice = useGame((s) => s.notice);
  const [creating, setCreating] = useState(false);
  return (
    <Backdrop>
      <h1 className="mb-5 text-center font-display text-4xl font-bold text-paper drop-shadow-[0_3px_0_#2f5038] sm:text-5xl">The Whispering Meadows</h1>
      <Panel>
        {notice && <p role="alert" className="mb-4 rounded-lg border-2 border-petal bg-petal/10 px-3 py-2">{notice}</p>}
        {!profile || creating ? <NewCharacter profile={profile} onDone={() => setCreating(false)} /> : <Play profile={profile} onCreate={() => setCreating(true)} />}
        <SaveTools profile={profile} />
      </Panel>
    </Backdrop>
  );
}

function NewCharacter({ profile, onDone }: { profile: PlayerProfile | null; onDone: () => void }) {
  const [name, setName] = useState('');
  const [classId, setClassId] = useState('swordsman');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    notify(null);
    if (profile) {
      const { character, gear } = createCharacter(clean, classId);
      await keepProfile({ ...profile, characters: [...profile.characters, character], gear: [...profile.gear, ...gear], activeCharacterId: character.id, updatedAt: new Date().toISOString() });
    } else await keepProfile(createProfile(clean, classId));
    onDone();
  };
  return (
    <form onSubmit={submit}>
      <h2 className="mb-3 font-display text-2xl font-bold">{profile ? 'New character' : 'Who are you?'}</h2>
      <label className="mb-1 block font-semibold" htmlFor="name">Name</label>
      <input id="name" className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={16} autoComplete="off" autoFocus />
      <fieldset className="mt-4">
        <legend className="mb-1 font-semibold">Class</legend>
        <div className="grid grid-cols-2 gap-2">
          {[...CONTENT.classes.values()].map((c) => (
            <label key={c.id} className="cursor-pointer rounded-lg border-2 border-bark/30 bg-white/60 p-3 has-checked:border-leaf has-checked:bg-leaf/15 has-focus-visible:outline-3">
              <input type="radio" name="class" className="sr-only" checked={classId === c.id} onChange={() => setClassId(c.id)} />
              <span className="block font-display text-lg font-bold">{c.name}</span>
              <span className="text-sm">{c.role}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 flex gap-2">
        <Button type="submit" disabled={!name.trim()} className="flex-1">Create character</Button>
        {profile && <Button quiet onClick={onDone}>Cancel</Button>}
      </div>
    </form>
  );
}

function Play({ profile, onCreate }: { profile: PlayerProfile; onCreate: () => void }) {
  const [code, setCode] = useState(() => cleanCode(new URLSearchParams(location.search).get('room') ?? ''));
  const join = (e: FormEvent) => {
    e.preventDefault();
    if (isCode(code)) void joinAsGuest(code);
  };
  return (
    <>
      <label className="mb-1 block font-semibold" htmlFor="character">Playing as{playerSlot > 1 && ` (player ${playerSlot} on this PC)`}</label>
      <div className="flex gap-2">
        <select id="character" className={field} value={profile.activeCharacterId ?? ''} onChange={(e) => void keepProfile({ ...profile, activeCharacterId: e.target.value, updatedAt: new Date().toISOString() })}>
          {profile.characters.map((c) => (
            <option key={c.id} value={c.id}>{c.name}, level {c.baseLevel} {CONTENT.classes.get(c.classId)?.name}</option>
          ))}
        </select>
        <Button quiet disabled={profile.characters.length >= MAX_CHARACTERS} onClick={onCreate}>New</Button>
      </div>
      <form onSubmit={join} className="mt-5">
        <label className="mb-1 block font-semibold" htmlFor="code">Room code</label>
        <div className="flex gap-2">
          <input id="code" className={`${field} font-mono text-lg tracking-[0.25em] uppercase`} value={code} onChange={(e) => setCode(cleanCode(e.target.value))} placeholder="ABC234" autoComplete="off" spellCheck={false} />
          <Button type="submit" disabled={!isCode(code)}>Join</Button>
        </div>
      </form>
      <div className="my-4 flex items-center gap-3 text-sm text-bark before:h-px before:flex-1 before:bg-bark/30 after:h-px after:flex-1 after:bg-bark/30">or</div>
      <Button className="w-full" onClick={() => void hostRoom()}>Host a new room</Button>
      <p className="mt-2 text-sm text-bark">Up to 4 players. The match runs in the host's browser, so it ends when the host leaves.</p>
    </>
  );
}

function SaveTools({ profile }: { profile: PlayerProfile | null }) {
  const picker = useRef<HTMLInputElement>(null);
  const exportSave = () => {
    if (!profile) return;
    const url = URL.createObjectURL(new Blob([profileToText(profile)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileNameFor(profile);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importSave = async (file: File | undefined) => {
    if (!file) return;
    try {
      const loaded = parseProfileText(await file.text());
      if (profile && !confirm(`Replace the save on this device with ${loaded.displayName}'s save? Export yours first if you want to keep it.`)) return;
      await keepProfile(loaded);
      notify(null);
    } catch (e) {
      notify(e instanceof SaveError ? e.message : 'That file could not be opened.');
    } finally {
      if (picker.current) picker.current.value = '';
    }
  };
  return (
    <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t-2 border-bark/15 pt-3 text-sm">
      {profile && <button type="button" className="text-bark underline" onClick={exportSave}>Export save</button>}
      <button type="button" className="text-bark underline" onClick={() => picker.current?.click()}>Import save</button>
      <input ref={picker} type="file" accept="application/json,.json" aria-label="Save file" className="hidden" onChange={(e) => void importSave(e.target.files?.[0])} />
    </div>
  );
}
