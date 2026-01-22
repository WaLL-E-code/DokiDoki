
import React, { useEffect, useState } from 'react';
import { GameState, LeaderboardEntry } from '../types';
import { FileEdit, Trophy, AlertTriangle, ArrowLeft } from 'lucide-react';

interface MenuProps {
  onStart: () => void;
  highScore: number;
  leaderboard: LeaderboardEntry[];
}

const Menu: React.FC<MenuProps> = ({ onStart, highScore, leaderboard }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isGlitching, setIsGlitching] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const handleStartGame = () => {
    setIsTransitioning(true);
    const audio = new Audio('https://files.catbox.moe/cohr4k.mp3');
    audio.volume = 0.6;
    audio.play().catch(e => console.debug("Audio play blocked", e));
    setTimeout(() => {
      onStart();
    }, 2000);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;
      setOffset({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    let timeoutId: number;
    const triggerGlitch = () => {
      const delay = Math.random() * 5000 + 4000; 
      timeoutId = window.setTimeout(() => {
        setIsGlitching(true);
        const duration = Math.random() * 150 + 50;
        setTimeout(() => {
          setIsGlitching(false);
          triggerGlitch();
        }, duration);
      }, delay);
    };
    triggerGlitch();
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (showLeaderboard) {
    return (
      <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#ffe6eb] px-4 py-6 md:p-8"
           style={{ padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }}>
        <div className="absolute inset-0 z-0 opacity-50 pointer-events-none bg-repeat" style={{ backgroundImage: `radial-gradient(circle, #ffb7c5 3px, transparent 3px)`, backgroundSize: '30px 30px' }} />
        
        <div className="relative bg-white rounded-3xl border-[4px] border-pink-200 shadow-2xl flex flex-col w-full max-w-[500px] h-full max-h-[90vh] z-10 animate-fade-in overflow-hidden">
           <div className="p-6 md:p-8 flex flex-col h-full">
              <div className="flex items-center gap-3 mb-6 shrink-0">
                  <Trophy size={32} className="text-yellow-500" fill="#EAB308" />
                  <h1 className="font-fredoka font-black text-3xl text-ddlc-hot-pink tracking-tight">Hall of Fame</h1>
              </div>

              <div className="flex-grow overflow-y-auto pr-2 space-y-3 mb-6 custom-scrollbar">
                  {leaderboard.length > 0 ? (
                    leaderboard.map((entry, idx) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-pink-50 rounded-2xl border-2 border-pink-100 shadow-sm shrink-0">
                        <div className="flex items-center gap-4">
                          <span className="font-fredoka font-black text-2xl text-ddlc-pink w-6">{idx + 1}</span>
                          <span className="font-fredoka font-bold text-lg text-ddlc-brown truncate max-w-[140px]">{entry.name}</span>
                        </div>
                        <span className="font-fredoka font-black text-2xl text-ddlc-hot-pink">{Math.floor(entry.score)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-10 text-ddlc-pink font-fredoka text-lg italic">No poems written yet...</div>
                  )}
              </div>

              <button 
                  onClick={() => setShowLeaderboard(false)}
                  className="w-full h-12 bg-[#ffeef5] border-[3px] border-[#ffb7c5] rounded-full flex items-center justify-center transition-all shrink-0 active:scale-95"
              >
                  <div className="flex items-center gap-2">
                      <ArrowLeft className="text-ddlc-hot-pink" size={24} strokeWidth={2.5} />
                      <span className="font-fredoka font-bold text-lg text-ddlc-hot-pink">Back</span>
                  </div>
              </button>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen relative overflow-hidden transition-colors duration-75 ${isGlitching ? 'bg-[#1a1a1a]' : ''}`}>
       <style>{`
          @keyframes glitch-skew {
            0% { transform: skew(0deg); }
            20% { transform: skew(-2deg); }
            40% { transform: skew(2deg); }
            60% { transform: skew(-1deg); }
            80% { transform: skew(1deg); }
            100% { transform: skew(0deg); }
          }
          @keyframes rgb-split {
             0% { text-shadow: -2px 0 red, 2px 0 blue; }
             50% { text-shadow: 2px 0 red, -2px 0 blue; }
             100% { text-shadow: -2px 0 red, 2px 0 blue; }
          }
          .animate-fade-in {
            animation: fadeIn 0.8s ease-out forwards;
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        `}</style>

      {isTransitioning && (
        <div className="fixed inset-0 bg-white z-[100] flex items-center justify-center animate-fade-in">
            <p className="font-fredoka text-3xl md:text-4xl text-ddlc-brown italic tracking-widest opacity-80">
                open the door
            </p>
        </div>
      )}

      {isGlitching && (
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none bg-repeat" style={{ backgroundImage: `radial-gradient(circle, #fff 1px, transparent 1px)`, backgroundSize: '10px 10px' }} />
      )}

      <div 
        className={`relative bg-white rounded-3xl p-8 md:p-12 w-full max-w-[600px] border-[3px] shadow-xl flex flex-col items-center transition-all duration-75 ease-out will-change-transform z-10 ${isGlitching ? 'border-purple-600 translate-x-[2px]' : 'border-pink-200'}`}
        style={{
          transform: `
            perspective(1000px)
            rotateY(${isGlitching ? 0 : offset.x * 2}deg) 
            rotateX(${isGlitching ? 0 : -offset.y * 2}deg)
            translate(${isGlitching ? 0 : offset.x * 10}px, ${isGlitching ? 0 : offset.y * 10}px)
          `,
          animation: isGlitching ? 'glitch-skew 0.3s infinite' : 'none'
        }}
      >
        <div className="text-center mb-8 relative z-10 select-none min-h-[100px] md:min-h-[140px] flex flex-col justify-center items-center">
            {isGlitching ? (
                <div className="relative">
                    <h1 className="font-fredoka font-black text-5xl md:text-8xl text-purple-900 tracking-tighter leading-none" style={{ animation: 'rgb-split 0.1s infinite' }}>
                        Doki Doki
                    </h1>
                     <div className="absolute inset-0 bg-white mix-blend-difference opacity-20 animate-pulse"></div>
                    <h2 className="font-mono font-bold text-xl md:text-3xl text-black tracking-[0.5em] mt-2 uppercase">
                        ERR_RYTHM_0
                    </h2>
                </div>
            ) : (
                <>
                    <h1 className="relative font-fredoka font-black text-5xl md:text-7xl text-[#ff6b9d] tracking-tight leading-none">
                        <span className="absolute inset-0 text-stroke-white z-[-1]" aria-hidden="true">Doki Doki</span>
                        <span className="relative drop-shadow-md">Doki Doki</span>
                    </h1>
                    <h2 className="font-fredoka font-bold text-xl md:text-3xl text-[#ff9db8] tracking-[0.2em] mt-2 uppercase">
                        Rhythm Club
                    </h2>
                </>
            )}
        </div>

        <div className="flex flex-col gap-4 w-full max-w-[320px] mb-8">
            <button 
                onClick={handleStartGame}
                disabled={isTransitioning}
                className={`w-full h-14 border-[3px] rounded-full flex items-center justify-center transition-all transform active:scale-95 shadow-sm ${isGlitching ? 'bg-purple-900 border-black text-white font-mono' : 'bg-[#ffeef5] hover:bg-[#ffdceb] border-[#ffb7c5] text-[#ff6b9d]'} ${isTransitioning ? 'opacity-50 cursor-wait' : ''}`}
            >
                <div className="flex items-center gap-3">
                    {isGlitching ? <AlertTriangle size={24} /> : <FileEdit size={24} strokeWidth={2.5} />}
                    <span className="font-fredoka font-bold text-xl uppercase tracking-widest">
                        {isGlitching ? "RUN" : "New Game"}
                    </span>
                </div>
            </button>

            <button 
                onClick={() => setShowLeaderboard(true)}
                className="w-full h-14 bg-white border-[3px] border-[#e2e8f0] rounded-full flex items-center justify-center transition-all transform active:scale-95 shadow-sm"
            >
                <div className="flex items-center gap-3">
                    <Trophy className="text-yellow-500" size={24} strokeWidth={2.5} fill="#EAB308" />
                    <span className="font-fredoka font-bold text-xl text-slate-500 uppercase tracking-widest">Leaderboard</span>
                </div>
            </button>
        </div>

        <div className="text-center space-y-2 select-none">
            <p className={`font-fredoka text-base md:text-lg font-medium italic ${isGlitching ? "text-purple-800 font-mono scale-x-[-1]" : "text-[#ffb7c5]"}`}>
                {isGlitching ? "There is no happiness here." : "Will you write the way into his heart?"}
            </p>
            <div className="flex flex-col items-center">
              <p className="font-fredoka text-pink-200 text-xs font-bold uppercase tracking-widest opacity-60">High Score</p>
              <p className="font-fredoka text-[#ff6b9d] text-xl font-black">{highScore}</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Menu;
