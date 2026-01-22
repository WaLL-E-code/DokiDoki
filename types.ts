
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
  LEADERBOARD = 'LEADERBOARD',
}

export interface LeaderboardEntry {
  name: string;
  score: number;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  dy: number;
  dx: number;
  isGrounded: boolean;
  rotation: number;
  hasShield: boolean;
}

export type ObstacleBehavior = 'NORMAL' | 'SWEEPER' | 'FUNNEL' | 'STAGGER';

export type PowerUpType = 'SLOW_MO' | 'SHIELD' | 'CLEAR';

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'BLOCK' | 'GLITCH';
  behavior: ObstacleBehavior; 
  passed: boolean;
  rotation?: number;
  rotationSpeed?: number;
  initialX?: number;
  targetX?: number; // For Funnel behavior
  fallSpeedModifier?: number;
  color: string;
  pattern: 'HEART' | 'STAR' | 'DIAMOND' | 'GLITCH' | 'CAT' | 'EYE' | 'TEXT' | 'CUPCAKE' | 'BOOK' | 'TEA_CUP' | 'KNIFE' | 'BOW' | 'CLOUD';
  trail: { x: number; y: number }[];
  drift?: number; 
  driftFrequency?: number;
  passFlash?: number;
  
  // Bouncing mechanics (Natsuki Phase)
  vx?: number;
  vy?: number;
  isBouncingCupcake?: boolean;

  // Power-up specific
  isPowerUp?: boolean;
  powerUpType?: PowerUpType;
}

export interface YuriCut {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  timer: number;
  status: 'WARNING' | 'SLASH' | 'SCAR' | 'DONE';
}

export interface Warning {
  x: number;
  width: number;
  targetX?: number; // Where it will land
  color: string;
  life: number;
  maxLife: number;
  phase: number;
  obstacleToSpawn: Obstacle;
  isPowerUp?: boolean; // New flag for golden indicators
}

export interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  color: string;
  size: number;
}

export interface DeletionTarget {
  active: boolean;
  state: 'TRACKING' | 'LOCKED' | 'EXECUTING';
  x: number;
  y: number;
  width: number;
  height: number;
  timer: number;
  lastActivationTime: number;
}

export interface DeathShard {
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  life: number;
}

export interface BokehParticle {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  baseAlpha: number;
  pulsePhase: number;
}

export interface Feather {
  x: number;
  y: number;
  dy: number;
  dx: number;
  rotation: number;
  rotationSpeed: number;
  swayPhase: number;
  opacity: number;
}

export interface Cloud {
  x: number;
  y: number;
  speed: number;
  size: number;
  opacity: number;
}

export interface Petal {
  x: number;
  y: number;
  dx: number;
  dy: number;
  rotation: number;
  rotationSpeed: number;
  size: number;
  life: number;
}

export interface InkParticle {
  x: number;
  y: number;
  size: number;
  maxSize: number;
  growthRate: number;
  opacity: number;
  rotation: number;
  rotationSpeed: number;
}
