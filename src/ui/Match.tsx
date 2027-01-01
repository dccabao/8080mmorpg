import { useEffect, useRef } from 'react';
import { createGame } from '../game/createGame';
import { Hud } from './hud/Hud';

export default function Match() {
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const game = createGame(holder.current!);
    return () => game.destroy(true);
  }, []);
  return (
    <div className="relative h-full">
      <div ref={holder} className="absolute inset-0 touch-none" />
      <Hud />
    </div>
  );
}
