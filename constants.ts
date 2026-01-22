export const GRAVITY = 0.8;
export const JUMP_STRENGTH = -15;
export const GAME_SPEED_INITIAL = 7; 
export const MAX_GAME_SPEED = 13; 
export const PLAYER_SPEED = 10;
export const SPAWN_RATE_INITIAL = 90; 
export const MIN_SPAWN_INTERVAL = 35; 
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 450;
export const FLOOR_HEIGHT = 350;

// 33.9 seconds per phase roughly (approx 2034 frames at 60fps)
export const PHASE_DURATION_FRAMES = 2034; 
export const TARGET_FRAMES = PHASE_DURATION_FRAMES * 4; // ~135.6s total

export const COLORS = {
  pink: '#ffb7c5',
  hotPink: '#ff6b9d',
  darkPink: '#e24e83',
  brown: '#5b2b2b',
  bg: '#fffbf0',
  sayori: { bg: '#BFE6FF', accent: '#ff8da1' }, // Pastel Sky Blue & Coral Pink
  natsuki: { bg: '#ffe4e1', accent: '#ffb7c5' },
  yuri: { bg: '#1a0520', accent: '#440044' }, // Deep purple
  monika: { bg: '#2c1e4a', accent: '#ffb74d' } // Space classroom: Deep Purple & Warm Orange
};

export const QUOTES = [
  "This club is full of incredibly cute obstacles!",
  "Just Rhythm.",
  "Will you write the way into my heart?",
  "Load Me.",
  "I gently open the door...",
  "Play with me!",
];