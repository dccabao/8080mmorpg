import { lazy, Suspense } from 'react';
import { leaveRoom } from '../app';
import { useGame } from '../store/useGame';
import { Backdrop, Button, Panel } from './kit';
import { Lobby } from './lobby/Lobby';

/** Phaser is large, so it is fetched only when a match starts. */
const Match = lazy(() => import('./Match'));

export function App() {
  const screen = useGame((s) => s.screen);
  const isHost = useGame((s) => s.isHost);
  const endMessage = useGame((s) => s.endMessage);
  if (screen === 'loading') return <Backdrop>{null}</Backdrop>;
  if (screen === 'lobby') return <Lobby />;
  if (screen === 'playing')
    return (
      <Suspense fallback={<Waiting text="Painting the meadow…" />}>
        <Match />
      </Suspense>
    );
  if (screen === 'connecting') return <Waiting text={isHost ? 'Opening your room…' : 'Looking for your party…'} onCancel={leaveRoom} />;
  return (
    <Backdrop>
      <Panel>
        <h1 className="font-display text-2xl font-bold">The match has ended</h1>
        <p className="my-4 leading-relaxed">{endMessage}</p>
        <Button onClick={leaveRoom}>Back to the lobby</Button>
      </Panel>
    </Backdrop>
  );
}

function Waiting({ text, onCancel }: { text: string; onCancel?: () => void }) {
  return (
    <Backdrop>
      <Panel>
        <p role="status" className="font-display text-xl">{text}</p>
        {onCancel && <Button quiet className="mt-4" onClick={onCancel}>Cancel</Button>}
      </Panel>
    </Backdrop>
  );
}
