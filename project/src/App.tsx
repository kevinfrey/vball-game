import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialState, describeScore, resetState, updateState } from './game/physics';
import { drawScene } from './game/rendering';
import { handleKeyDown, handleKeyUp, initialInputs } from './game/input';
import type { GameState } from './game/types';
import { CANVAS_HEIGHT, CANVAS_WIDTH, POINT_LIMIT, TEAM_NAMES } from './game/constants';

function useForceRerender() {
  const [, setTick] = useState(0);
  return useCallback(() => setTick((tick) => tick + 1), []);
}

const PIXELATED_CANVAS_STYLE = {
  width: `${CANVAS_WIDTH}px`,
  height: `${CANVAS_HEIGHT}px`,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialState());
  const inputRef = useRef({ ...initialInputs });
  const forceRerender = useForceRerender();

  const resetGame = useCallback(() => {
    resetState(stateRef.current);
    inputRef.current = { ...initialInputs };
    forceRerender();
  }, [forceRerender]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyR') {
        resetGame();
        return;
      }
      const captured = handleKeyDown(event.code, inputRef.current);
      if (captured) {
        event.preventDefault();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      handleKeyUp(event.code, inputRef.current);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetGame]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * ratio;
    canvas.height = CANVAS_HEIGHT * ratio;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingEnabled = false;

    let animationFrame = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const state = stateRef.current;
      updateState(state, inputRef.current, dt);
      drawScene(ctx, state);
      if (state.uiDirty) {
        state.uiDirty = false;
        forceRerender();
      }
      animationFrame = requestAnimationFrame(loop);
    };

    animationFrame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [forceRerender]);

  const state = stateRef.current;
  const activePlayer = state.players.find((player) => player.id === state.activePlayerId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center py-8">
      <h1 className="text-4xl font-bold uppercase tracking-widest drop-shadow">Volleyball Showdown</h1>
      <p className="mt-2 text-sm text-slate-400">Old-school 2v2 arcade action. First to {POINT_LIMIT} points takes the set.</p>

      <div className="mt-6 relative">
        <canvas ref={canvasRef} style={PIXELATED_CANVAS_STYLE} className="rounded-xl border-8 border-slate-900 shadow-[0_20px_50px_rgba(8,12,20,0.6)]" />
        <div className="absolute -bottom-14 left-1/2 -translate-x-1/2 text-xs text-slate-400 tracking-wide uppercase">
          {describeScore(state)}
        </div>
      </div>

      <div className="mt-20 grid grid-cols-1 gap-2 text-sm text-slate-300 text-center px-6 max-w-2xl">
        <p>Move with Arrow keys or WASD. Tap Space (or J) once to toss your serve, then tap again on the way down to smash it across. During rallies, Space/J unleashes jump spikes while Q/K/L swaps control or feathers a set.</p>
        <p>Hold jump through contact for a booming spike, or tap Q/K/L on touch to float a set. Aim to meet the ball near the tape—the tightened net tape now knocks weak shots straight down.</p>
        {activePlayer && (
          <p className="text-xs text-slate-500 uppercase tracking-wider">
            Active teammate: {activePlayer.team === 'home' ? 'Seaside ' : 'Skyline '} {activePlayer.role === 'front' ? 'Front-Row Ace' : 'Back-Row Setter'}
          </p>
        )}
        {state.winningTeam && (
          <p className="text-sm text-amber-300 font-semibold">{TEAM_NAMES[state.winningTeam]} win the set! Hit R to battle again.</p>
        )}
      </div>
    </div>
  );
}
