
import React, { useState, useEffect, useRef } from 'react';
import Menu from './components/Menu';
import Game from './components/Game';
import GameOver from './components/GameOver';
import { GameState, LeaderboardEntry } from './types';
import { RotateCw, Play, Laptop } from 'lucide-react';

function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isEndless, setIsEndless] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [useSpecialTrack, setUseSpecialTrack] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  
  const audioMenuRef = useRef<HTMLAudioElement | null>(null);
  const audioGameRef = useRef<HTMLAudioElement | null>(null);
  const audioSpecialRef = useRef<HTMLAudioElement | null>(null);

  // Orientation Detection Logic
  useEffect(() => {
    const checkOrientation = () => {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const isPortraitMode = window.innerHeight > window.innerWidth;
      const isVeryThin = window.innerWidth / window.innerHeight < 0.8;
      setIsPortrait(isPortraitMode && (isMobile || isVeryThin));
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  // Initialize data and audio
  useEffect(() => {
    const savedScore = localStorage.getItem('ddlc-rhythm-highscore');
    if (savedScore) setHighScore(parseInt(savedScore, 10));

    const savedLeaderboard = localStorage.getItem('ddlc-leaderboard');
    if (savedLeaderboard) setLeaderboard(JSON.parse(savedLeaderboard));
    
    if (!audioMenuRef.current) {
        const audio = new Audio('https://files.catbox.moe/dt1q8r.mp3');
        audio.loop = true;
        audio.volume = 0.5;
        audioMenuRef.current = audio;
    }

    if (!audioGameRef.current) {
        const audio = new Audio('https://files.catbox.moe/w0v0n5.mp3');
        audio.loop = true;
        audio.volume = 0.4;
        audioGameRef.current = audio;
    }

    if (!audioSpecialRef.current) {
        const audio = new Audio('https://files.catbox.moe/rc2ryv.mp3');
        audio.loop = true;
        audio.volume = 0.5;
        audioSpecialRef.current = audio;
    }
  }, []);

  useEffect(() => {
    if (!hasInteracted || !audioMenuRef.current || !audioGameRef.current || !audioSpecialRef.current) return;

    if (isPortrait) {
      audioMenuRef.current.pause();
      audioGameRef.current.pause();
      audioSpecialRef.current.pause();
      return;
    }

    if (gameState === GameState.MENU) {
      audioGameRef.current.pause();
      audioGameRef.current.currentTime = 0;
      audioSpecialRef.current.pause();
      audioSpecialRef.current.currentTime = 0;
      setUseSpecialTrack(false);
      audioMenuRef.current.play().catch(err => console.debug("Menu audio blocked", err));
    } 
    else if (gameState === GameState.PLAYING) {
      audioMenuRef.current.pause();
      if (useSpecialTrack) {
        if (audioGameRef.current.currentTime > 0) audioGameRef.current.pause();
        audioSpecialRef.current.play().catch(err => console.debug("Special music blocked", err));
      } else {
        audioSpecialRef.current.pause();
        audioGameRef.current.play().catch(err => console.debug("Game music blocked", err));
      }
    } 
    else {
      audioGameRef.current.pause();
      audioMenuRef.current.pause();
      audioSpecialRef.current.pause();
    }
  }, [gameState, useSpecialTrack, isPortrait, hasInteracted]);

  const handleStartInteraction = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (err) {
      console.warn("Fullscreen request failed", err);
    }
    if (audioMenuRef.current) {
        audioMenuRef.current.play().catch(e => console.debug("Initial play failed", e));
    }
    setHasInteracted(true);
  };

  const handleGameOver = (finalScore: number, isVictory: boolean = false) => {
    setScore(finalScore);
    if (finalScore > highScore) {
      setHighScore(finalScore);
      localStorage.setItem('ddlc-rhythm-highscore', finalScore.toString());
    }
    setGameState(isVictory ? GameState.VICTORY : GameState.GAME_OVER);
  };

  const saveToLeaderboard = (name: string, newScore: number) => {
    const newEntry: LeaderboardEntry = { name, score: newScore };
    const updated = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    setLeaderboard(updated);
    localStorage.setItem('ddlc-leaderboard', JSON.stringify(updated));
  };

  const renderState = () => {
    if (isPortrait || !hasInteracted) return null;

    switch (gameState) {
      case GameState.MENU:
        return <Menu 
          onStart={() => { setIsEndless(false); setGameState(GameState.PLAYING); }} 
          highScore={highScore} 
          leaderboard={leaderboard} 
        />;
      case GameState.PLAYING:
        return (
          <Game 
            isEndless={isEndless}
            setGameState={(state) => {
               if (state === GameState.GAME_OVER) {
                   handleGameOver(score);
               } else if (state === GameState.VICTORY) {
                   handleGameOver(score, true);
               } else {
                   setGameState(state);
               }
            }} 
            setScore={setScore} 
            onTriggerGlitch={() => setUseSpecialTrack(true)}
            onEndGlitch={() => setUseSpecialTrack(false)}
          />
        );
      case GameState.GAME_OVER:
      case GameState.VICTORY:
        return (
          <GameOver 
            score={score} 
            leaderboard={leaderboard}
            isEndless={isEndless}
            onRetry={() => {
              setUseSpecialTrack(false);
              if (audioGameRef.current) audioGameRef.current.currentTime = 0;
              setGameState(GameState.PLAYING);
            }} 
            onMenu={() => {
              setUseSpecialTrack(false);
              setGameState(GameState.MENU);
            }} 
            onStartEndless={() => {
              setIsEndless(true);
              setUseSpecialTrack(false);
              if (audioGameRef.current) audioGameRef.current.currentTime = 0;
              setGameState(GameState.PLAYING);
            }}
            onSaveScore={saveToLeaderboard}
            isVictory={gameState === GameState.VICTORY}
          />
        );
      default:
        return <Menu onStart={() => setGameState(GameState.PLAYING)} highScore={highScore} leaderboard={leaderboard} />;
    }
  };

  return (
    <div className="w-full h-screen font-fredoka text-ddlc-brown select-none relative overflow-hidden bg-[#ffe6eb]">
      <style>{`
        @keyframes rotate-phone {
          0% { transform: rotate(0deg); }
          25% { transform: rotate(90deg); }
          50% { transform: rotate(90deg); }
          75% { transform: rotate(0deg); }
          100% { transform: rotate(0deg); }
        }
        .animate-rotate-phone { animation: rotate-phone 3s ease-in-out infinite; }
      `}</style>

      {(!hasInteracted || isPortrait) && (
        <div className="fixed inset-0 bg-[#ffe6eb] z-[9999] flex flex-col items-center justify-center p-8 text-center transition-all duration-500">
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #ffb7c5 4px, transparent 4px)', backgroundSize: '40px 40px' }} />
          <div className="relative z-10 max-w-lg w-full bg-white rounded-3xl p-10 border-4 border-ddlc-pink shadow-2xl animate-fade-in">
            {isPortrait ? (
                <div className="flex flex-col items-center">
                    <div className="mb-8 relative">
                         <div className="w-20 h-36 border-4 border-ddlc-hot-pink rounded-2xl flex items-center justify-center animate-rotate-phone shadow-lg bg-white">
                            <div className="w-12 h-1 bg-ddlc-pink/50 absolute bottom-4 rounded-full"></div>
                            <RotateCw size={48} className="text-ddlc-hot-pink opacity-80" />
                         </div>
                    </div>
                    <h2 className="text-ddlc-hot-pink text-3xl font-bold mb-4">Landscape Required</h2>
                    <p className="text-ddlc-brown text-lg opacity-80">Please rotate your device to the side to start the poem!</p>
                </div>
            ) : (
                <div className="flex flex-col items-center">
                    <div className="mb-6 animate-float">
                         <div className="w-24 h-24 bg-ddlc-hot-pink rounded-full flex items-center justify-center shadow-lg border-4 border-white">
                            <Play size={48} className="text-white ml-2" fill="white" />
                         </div>
                    </div>
                    <h1 className="font-fredoka font-black text-4xl md:text-5xl text-ddlc-hot-pink mb-2 tracking-tight">Doki Doki</h1>
                    <h2 className="font-fredoka font-bold text-xl text-ddlc-pink uppercase tracking-[0.2em] mb-8">Rhythm Club</h2>
                    <button 
                        onClick={handleStartInteraction}
                        className="group relative w-full bg-ddlc-hot-pink hover:bg-ddlc-dark-pink text-white rounded-full py-5 px-10 flex items-center justify-center transition-all transform hover:scale-105 active:scale-95 shadow-xl border-4 border-white"
                    >
                        <div className="flex items-center gap-3">
                            <Laptop className="text-white" size={28} strokeWidth={2.5} />
                            <span className="font-fredoka font-bold text-2xl uppercase tracking-widest">Start Game</span>
                        </div>
                    </button>
                    <p className="mt-8 text-ddlc-brown/60 font-fredoka italic text-sm">This will request fullscreen and enable audio.</p>
                </div>
            )}
          </div>
        </div>
      )}

      <div className={`w-full h-full transition-opacity duration-1000 ${hasInteracted && !isPortrait ? 'opacity-100' : 'opacity-0'}`}>
         {renderState()}
      </div>
    </div>
  );
}

export default App;
