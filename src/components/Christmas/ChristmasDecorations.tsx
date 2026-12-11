'use client';

import React, { useState, useEffect } from 'react';

interface Snowflake {
  id: number;
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
}

const FESTIVE_MESSAGES = [
  'Boas Festas! 🎄✨',
  'Feliz Natal e ótimo trabalho! 🎅',
  'Ho Ho Ho! Relatórios em dia! 📋🎁',
  'Que seu dezembro seja incrível! ❄️',
];

const LIGHT_COLORS = ['#ef4444', '#22c55e', '#eab308', '#3b82f6', '#ec4899'];

export default function ChristmasDecorations() {
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [snowflakes, setSnowflakes] = useState<Snowflake[]>([]);
  const [santaMessage, setSantaMessage] = useState<string | null>(null);

  useEffect(() => {
    const flakes: Snowflake[] = Array.from({ length: 32 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 5 + 3,
      duration: Math.random() * 6 + 6,
      delay: Math.random() * 5,
      opacity: Math.random() * 0.5 + 0.35,
    }));
    setSnowflakes(flakes);
  }, []);

  const handleSantaClick = () => {
    const randomMsg =
      FESTIVE_MESSAGES[Math.floor(Math.random() * FESTIVE_MESSAGES.length)];
    setSantaMessage(randomMsg);
    setTimeout(() => {
      setSantaMessage(null);
    }, 3500);
  };

  return (
    <>
      <style jsx global>{`
        @keyframes snowfall {
          0% {
            transform: translateY(-10vh) translateX(0px);
          }
          50% {
            transform: translateY(50vh) translateX(14px);
          }
          100% {
            transform: translateY(105vh) translateX(-10px);
          }
        }
        @keyframes twinkle {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.35;
            transform: scale(0.85);
          }
        }
        @keyframes santaBob {
          0%,
          100% {
            transform: translateY(0px) rotate(-2deg);
          }
          50% {
            transform: translateY(-5px) rotate(2deg);
          }
        }
      `}</style>

      {/* Camada de neve acumulada + pisca-pisca no topo */}
      <div
        className="pointer-events-none fixed top-0 left-0 right-0 z-[60] overflow-hidden"
        aria-hidden="true"
      >
        {/* Borda superior com efeito de gelo/neve em azul-gelo (visível no fundo branco) */}
        <div
          className="h-2.5 w-full"
          style={{
            background:
              'linear-gradient(180deg, rgba(147,197,253,0.9) 0%, rgba(191,219,254,0.55) 65%, rgba(255,255,255,0) 100%)',
            boxShadow: '0 2px 8px rgba(59, 130, 246, 0.25)',
          }}
        />
        {/* Fiozinho verde de pinheiro + pisca-pisca */}
        <div className="relative -mt-1">
          <div className="h-0.5 w-full bg-emerald-700/80" />
          <div className="flex justify-around items-start -mt-0.5 px-2">
            {Array.from({ length: 18 }).map((_, idx) => {
              const color = LIGHT_COLORS[idx % LIGHT_COLORS.length];
              return (
                <span
                  key={idx}
                  className="inline-block w-2.5 h-3 rounded-full border border-black/15"
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 8px 2px ${color}`,
                    animation: `twinkle ${1.4 + (idx % 3) * 0.5}s ease-in-out infinite`,
                    animationDelay: `${(idx % 5) * 0.25}s`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Flocos de neve caindo em azul-gelo */}
      {snowEnabled && (
        <div
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
          aria-hidden="true"
        >
          {snowflakes.map((flake) => (
            <div
              key={flake.id}
              className="absolute -top-6 select-none"
              style={{
                left: `${flake.left}%`,
                opacity: Math.min(flake.opacity + 0.2, 0.9),
                animation: `snowfall ${flake.duration}s linear infinite`,
                animationDelay: `${flake.delay}s`,
              }}
            >
              {flake.id % 3 === 0 ? (
                <span
                  className="text-sky-400 drop-shadow-[0_0_2px_rgba(56,189,248,0.6)]"
                  style={{ fontSize: `${flake.size * 2.2}px` }}
                >
                  ❄️
                </span>
              ) : (
                <div
                  className="rounded-full bg-sky-400"
                  style={{
                    width: `${flake.size + 1}px`,
                    height: `${flake.size + 1}px`,
                    boxShadow: '0 0 6px rgba(56, 189, 248, 0.75)',
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Fiozinho discreto de luzinhas na parte de baixo */}
      <div
        className="pointer-events-none fixed bottom-0 left-0 right-0 z-[60] overflow-hidden"
        aria-hidden="true"
      >
        <div className="flex justify-around items-end pb-0.5 px-4">
          {Array.from({ length: 16 }).map((_, idx) => {
            const color = LIGHT_COLORS[(idx + 2) % LIGHT_COLORS.length];
            return (
              <span
                key={idx}
                className="inline-block w-2 h-2 rounded-full border border-black/10"
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 6px 1px ${color}`,
                  animation: `twinkle ${1.6 + (idx % 3) * 0.45}s ease-in-out infinite`,
                  animationDelay: `${(idx % 4) * 0.3}s`,
                }}
              />
            );
          })}
        </div>
        <div className="h-0.5 w-full bg-emerald-700/70" />
      </div>

      {/* Papai Noel interativo + controle de neve no canto inferior direito */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
        {santaMessage && (
          <div className="bg-white/95 backdrop-blur-sm border border-red-200 text-slate-800 text-xs font-semibold px-3 py-1.5 rounded-2xl shadow-lg animate-bounce">
            {santaMessage}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSnowEnabled((prev) => !prev)}
            title={snowEnabled ? 'Desligar neve' : 'Ligar neve'}
            className="w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow-md flex items-center justify-center text-sm transition-transform hover:scale-110"
          >
            {snowEnabled ? '❄️' : '☁️'}
          </button>

          <button
            type="button"
            onClick={handleSantaClick}
            title="Clique no Papai Noel!"
            className="w-11 h-11 rounded-full bg-gradient-to-br from-red-500 to-red-700 hover:from-red-400 hover:to-red-600 border-2 border-white shadow-lg flex items-center justify-center text-2xl transition-transform hover:scale-110"
            style={{ animation: 'santaBob 3s ease-in-out infinite' }}
          >
            🎅
          </button>
        </div>
      </div>
    </>
  );
}
