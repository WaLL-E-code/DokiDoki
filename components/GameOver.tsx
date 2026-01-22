
import React, { useEffect, useState } from 'react';
import { QUOTES } from '../constants';
import { RotateCcw, Home, HeartCrack, Copy, Check, Terminal, Play, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../types';

interface GameOverProps {
  score: number;
  onRetry: () => void;
  onMenu: () => void;
  onStartEndless: () => void;
  isVictory?: boolean;
  isEndless?: boolean;
  leaderboard: LeaderboardEntry[];
  onSaveScore: (name: string, score: number) => void;
}

const SECRET_KEY = "Rueraa-Key-X";

const GameOver: React.FC<GameOverProps> = ({ 
  score, 
  onRetry, 
  onMenu, 
  onStartEndless, 
  isVictory = false, 
  isEndless = false,
  leaderboard,
  onSaveScore
}) => {
  const [quote, setQuote] = useState("");
  const [copied, setCopied] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Check if current score is top 5 for endless mode
  const isTopScore = leaderboard.length < 5 || score > (leaderboard[4]?.score || 0);

  useEffect(() => {
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  }, []);

  const handleCopyKey = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SECRET_KEY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmitScore = () => {
    if (playerName.trim()) {
      onSaveScore(playerName.trim(), score);
      setSubmitted(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-sm overflow-hidden px-4 py-4 md:p-8 select-none"
         style={{ padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }}>
        
        <style>{`
            @keyframes secret-glow {
                0% { box-shadow: 0 0 5px rgba(160, 32, 240, 0.4); }
                50% { box-shadow: 0 0 15px rgba(160, 32, 240, 0.6); }
                100% { box-shadow: 0 0 5px rgba(160, 32, 240, 0.4); }
            }
            .glitch-box {
                animation: secret-glow 3s infinite;
            }
            .main-card-container {
                max-height: 90vh;
                width: 100%;
                max-width: 500px;
                display: flex;
                flex-direction: column;
                background-color: white;
                border-radius: 1.5rem;
                border: 4px solid #ffb7c5;
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
                overflow: hidden;
            }
            .card-content {
                overflow-y: auto;
                padding: 1.5rem;
                display: flex;
                flex-direction: column;
                align-items: center;
                scrollbar-width: thin;
                scrollbar-color: #ffb7c5 transparent;
            }
            .card-content::-webkit-scrollbar {
                width: 6px;
            }
            .card-content::-webkit-scrollbar-thumb {
                background-color: #ffb7c5;
                border-radius: 10px;
            }
            .action-button {
                min-height: 48px;
                display: flex;
                align-items: center;
                justify-content: center;
                width: 100%;
                border-radius: 9999px;
                font-weight: 700;
                transition: all 0.2s;
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }
            .action-button:active {
                transform: scale(0.96);
            }
        `}</style>

        <div className="main-card-container animate-bounce-in">
            <div className="card-content">
                {/* Header Icon */}
                <div className="flex flex-col items-center mb-4 shrink-0">
                    <div className="mb-2">
                        {isVictory ? (
                            <span className="text-5xl animate-bounce block">🎉</span>
                        ) : (
                            <HeartCrack size={56} className="text-ddlc-hot-pink" strokeWidth={2} />
                        )}
                    </div>
                    <h1 className={`font-fredoka font-black text-3xl md:text-4xl text-center leading-tight ${isVictory ? 'text-yellow-500' : 'text-ddlc-hot-pink'}`}>
                        {isVictory ? "Poem Complete!" : (isEndless ? "Endless Over" : "Game Over")}
                    </h1>
                    <div className="font-fredoka font-bold text-lg md:text-xl text-ddlc-brown bg-pink-50 px-6 py-1 rounded-full border border-pink-100 mt-2 shadow-sm">
                        Score: {Math.floor(score)}
                    </div>
                </div>

                {/* ENDLESS MODE HIGH SCORE ENTRY */}
                {isEndless && isTopScore && !submitted && (
                    <div className="w-full mb-6 p-4 bg-yellow-50 border-2 border-yellow-200 rounded-2xl flex flex-col items-center shrink-0">
                        <p className="font-fredoka font-bold text-yellow-700 uppercase text-xs tracking-widest mb-2 flex items-center gap-2">
                            <Trophy size={16} /> NEW HIGH SCORE!
                        </p>
                        <div className="flex w-full gap-2">
                            <input 
                                type="text" 
                                maxLength={12}
                                placeholder="Your Name"
                                className="flex-grow px-4 h-11 rounded-xl border-2 border-yellow-300 focus:outline-none focus:border-yellow-500 font-fredoka text-base"
                                value={playerName}
                                onChange={(e) => setPlayerName(e.target.value)}
                            />
                            <button 
                                onClick={handleSubmitScore}
                                className="bg-yellow-500 text-white px-5 h-11 rounded-xl font-bold hover:bg-yellow-600 transition-colors shadow-sm"
                            >
                                SAVE
                            </button>
                        </div>
                    </div>
                )}

                {/* WIN SCREEN ONLY: Secret Key Section */}
                {isVictory && !isEndless && (
                    <div className="w-full mb-6 flex flex-col items-center shrink-0">
                        <p className="font-fredoka text-[10px] text-purple-600 font-bold mb-2 flex items-center gap-1 uppercase tracking-[0.2em]">
                            <Terminal size={12} /> Access key to internal files:
                        </p>
                        <div className="w-full flex items-stretch gap-2">
                            <div className="flex-grow glitch-box border-2 border-purple-200 bg-purple-50 rounded-xl px-3 h-11 flex items-center justify-center font-mono text-sm font-bold text-purple-900 overflow-hidden whitespace-nowrap">
                                {SECRET_KEY}
                            </div>
                            <button 
                                onClick={handleCopyKey}
                                className={`px-4 h-11 rounded-xl border-2 font-fredoka font-bold transition-all flex items-center gap-2 min-w-[90px] justify-center text-xs ${copied ? 'bg-green-500 border-green-600 text-white' : 'bg-purple-100 border-purple-200 text-purple-600'}`}
                            >
                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                <span>{copied ? 'OK' : 'Copy'}</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Quote / Message */}
                <div className="w-full bg-[#fffbf0] border-l-4 border-ddlc-pink p-3 rounded-r-lg mb-6 shrink-0 shadow-sm">
                    <p className="font-fredoka italic text-ddlc-brown text-sm md:text-base text-center opacity-90 leading-relaxed">
                        "{isVictory ? "You wrote the way into their hearts!" : quote}"
                    </p>
                </div>

                {/* Button Actions */}
                <div className="flex flex-col gap-3 w-full shrink-0">
                    {/* WIN SCREEN ONLY: Endless Mode Toggle */}
                    {isVictory && !isEndless && (
                        <button 
                            onClick={onStartEndless}
                            className="action-button bg-purple-600 hover:bg-purple-700 border-[3px] border-white shadow-lg text-white"
                        >
                            <div className="flex items-center gap-2">
                                <Play className="text-white" size={18} fill="white" />
                                <span className="text-base tracking-widest">ENTER ENDLESS MODE</span>
                            </div>
                        </button>
                    )}

                    <button 
                        onClick={onRetry}
                        className="action-button bg-[#ffeef5] border-[3px] border-[#ffb7c5] text-ddlc-hot-pink hover:bg-[#ffdae8]"
                    >
                        <div className="flex items-center gap-2">
                            <RotateCcw size={18} strokeWidth={2.5} />
                            <span className="text-base">{isEndless ? "Try Again" : "Retry Poem"}</span>
                        </div>
                    </button>

                    <button 
                        onClick={onMenu}
                        className="action-button bg-white border-[3px] border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-500"
                    >
                        <div className="flex items-center gap-2">
                            <Home size={18} strokeWidth={2.5} />
                            <span className="text-base">Main Menu</span>
                        </div>
                    </button>
                </div>
                
                {/* Visual padding at bottom for scrollability */}
                <div className="h-2 shrink-0"></div>
            </div>
        </div>
    </div>
  );
};

export default GameOver;
