
import React, { useRef, useEffect, useCallback, useState } from 'react';
import { GameState, Player, Obstacle, Particle, BokehParticle, Feather, ObstacleBehavior, Cloud, Petal, InkParticle, PowerUpType, Warning, DeathShard, DeletionTarget, YuriCut } from '../types';
import { GRAVITY, JUMP_STRENGTH, GAME_SPEED_INITIAL, MAX_GAME_SPEED, PLAYER_SPEED, CANVAS_WIDTH, CANVAS_HEIGHT, FLOOR_HEIGHT, COLORS, TARGET_FRAMES, MIN_SPAWN_INTERVAL, PHASE_DURATION_FRAMES, SPAWN_RATE_INITIAL } from '../constants';
import { Heart, Shield, CloudSun, Cat, BookOpen, PenTool, Sparkles, MessageCircle, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';

const SPAWN_CONFIG = {
  INTRO_DURATION_MS: 3000, 
  BLOCKS_PER_LINE: 5,      
};

const PALETTES = {
  SAYORI: ['#ff8da1', '#ffb7c5', '#ffcad4', '#ffffff'], 
  NATSUKI: ['#ffb7c5', '#ff6b9d', '#ffcada', '#ffffff'],
  YURI: ['#3e004e', '#5b1e6e', '#2a0038', '#78244c'], 
  MONIKA: ['#ffffff', '#50c878', '#ffb74d', '#ffcc00'], 
};

const PHASE_DIALOGS: Record<number, { name: string; color: string; text: string; bg: string }> = {
  1: { 
    name: 'Sayori', 
    color: '#ff8da1', 
    bg: '#fff',
    text: "Ehehe~ I'm so happy you joined! Let's write a poem together, okay?" 
  },
  2: { 
    name: 'Natsuki', 
    color: '#ffb7c5', 
    bg: '#fff',
    text: "Don't think I'm gonna go easy on you just because you're new! Keep up! I've given you some special buttons to help you dodge!" 
  },
  3: { 
    name: 'Yuri', 
    color: '#5b1e6e', 
    bg: '#fbf0ff',
    text: "Umm... I hope you find this atmosphere... relaxing. Please, take your time." 
  },
  4: { 
    name: 'Monika', 
    color: '#50c878', 
    bg: '#f0fff5',
    text: "Finally, it's just us. I've been waiting for this moment. Just me." 
  }
};

interface GameProps {
  setGameState: (state: GameState) => void;
  setScore: (score: number) => void;
  onTriggerGlitch?: () => void;
  onEndGlitch?: () => void;
  isEndless?: boolean;
}

const PLATFORM_MARGIN = 120;
const PLATFORM_LEFT = PLATFORM_MARGIN;
const PLATFORM_RIGHT = CANVAS_WIDTH - PLATFORM_MARGIN;
const PLATFORM_WIDTH = PLATFORM_RIGHT - PLATFORM_LEFT;
const BLOCK_WIDTH = PLATFORM_WIDTH / SPAWN_CONFIG.BLOCKS_PER_LINE;

const Game: React.FC<GameProps> = ({ setGameState, setScore, onTriggerGlitch, onEndGlitch, isEndless = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scoreContainerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const framesRef = useRef<number>(0);
  const gameFramesRef = useRef<number>(0); 
  const startTimeRef = useRef<number>(Date.now());
  const introFinishedRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  
  const [showIntro, setShowIntro] = useState(!isEndless);
  const [introStep, setIntroStep] = useState(0);
  const [activeDialog, setActiveDialog] = useState<{ name: string; color: string; text: string; bg: string } | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  
  const [currentHP, setCurrentHP] = useState(3);
  const [phaseNum, setPhaseNum] = useState(1);
  const [displayScore, setDisplayScore] = useState(0);
  const [hasShield, setHasShield] = useState(false);

  const currentPhaseRef = useRef<number>(1);
  const transitionGlitchTimerRef = useRef<number>(0);
  const natsukiSnapTimerRef = useRef<number>(0); 
  const yuriDistortionRef = useRef<number>(0);
  const hasShownPhase1DialogRef = useRef<boolean>(false);
  
  const natsukiSplatterTimerRef = useRef<number>(0);
  const natsukiDistortionTimerRef = useRef<number>(0);
  const natsukiDistortionTypeRef = useRef<'ZOOM' | 'TILT'>('ZOOM');
  const cupcakeHPRef = useRef<number>(3);
  const safeTransitionTimerRef = useRef<number>(0);

  const endlessNextPhaseFrameRef = useRef<number>(0);
  const endlessSpeedMultiplierRef = useRef<number>(1.0);
  const lastSpeedIncreaseFrameRef = useRef<number>(0);

  const yuriCutsRef = useRef<YuriCut[]>([]);
  const lastYuriCutFrameRef = useRef<number>(0);

  const uiDeletedRef = useRef<boolean>(false);
  const deletionTargetRef = useRef<DeletionTarget>({
      active: false,
      state: 'TRACKING',
      x: 0,
      y: 0,
      width: 140, 
      height: CANVAS_HEIGHT,
      timer: 0,
      lastActivationTime: 0
  });

  const controlInversionTimerRef = useRef<number>(0);
  const lastControlInversionTimeRef = useRef<number>(0);
  const controlGlitchTextTimerRef = useRef<number>(0);
  
  const lastSafeLaneRef = useRef<number>(2); 
  const lastPatternMaskRef = useRef<string>("");
  const patternRepeatCountRef = useRef<number>(0);

  const slowMotionTimerRef = useRef<number>(0);
  const lastPowerUpFrameRef = useRef<number>(0);
  
  const whiteVoidOpacityRef = useRef<number>(0);
  const spaceWindowsRef = useRef<{x: number, width: number, height: number}[]>([]);

  const isJumpingRef = useRef<boolean>(false);
  const invincibilityTimerRef = useRef<number>(0);
  
  const cloudsRef = useRef<Cloud[]>([]);
  const petalsRef = useRef<Petal[]>([]);
  const inkParticlesRef = useRef<InkParticle[]>([]);
  const bokehParticlesRef = useRef<BokehParticle[]>([]);
  const feathersRef = useRef<Feather[]>([]);
  const visualizerRingsRef = useRef<{ radius: number; alpha: number }[]>([]);
  const bleedIntensityRef = useRef<number>(0);
  
  const deathShardsRef = useRef<DeathShard[]>([]);
  const deathAnimationTimerRef = useRef<number>(0);
  const deathShakeIntensityRef = useRef<number>(0);

  const [isAutoplay, setIsAutoplay] = useState(false);
  const [godModeActive, setGodModeActive] = useState(false);
  const isGodModeRef = useRef<boolean>(false);
  
  const playerRef = useRef<Player>({
    x: CANVAS_WIDTH / 2 - 20,
    y: FLOOR_HEIGHT - 40,
    width: 40,
    height: 40,
    dy: 0,
    dx: 0,
    isGrounded: true,
    rotation: 0,
    hasShield: false,
  });
  
  const obstaclesRef = useRef<Obstacle[]>([]);
  const warningsRef = useRef<Warning[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const speedRef = useRef<number>(GAME_SPEED_INITIAL);
  const isGameOverRef = useRef<boolean>(false);
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (showIntro) {
        const t1 = setTimeout(() => setIntroStep(1), 500); 
        const t2 = setTimeout(() => setIntroStep(2), 1000); 
        const t3 = setTimeout(() => setIntroStep(3), 1500); 
        const t4 = setTimeout(() => setIntroStep(4), 2000); 
        const t5 = setTimeout(() => setIntroStep(5), 2300); 
        const t6 = setTimeout(() => setShowIntro(false), 3000); 
        return () => {
            clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
            clearTimeout(t4); clearTimeout(t5); clearTimeout(t6);
        };
    } else {
        introFinishedRef.current = true;
    }
  }, [showIntro]);

  const toggleGodMode = () => {
    isGodModeRef.current = !isGodModeRef.current;
    setGodModeActive(isGodModeRef.current);
    playSound('powerup');
  };

  const playSound = (type: 'jump' | 'die' | 'glitch' | 'score' | 'snap' | 'dialog' | 'powerup') => {
    if (!audioCtxRef.current) return;
    
    if (type === 'snap') {
        const bufferSize = audioCtxRef.current.sampleRate * 0.1; 
        const buffer = audioCtxRef.current.createBuffer(1, bufferSize, audioCtxRef.current.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize); 
        }
        const noise = audioCtxRef.current.createBufferSource();
        noise.buffer = buffer;
        const noiseGain = audioCtxRef.current.createGain();
        noiseGain.gain.setValueAtTime(0.2, audioCtxRef.current.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.1);
        noise.connect(noiseGain);
        noiseGain.connect(audioCtxRef.current.destination);
        noise.start();
        return;
    }

    const osc = audioCtxRef.current.createOscillator();
    const gain = audioCtxRef.current.createGain();
    osc.connect(gain);
    gain.connect(audioCtxRef.current.destination);

    if (type === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(400, audioCtxRef.current.currentTime);
      osc.frequency.exponentialRampToValueAtTime(600, audioCtxRef.current.currentTime + 0.1);
      gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.1);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.1);
    } else if (type === 'powerup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, audioCtxRef.current.currentTime);
      osc.frequency.linearRampToValueAtTime(880, audioCtxRef.current.currentTime + 0.1);
      osc.frequency.linearRampToValueAtTime(1320, audioCtxRef.current.currentTime + 0.2);
      gain.gain.setValueAtTime(0.1, audioCtxRef.current.currentTime);
      gain.gain.linearRampToValueAtTime(0, audioCtxRef.current.currentTime + 0.3);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.3);
    } else if (type === 'dialog') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, audioCtxRef.current.currentTime);
      osc.frequency.linearRampToValueAtTime(800, audioCtxRef.current.currentTime + 0.05);
      gain.gain.setValueAtTime(0.05, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.1);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.1);
    } else if (type === 'die') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, audioCtxRef.current.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, audioCtxRef.current.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtxRef.current.currentTime + 0.3);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + 0.3);
    } else if (type === 'glitch') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(Math.random() * 500 + 200, audioCtxRef.current.currentTime);
        gain.gain.setValueAtTime(0.05, audioCtxRef.current.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtxRef.current.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtxRef.current.currentTime + 0.1);
    } else if (type === 'score') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtxRef.current.currentTime);
        gain.gain.setValueAtTime(0.03, audioCtxRef.current.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtxRef.current.currentTime + 0.1);
    }
  };

  const spawnParticles = (x: number, y: number, color: string, isHeart: boolean = false) => {
    const count = isHeart ? 5 : 8;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x,
        y,
        dx: (Math.random() - 0.5) * (isHeart ? 4 : 8),
        dy: (Math.random() - 0.5) * (isHeart ? 4 : 8) - (isHeart ? 2 : 0),
        life: 1.0,
        color,
        size: Math.random() * 5 + 2,
      });
    }
  };

  const resetGame = () => {
    playerRef.current = {
      x: CANVAS_WIDTH / 2 - 20,
      y: FLOOR_HEIGHT - 40,
      width: 40,
      height: 40,
      dy: 0,
      dx: 0,
      isGrounded: true,
      rotation: 0,
      hasShield: false,
    };
    isJumpingRef.current = false;
    obstaclesRef.current = [];
    warningsRef.current = [];
    particlesRef.current = [];
    deathShardsRef.current = [];
    deathAnimationTimerRef.current = 0;
    deathShakeIntensityRef.current = 0;
    
    bokehParticlesRef.current = [];
    feathersRef.current = [];
    visualizerRingsRef.current = [];
    cloudsRef.current = [];
    petalsRef.current = [];
    inkParticlesRef.current = [];
    yuriCutsRef.current = [];
    lastYuriCutFrameRef.current = 0;
    safeTransitionTimerRef.current = 0;

    natsukiSplatterTimerRef.current = 0;
    natsukiDistortionTimerRef.current = 0;
    cupcakeHPRef.current = 3;
    setCurrentHP(3);

    scoreRef.current = 0;
    setDisplayScore(0);
    speedRef.current = GAME_SPEED_INITIAL;
    framesRef.current = 0;
    gameFramesRef.current = 0;
    currentPhaseRef.current = 1;
    setPhaseNum(1);
    transitionGlitchTimerRef.current = 0;
    invincibilityTimerRef.current = 0;
    bleedIntensityRef.current = 0;
    whiteVoidOpacityRef.current = 0;
    slowMotionTimerRef.current = 0;
    lastPowerUpFrameRef.current = 0;
    hasShownPhase1DialogRef.current = false;
    isPausedRef.current = false;
    setActiveDialog(null);
    lastSafeLaneRef.current = 2;
    lastPatternMaskRef.current = "";
    patternRepeatCountRef.current = 0;
    uiDeletedRef.current = false;
    setHasShield(false);

    endlessSpeedMultiplierRef.current = 1.0;
    lastSpeedIncreaseFrameRef.current = 0;
    if (isEndless) {
      const duration = Math.floor(Math.random() * (1500 - 840) + 840);
      endlessNextPhaseFrameRef.current = duration;
    }
    
    controlInversionTimerRef.current = 0;
    lastControlInversionTimeRef.current = 0;
    controlGlitchTextTimerRef.current = 0;

    deletionTargetRef.current = {
        active: false,
        state: 'TRACKING',
        x: 0,
        y: 0,
        width: 140,
        height: CANVAS_HEIGHT,
        timer: 0,
        lastActivationTime: 0
    };
    
    if (scoreContainerRef.current) scoreContainerRef.current.style.opacity = '1';
    if (progressBarRef.current && progressBarRef.current.parentElement) {
        progressBarRef.current.parentElement.style.opacity = '1';
    }
    
    startTimeRef.current = Date.now();
    introFinishedRef.current = !showIntro;
    isGameOverRef.current = false;
    keysPressed.current = {};
    setScore(0);

    for (let i = 0; i < 10; i++) {
        cloudsRef.current.push({
            x: Math.random() * CANVAS_WIDTH,
            y: Math.random() * (CANVAS_HEIGHT / 2),
            speed: 0.2 + Math.random() * 0.5,
            size: 30 + Math.random() * 50,
            opacity: 0.4 + Math.random() * 0.4
        });
    }

    for(let i=0; i<5; i++) {
        inkParticlesRef.current.push({
            x: Math.random() * CANVAS_WIDTH,
            y: Math.random() * CANVAS_HEIGHT,
            size: Math.random() * 50,
            maxSize: 100 + Math.random() * 150,
            growthRate: 0.2 + Math.random() * 0.5,
            opacity: 0, 
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.02
        });
    }

    for(let i=0; i<30; i++) {
        bokehParticlesRef.current.push({
            x: Math.random() * CANVAS_WIDTH,
            y: Math.random() * CANVAS_HEIGHT,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: (Math.random() - 0.5) * 0.5,
            size: 2 + Math.random() * 15,
            baseAlpha: 0.1 + Math.random() * 0.3,
            pulsePhase: Math.random() * Math.PI * 2
        });
    }

    spaceWindowsRef.current = [
        { x: 50, width: 200, height: 300 },
        { x: 300, width: 200, height: 300 },
        { x: 550, width: 200, height: 300 },
    ];
  };

  const handleGameOver = useCallback(() => {
    if (isGameOverRef.current) return;

    if (playerRef.current.hasShield) {
        playerRef.current.hasShield = false;
        setHasShield(false);
        invincibilityTimerRef.current = 120; 
        playSound('powerup'); 
        for(let i=0; i<20; i++) spawnParticles(playerRef.current.x + 20, playerRef.current.y + 20, '#FFD700', false);
        return;
    }

    isGameOverRef.current = true;
    playSound('die');
    playSound('glitch');
    
    const p = playerRef.current;
    const rows = 3;
    const cols = 3;
    const shardW = p.width / cols;
    const shardH = p.height / rows;
    
    let playerColor = COLORS.hotPink;
    if (currentPhaseRef.current === 3) playerColor = '#a020f0';
    if (currentPhaseRef.current === 4) playerColor = '#ffffff';

    for(let r=0; r<rows; r++) {
        for(let c=0; c<cols; c++) {
             deathShardsRef.current.push({
                 x: p.x + c * shardW,
                 y: p.y + r * shardH,
                 dx: (Math.random() - 0.5) * 15,
                 dy: (Math.random() - 0.5) * 15 - 5,
                 size: shardW,
                 color: playerColor,
                 rotation: 0,
                 rotSpeed: (Math.random() - 0.5) * 0.5,
                 life: 1.0
             });
        }
    }
    
    deathShakeIntensityRef.current = 20;
    deathAnimationTimerRef.current = 100;
  }, []);

  const handleVictory = useCallback(() => {
      if (isGameOverRef.current) return;
      isGameOverRef.current = true;
      setGameState(GameState.VICTORY);
  }, [setGameState]);

  const showDialog = (phaseId: number) => {
    if (PHASE_DIALOGS[phaseId]) {
      setActiveDialog(PHASE_DIALOGS[phaseId]);
      isPausedRef.current = true;
      playSound('dialog');
      setTimeout(() => { handleDismissDialog(); }, 4000);
    }
  };

  const handleDismissDialog = () => {
    setActiveDialog(null);
    isPausedRef.current = false;
  };

  const spawnPattern = () => {
      const phase = currentPhaseRef.current;
      let currentPalette = PALETTES.SAYORI;
      if (phase === 2) currentPalette = PALETTES.NATSUKI;
      if (phase === 3) currentPalette = PALETTES.YURI;
      if (phase === 4) currentPalette = PALETTES.MONIKA;

      const baseColor = currentPalette[Math.floor(Math.random() * currentPalette.length)];
      
      const timeSinceLastPowerUp = framesRef.current - lastPowerUpFrameRef.current;
      let shouldTryToSpawnPowerUp = false;
      if (timeSinceLastPowerUp > 1800) { shouldTryToSpawnPowerUp = true; } 
      else if (timeSinceLastPowerUp > 1200) { if (Math.random() < 0.05) shouldTryToSpawnPowerUp = true; }
      let powerUpSpawnedInThisPattern = false;

      let patternMask = [1, 1, 1, 1, 1];
      let selectedGapIndices: number[] = [];
      let attempts = 0;

      while (attempts < 15) {
          selectedGapIndices = [];
          let nextGap = -1;
          const prevSafe = lastSafeLaneRef.current;
          if (prevSafe <= 1) { nextGap = 2 + Math.floor(Math.random() * 3); } 
          else if (prevSafe >= 3) { nextGap = Math.floor(Math.random() * 3); } 
          else { nextGap = Math.random() > 0.5 ? Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 2); }
          selectedGapIndices.push(nextGap);
          if (Math.random() < 0.35) {
              let secondGap = Math.floor(Math.random() * 5);
              if (secondGap !== nextGap) selectedGapIndices.push(secondGap);
          }
          let currentMask = [1, 1, 1, 1, 1];
          selectedGapIndices.forEach(idx => currentMask[idx] = 0);
          const currentMaskStr = currentMask.join("");
          if (currentMaskStr !== lastPatternMaskRef.current) {
              lastPatternMaskRef.current = currentMaskStr;
              patternRepeatCountRef.current = 1;
              lastSafeLaneRef.current = nextGap;
              patternMask = currentMask;
              break;
          } else if (patternRepeatCountRef.current < 2) {
              patternRepeatCountRef.current++;
              lastSafeLaneRef.current = nextGap;
              patternMask = currentMask;
              break;
          }
          attempts++;
      }

      const createObstacle = (colIndex: number, yOffset: number, behavior: ObstacleBehavior = 'NORMAL', options: Partial<Obstacle> = {}, forcePowerUp: boolean = false) => {
          const xBase = PLATFORM_LEFT + (colIndex * BLOCK_WIDTH);
          let targetX: number | undefined = undefined;
          let startX = xBase;
          let isPowerUp = forcePowerUp;
          let powerUpType: PowerUpType | undefined = undefined;
          if (isPowerUp) {
              const types: PowerUpType[] = ['SLOW_MO', 'SHIELD', 'CLEAR'];
              powerUpType = types[Math.floor(Math.random() * types.length)];
              lastPowerUpFrameRef.current = framesRef.current;
          }
          let patternIcon: any = 'HEART';
          if (phase === 1) patternIcon = Math.random() > 0.7 ? 'CLOUD' : 'BOW';
          if (phase === 2) patternIcon = Math.random() > 0.5 ? 'CAT' : 'CUPCAKE';
          if (phase === 3) {
              const r = Math.random();
              if (r < 0.05) patternIcon = 'KNIFE'; 
              else if (r < 0.45) patternIcon = 'BOOK';
              else if (r < 0.75) patternIcon = 'TEA_CUP';
              else patternIcon = 'EYE';
          }
          if (phase === 4) patternIcon = 'GLITCH';
          
          const obstacle: Obstacle = {
              x: startX, 
              y: -100 - yOffset, 
              initialX: startX,
              targetX: targetX,
              width: phase === 2 ? BLOCK_WIDTH * 0.7 : BLOCK_WIDTH, 
              height: phase === 2 ? 40 : 60, 
              type: phase === 4 ? 'GLITCH' : 'BLOCK',
              behavior: behavior, 
              passed: false,
              color: isPowerUp ? '#FFD700' : (phase === 4 ? baseColor : (options.color || baseColor)),
              pattern: patternIcon,
              trail: [], 
              rotation: 0,
              fallSpeedModifier: (options.fallSpeedModifier ?? 1.0) * (phase === 2 ? 0.8 : 1.0),
              drift: options.drift,
              driftFrequency: options.driftFrequency,
              passFlash: 0,
              isPowerUp: isPowerUp,
              powerUpType: powerUpType,
              rotationSpeed: isPowerUp ? 2 : 0
          };

          const warningDuration = isPowerUp ? 60 : (phase === 2 ? 50 : 30); 
          warningsRef.current.push({
             x: startX,
             width: phase === 2 ? 52 : obstacle.width,
             targetX: targetX,
             color: obstacle.color,
             life: warningDuration,
             maxLife: warningDuration,
             phase: phase,
             obstacleToSpawn: obstacle,
             isPowerUp: isPowerUp 
          });
      };

      for (let i = 0; i < 5; i++) {
          if (patternMask[i] === 0) { 
              if (shouldTryToSpawnPowerUp && !powerUpSpawnedInThisPattern) {
                  createObstacle(i, 0, 'NORMAL', {}, true);
                  powerUpSpawnedInThisPattern = true;
              }
              continue;
          }
          createObstacle(i, 0, 'NORMAL');
      }
  };

  const spawnBouncingCupcake = () => {
    const fromLeft = Math.random() > 0.5;
    const x = fromLeft ? -50 : CANVAS_WIDTH + 50;
    const y = 50 + Math.random() * (FLOOR_HEIGHT - 100);
    const speedX = (fromLeft ? 1 : -1) * (4 + Math.random() * 3);
    const speedY = (Math.random() - 0.5) * 8;
    const cupcake: Obstacle = {
        x, y, vx: speedX, vy: speedY, width: 35, height: 35,
        type: 'BLOCK', behavior: 'NORMAL', color: '#ffb7c5', pattern: 'CUPCAKE',
        isBouncingCupcake: true, passed: false, trail: [], fallSpeedModifier: 0,
        rotation: 0, rotationSpeed: 0.1
    };
    obstaclesRef.current.push(cupcake);
  };

  const activatePowerUp = (type: PowerUpType) => {
      playSound('powerup');
      const p = playerRef.current;
      for (let i = 0; i < 20; i++) {
          particlesRef.current.push({
              x: p.x + p.width / 2, y: p.y + p.height / 2, dx: (Math.random() - 0.5) * 15, dy: (Math.random() - 0.5) * 15,
              life: 1.5, color: '#FFD700', size: Math.random() * 8 + 4,
          });
      }
      if (type === 'SLOW_MO') slowMotionTimerRef.current = 180; 
      else if (type === 'SHIELD') { playerRef.current.hasShield = true; setHasShield(true); }
      else if (type === 'CLEAR') {
          obstaclesRef.current.forEach(obs => {
               if (obs.y > -50 && obs.y < CANVAS_HEIGHT) spawnParticles(obs.x + obs.width/2, obs.y + obs.height/2, obs.color);
          });
          obstaclesRef.current = [];
      }
  };

  const lineIntersectLine = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) => {
    const den = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
    if (den === 0) return false;
    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / den;
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / den;
    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
  };

  const checkPlayerCutCollision = (cut: YuriCut, p: Player) => {
    const left = p.x, right = p.x + p.width, top = p.y, bottom = p.y + p.height;
    return lineIntersectLine(cut.x1, cut.y1, cut.x2, cut.y2, left, top, right, top) ||
           lineIntersectLine(cut.x1, cut.y1, cut.x2, cut.y2, right, top, right, bottom) ||
           lineIntersectLine(cut.x1, cut.y1, cut.x2, cut.y2, right, bottom, left, bottom) ||
           lineIntersectLine(cut.x1, cut.y1, cut.x2, cut.y2, left, bottom, left, top);
  };

  const update = () => {
    if (isPausedRef.current) return;
    
    if (isGameOverRef.current) {
        if (deathAnimationTimerRef.current > 0) {
            deathAnimationTimerRef.current--; 
            deathShakeIntensityRef.current *= 0.9; 
            deathShardsRef.current.forEach(shard => { 
                shard.x += shard.dx; 
                shard.y += shard.dy; 
                shard.dy += GRAVITY * 0.5; 
                shard.rotation += shard.rotSpeed; 
                shard.life -= 0.01; 
            });
            if (deathAnimationTimerRef.current <= 0) setGameState(GameState.GAME_OVER);
        }
        return; 
    }

    if (safeTransitionTimerRef.current > 0) {
        safeTransitionTimerRef.current--;
        playerRef.current.dx = 0;
        keysPressed.current['ArrowLeft'] = false;
        keysPressed.current['ArrowRight'] = false;
        keysPressed.current['KeyA'] = false;
        keysPressed.current['KeyD'] = false;
        return; 
    }

    uiDeletedRef.current = false;
    let shouldHideScore = false;
    if (currentPhaseRef.current === 4) {
        const timeInPhase4 = gameFramesRef.current - (PHASE_DURATION_FRAMES * 3);
        if (timeInPhase4 > PHASE_DURATION_FRAMES / 2) { if (Math.random() > 0.05) { shouldHideScore = true; uiDeletedRef.current = true; } }
    }
    
    if (scoreContainerRef.current) scoreContainerRef.current.style.opacity = shouldHideScore ? (Math.random() > 0.8 ? '0.5' : '0') : '1';
    if (progressBarRef.current && progressBarRef.current.parentElement) progressBarRef.current.parentElement.style.opacity = shouldHideScore ? (Math.random() > 0.8 ? '0.5' : '0') : '1';
    
    if (progressBarRef.current) {
         let progress = 0;
         if (introFinishedRef.current) {
           if (isEndless) {
              const totalFrames = 1500;
              const framesIntoPhase = totalFrames - (endlessNextPhaseFrameRef.current - gameFramesRef.current);
              progress = Math.min(100, Math.max(0, (framesIntoPhase / totalFrames) * 100));
           } else {
              progress = Math.min(100, Math.max(0, (gameFramesRef.current / TARGET_FRAMES) * 100));
           }
         }
         progressBarRef.current.style.width = `${progress}%`;
         const phase = currentPhaseRef.current;
         let color = '#ff6b9d'; if (phase === 2) color = '#ffb7c5'; if (phase === 3) color = '#5b1e6e'; if (phase === 4) color = '#50c878';
         progressBarRef.current.style.backgroundColor = color;
    }

    framesRef.current++;
    if (slowMotionTimerRef.current > 0) slowMotionTimerRef.current--;
    if (natsukiSplatterTimerRef.current > 0) natsukiSplatterTimerRef.current--;
    if (natsukiDistortionTimerRef.current > 0) natsukiDistortionTimerRef.current--;
    const elapsed = Date.now() - startTimeRef.current;
    if (!introFinishedRef.current && elapsed > SPAWN_CONFIG.INTRO_DURATION_MS) introFinishedRef.current = true;
    if (invincibilityTimerRef.current > 0) invincibilityTimerRef.current--;
    if (transitionGlitchTimerRef.current > 0) transitionGlitchTimerRef.current--;
    const player = playerRef.current;

    let currentScale = 1.0;
    if (currentPhaseRef.current === 2) {
      currentScale = 1.3;
    }

    const nextWidth = 40 * currentScale;
    const widthDiff = nextWidth - player.width;
    player.x -= widthDiff / 2;
    player.width = nextWidth;
    player.height = nextWidth;

    if (introFinishedRef.current) {
        if (!hasShownPhase1DialogRef.current && !isEndless) { hasShownPhase1DialogRef.current = true; showDialog(1); return; }
        gameFramesRef.current++; 

        if (isEndless) {
          const framesSinceLastIncrease = gameFramesRef.current - lastSpeedIncreaseFrameRef.current;
          if (framesSinceLastIncrease >= 1800) { 
            endlessSpeedMultiplierRef.current *= 1.05;
            lastSpeedIncreaseFrameRef.current = gameFramesRef.current;
            playSound('powerup');
          }

          if (gameFramesRef.current >= endlessNextPhaseFrameRef.current) {
            let nextPhase;
            do {
              nextPhase = Math.floor(Math.random() * 4) + 1;
            } while (nextPhase === currentPhaseRef.current);
            
            safeTransitionTimerRef.current = 180;
            currentPhaseRef.current = nextPhase;
            setPhaseNum(nextPhase);
            transitionGlitchTimerRef.current = 60;
            playSound('glitch');
            
            const duration = Math.floor(Math.random() * (1500 - 840) + 840);
            endlessNextPhaseFrameRef.current = gameFramesRef.current + duration;
            
            obstaclesRef.current = obstaclesRef.current.filter(obs => obs.isPowerUp);
            warningsRef.current = [];
            
            if (nextPhase === 3) {
              player.y = FLOOR_HEIGHT - player.height;
              player.dy = 0;
              player.isGrounded = true;
              isJumpingRef.current = false;
            }
          }
        } else {
          const prevPhase = currentPhaseRef.current; 
          const newPhase = Math.floor(gameFramesRef.current / PHASE_DURATION_FRAMES) + 1;
          if (newPhase > prevPhase && newPhase <= 4) { 
              if ((prevPhase === 1 && newPhase === 2) || (prevPhase === 2 && newPhase === 3)) {
                  safeTransitionTimerRef.current = 180;
                  obstaclesRef.current = obstaclesRef.current.filter(obs => obs.isPowerUp);
                  warningsRef.current = [];
              }
              if (prevPhase === 2 && newPhase === 3) {
                  obstaclesRef.current = obstaclesRef.current.filter(obs => !obs.isBouncingCupcake);
                  player.y = FLOOR_HEIGHT - player.height;
                  player.dy = 0;
                  player.isGrounded = true;
                  isJumpingRef.current = false;
              }
              currentPhaseRef.current = newPhase; 
              setPhaseNum(newPhase);
              transitionGlitchTimerRef.current = 60; playSound('glitch'); showDialog(newPhase); return; 
          }
          if (gameFramesRef.current > TARGET_FRAMES) { handleVictory(); return; }
        }
        
        const framesInCurrentPhase = gameFramesRef.current % PHASE_DURATION_FRAMES;
        const phaseProgress = Math.min(1, framesInCurrentPhase / PHASE_DURATION_FRAMES);
        const curve = isEndless ? 1.0 : Math.pow(phaseProgress, currentPhaseRef.current === 2 ? 2.2 : 1.5); 
        const baseSpeed = isEndless 
          ? (GAME_SPEED_INITIAL + 2) * endlessSpeedMultiplierRef.current 
          : GAME_SPEED_INITIAL + (curve * (MAX_GAME_SPEED - GAME_SPEED_INITIAL));
        speedRef.current = baseSpeed;
    }

    // Phase Effects
    if (currentPhaseRef.current === 1) {
        cloudsRef.current.forEach(cloud => {
            cloud.x -= cloud.speed;
            if (cloud.x + cloud.size * 2 < 0) { cloud.x = CANVAS_WIDTH + cloud.size; cloud.y = Math.random() * (CANVAS_HEIGHT / 2); }
        });
        if (framesRef.current % 10 === 0) petalsRef.current.push({ x: Math.random() * CANVAS_WIDTH, y: -20, dx: Math.random() * 2 - 1 + 0.5, dy: Math.random() * 2 + 1, rotation: Math.random() * 360, rotationSpeed: Math.random() * 2 - 1, size: Math.random() * 5 + 3, life: 1.0 });
        for (let i = petalsRef.current.length - 1; i >= 0; i--) {
            const p = petalsRef.current[i]; p.x += p.dx; p.y += p.dy; p.rotation += p.rotationSpeed; p.life -= 0.002;
            if (p.y > CANVAS_HEIGHT || p.life <= 0) petalsRef.current.splice(i, 1);
        }
    }
    if (currentPhaseRef.current === 2) {
        if (natsukiSnapTimerRef.current > 0) natsukiSnapTimerRef.current--;
        if (natsukiSnapTimerRef.current <= 0 && Math.random() < 0.005) { natsukiSnapTimerRef.current = 4; playSound('snap'); }
        if (framesRef.current % 300 === 0) spawnBouncingCupcake();
        if (natsukiDistortionTimerRef.current <= 0 && Math.random() < 0.008) { natsukiDistortionTimerRef.current = 15; natsukiDistortionTypeRef.current = Math.random() > 0.5 ? 'ZOOM' : 'TILT'; if (Math.random() < 0.1) playSound('glitch'); }
    }
    if (currentPhaseRef.current === 3) {
        yuriDistortionRef.current += 0.05;
        if (framesRef.current % 60 === 0) inkParticlesRef.current.push({ x: Math.random() * CANVAS_WIDTH, y: Math.random() * CANVAS_HEIGHT, size: 10, maxSize: 100 + Math.random() * 200, growthRate: 0.5 + Math.random(), opacity: 0.4, rotation: Math.random() * Math.PI * 2, rotationSpeed: (Math.random() - 0.5) * 0.01 });
        inkParticlesRef.current.forEach((ink, i) => { ink.size += ink.growthRate; ink.rotation += ink.rotationSpeed; if (ink.size > ink.maxSize) ink.opacity -= 0.003; if (ink.opacity <= 0) inkParticlesRef.current.splice(i, 1); });
        bleedIntensityRef.current *= 0.96; if (Math.random() < 0.01) bleedIntensityRef.current = 0.2 + Math.random() * 0.2; 
        const timeSinceLastCut = gameFramesRef.current - lastYuriCutFrameRef.current;
        if (timeSinceLastCut > 180 + Math.random() * 60 && yuriCutsRef.current.length === 0) {
            if (warningsRef.current.length === 0) {
                lastYuriCutFrameRef.current = gameFramesRef.current; const px = player.x + player.width / 2; const py = player.y + player.height / 2;
                const spawnDiagonal = (slope: number) => { const x1 = (0 - py) / slope + px; const x2 = (CANVAS_HEIGHT - py) / slope + px; yuriCutsRef.current.push({ x1, y1: 0, x2, y2: CANVAS_HEIGHT, timer: 66, status: 'WARNING' }); };
                const isX = Math.random() < 0.3; const mBase = 0.6 + Math.random() * 0.8; const m1 = Math.random() > 0.5 ? mBase : -mBase; spawnDiagonal(m1); if (isX) spawnDiagonal(-m1); playSound('glitch');
            }
        }
        for (let i = yuriCutsRef.current.length - 1; i >= 0; i--) {
            const cut = yuriCutsRef.current[i]; cut.timer--;
            if (cut.status === 'WARNING' && cut.timer <= 0) { cut.status = 'SLASH'; cut.timer = 15; playSound('snap'); if (checkPlayerCutCollision(cut, player)) { if (!isGodModeRef.current && invincibilityTimerRef.current === 0) handleGameOver(); } }
            else if (cut.status === 'SLASH' && cut.timer <= 0) { cut.status = 'SCAR'; cut.timer = 30; }
            else if (cut.status === 'SCAR' && cut.timer <= 0) { cut.status = 'DONE'; yuriCutsRef.current.splice(i, 1); }
        }
    } else { bleedIntensityRef.current = 0; }
    if (currentPhaseRef.current === 4) {
         if (Math.random() < 0.005) { transitionGlitchTimerRef.current = 5; playSound('glitch'); }
         const target = deletionTargetRef.current;
         if (controlInversionTimerRef.current > 0) controlInversionTimerRef.current--;
         if (controlGlitchTextTimerRef.current > 0) controlGlitchTextTimerRef.current--;
         const timeSinceLastInv = gameFramesRef.current - lastControlInversionTimeRef.current;
         if (controlInversionTimerRef.current <= 0 && !target.active && timeSinceLastInv > 480 + Math.random() * 120) {
             controlInversionTimerRef.current = 240; 
             lastControlInversionTimeRef.current = gameFramesRef.current;
             controlGlitchTextTimerRef.current = 60; 
             transitionGlitchTimerRef.current = 10; 
             playSound('glitch');
         }
         if (!target.active) {
             if (gameFramesRef.current - target.lastActivationTime > 400 && Math.random() < 0.01) {
                 target.active = true; target.state = 'TRACKING'; target.timer = 0; target.x = player.x + player.width/2 - target.width/2;
                 if (target.x < PLATFORM_LEFT) target.x = PLATFORM_LEFT; if (target.x + target.width > PLATFORM_RIGHT) target.x = PLATFORM_RIGHT - target.width; playSound('score'); 
             }
         } else {
             target.timer++;
             if (target.state === 'TRACKING') {
                 const destX = player.x + player.width/2 - target.width/2; target.x += (destX - target.x) * 0.15;
                 if (target.x < PLATFORM_LEFT) target.x = PLATFORM_LEFT; if (target.x + target.width > PLATFORM_RIGHT) target.x = PLATFORM_RIGHT - target.width;
                 if (target.timer >= 120) { target.state = 'LOCKED'; target.timer = 0; playSound('score'); }
             } else if (target.state === 'LOCKED') {
                 if (target.timer >= 60) {
                     target.state = 'EXECUTING'; target.timer = 0; playSound('glitch'); const p = playerRef.current; const pRight = p.x + p.width; const tRight = target.x + target.width;
                     if (p.x < tRight && pRight > target.x && p.y + p.height > 0) { if (!p.hasShield && !isGodModeRef.current && invincibilityTimerRef.current === 0) handleGameOver(); else if (p.hasShield) { p.hasShield = false; setHasShield(false); invincibilityTimerRef.current = 120; playSound('powerup'); } }
                 }
             } else if (target.state === 'EXECUTING') { if (target.timer >= 15) { target.active = false; target.lastActivationTime = gameFramesRef.current; } }
         }
         bokehParticlesRef.current.forEach(p => { p.x += p.speedX; p.y += p.speedY; p.pulsePhase += 0.05; if (p.x < 0) p.x = CANVAS_WIDTH; if (p.x > CANVAS_WIDTH) p.x = 0; if (p.y < 0) p.y = CANVAS_HEIGHT; if (p.y > CANVAS_HEIGHT) p.y = 0; });
         if (Math.random() < 0.005) feathersRef.current.push({ x: Math.random() * CANVAS_WIDTH, y: -20, dx: (Math.random() - 0.5) * 2, dy: 1 + Math.random(), rotation: Math.random() * 360, rotationSpeed: (Math.random() - 0.5) * 2, swayPhase: Math.random() * Math.PI * 2, opacity: 0.8 });
         for(let i = feathersRef.current.length - 1; i >= 0; i--) { const f = feathersRef.current[i]; f.y += f.dy; f.x += f.dx + Math.sin(f.swayPhase) * 0.5; f.swayPhase += 0.05; f.rotation += f.rotationSpeed; f.opacity -= 0.001; if (f.y > CANVAS_HEIGHT || f.opacity <= 0) feathersRef.current.splice(i, 1); }
         if (!isEndless) {
           const endFrames = TARGET_FRAMES; const remaining = endFrames - gameFramesRef.current; if (remaining < 200) whiteVoidOpacityRef.current = Math.min(1, (200 - remaining) / 200);
         }
    }

    let leftPressed = keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft'];
    let rightPressed = keysPressed.current['KeyD'] || keysPressed.current['ArrowRight'];
    if (currentPhaseRef.current === 4 && controlInversionTimerRef.current > 0) {
        const temp = leftPressed; leftPressed = rightPressed; rightPressed = temp;
    }
    if (leftPressed) { player.x -= PLAYER_SPEED; player.rotation -= 8; }
    if (rightPressed) { player.x += PLAYER_SPEED; player.rotation += 8; }
    
    const isOnPlatform = (player.x + player.width > PLATFORM_LEFT && player.x < PLATFORM_RIGHT);

    if (isJumpingRef.current || !isOnPlatform) {
        if (!isOnPlatform && !isJumpingRef.current) {
            isJumpingRef.current = true;
            player.isGrounded = false;
            player.dy = 0;
        }
        player.y += player.dy; 
        player.dy += GRAVITY; 
        
        // INSTANT DEATH CHECK IF FALLING OFF
        if (!isOnPlatform && player.y > FLOOR_HEIGHT - player.height) {
             if (!isGodModeRef.current && invincibilityTimerRef.current === 0) {
                 handleGameOver();
                 return;
             } else {
                 player.y = -50; // God mode safety teleport
                 player.dy = 0;
             }
        }

        if (leftPressed) player.rotation -= 4;
        if (rightPressed) player.rotation += 4;
        const groundY = FLOOR_HEIGHT - player.height;
        if (isOnPlatform && player.y >= groundY && player.dy >= 0) {
            player.y = groundY;
            player.dy = 0;
            isJumpingRef.current = false;
            player.isGrounded = true;
            player.rotation = 0;
        }
    } else {
        player.y = FLOOR_HEIGHT - player.height;
        player.isGrounded = true;
        player.dy = 0;
        if (!leftPressed && !rightPressed) {
            player.rotation *= 0.8;
            if (Math.abs(player.rotation) < 0.1) player.rotation = 0;
        }
    }
    
    if (introFinishedRef.current) {
        const hasWarnings = warningsRef.current.length > 0; let shouldSpawn = false;
        if (!hasWarnings) { if (obstaclesRef.current.length === 0) shouldSpawn = true; else { let highestObstacleY = Number.MAX_VALUE; for (const obs of obstaclesRef.current) { if (!obs.isBouncingCupcake && obs.y < highestObstacleY) highestObstacleY = obs.y; } if (highestObstacleY >= FLOOR_HEIGHT) shouldSpawn = true; } }
        const target = deletionTargetRef.current; const isMonikaSuppression = currentPhaseRef.current === 4 && target.active && (target.state === 'LOCKED' || target.state === 'EXECUTING' || (target.state === 'TRACKING' && target.timer > 90));
        const isYuriCutActive = currentPhaseRef.current === 3 && yuriCutsRef.current.some(c => c.status !== 'SCAR');
        if (shouldSpawn && !isMonikaSuppression && !isYuriCutActive) spawnPattern();
    }

    for (let i = warningsRef.current.length - 1; i >= 0; i--) { const w = warningsRef.current[i]; if (!w) continue; w.life--; if (w.life <= 0) { obstaclesRef.current.push(w.obstacleToSpawn); warningsRef.current.splice(i, 1); } }
    const slowMoFactor = slowMotionTimerRef.current > 0 ? 0.5 : 1.0;
    for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
      const obs = obstaclesRef.current[i]; if (!obs) continue; 
      if (obs.isBouncingCupcake && obs.vx !== undefined && obs.vy !== undefined) {
        obs.x += obs.vx * slowMoFactor; obs.y += obs.vy * slowMoFactor;
        if (obs.x <= 0 || obs.x + obs.width >= CANVAS_WIDTH) { obs.vx *= -1.05; playSound('snap'); obs.x = obs.x <= 0 ? 1 : CANVAS_WIDTH - obs.width - 1; }
        if (obs.y <= 0 || obs.y + obs.height >= FLOOR_HEIGHT) { obs.vy *= -1.05; playSound('snap'); obs.y = obs.y <= 0 ? 1 : FLOOR_HEIGHT - obs.height - 1; }
      } else { const moveSpeed = speedRef.current * (obs.fallSpeedModifier || 1) * slowMoFactor; obs.y += moveSpeed; }
      if (obs.isPowerUp && obs.rotationSpeed) obs.rotation = (obs.rotation || 0) + obs.rotationSpeed;
      if (obs.behavior === 'FUNNEL' && obs.targetX !== undefined && obs.initialX !== undefined) { const progress = Math.min(1, Math.max(0, (obs.y + 100) / (FLOOR_HEIGHT + 100))); const ease = 1 - Math.pow(1 - progress, 2); obs.x = obs.initialX + (obs.targetX - obs.initialX) * ease; }
      obs.trail.unshift({ x: obs.x, y: obs.y }); if (obs.trail.length > 8) obs.trail.pop();
      if (obs.y + obs.height > 0) { 
        const hitboxPadding = 6; 
        if (player.x + hitboxPadding < obs.x + obs.width - hitboxPadding && 
            player.x + player.width - hitboxPadding > obs.x + hitboxPadding && 
            player.y + hitboxPadding < obs.y + obs.height - hitboxPadding && 
            player.y + player.height - hitboxPadding > obs.y + hitboxPadding) { 
          if (obs.isPowerUp) { 
            if (obs.powerUpType) activatePowerUp(obs.powerUpType); 
            obstaclesRef.current.splice(i, 1); 
            continue; 
          } else if (obs.isBouncingCupcake) { 
            if (currentPhaseRef.current === 2 && cupcakeHPRef.current > 0) {
                cupcakeHPRef.current--;
                setCurrentHP(cupcakeHPRef.current);
                natsukiSplatterTimerRef.current = 60; 
                obstaclesRef.current.splice(i, 1);
                playSound('score'); 
                continue;
            } else {
                natsukiSplatterTimerRef.current = 60; 
                obstaclesRef.current.splice(i, 1); 
                if (!isGodModeRef.current && invincibilityTimerRef.current === 0) handleGameOver(); 
                continue;
            }
          } else { 
            if (!isGodModeRef.current && invincibilityTimerRef.current === 0) handleGameOver(); 
          } 
        } 
      }
      if (obs && !obs.passed && !obs.isBouncingCupcake && obs.y > FLOOR_HEIGHT - 10) { 
          obs.passed = true; 
          if (!obs.isPowerUp) { 
              obs.passFlash = 12; 
              scoreRef.current += isEndless ? (10 * endlessSpeedMultiplierRef.current) : 10; 
              setDisplayScore(Math.floor(scoreRef.current));
              setScore(scoreRef.current); 
              playSound('score'); 
          } 
      }
      if (obs.y > CANVAS_HEIGHT + 100 && !obs.isBouncingCupcake) obstaclesRef.current.splice(i, 1);
    }
    for (let i = particlesRef.current.length - 1; i >= 0; i--) { const p = particlesRef.current[i]; p.x += p.dx; p.y += p.dy; p.life -= 0.03; p.size *= 0.95; if (p.life <= 0) particlesRef.current.splice(i, 1); }
  };

  const drawCloud = (ctx: CanvasRenderingContext2D, c: Cloud) => { ctx.save(); ctx.globalAlpha = c.opacity; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2); ctx.arc(c.x - c.size * 0.6, c.y + c.size * 0.2, c.size * 0.7, 0, Math.PI * 2); ctx.arc(c.x + c.size * 0.6, c.y + c.size * 0.2, c.size * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  const drawPetal = (ctx: CanvasRenderingContext2D, p: Petal) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rotation * Math.PI / 180); ctx.globalAlpha = p.life * 0.8; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
  const drawFeather = (ctx: CanvasRenderingContext2D, f: Feather) => { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rotation * Math.PI / 180); ctx.globalAlpha = f.opacity; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); };
  const drawPixelCupcake = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, baseColor: string) => { const pW = w / 8; const pH = h / 8; ctx.fillStyle = '#d2691e'; ctx.fillRect(x + pW*2, y + pH*5, pW*4, pH*3); ctx.fillRect(x + pW*1, y + pH*5, pW*1, pH*2); ctx.fillRect(x + pW*6, y + pH*5, pW*1, pH*2); ctx.fillStyle = '#ffb7c5'; ctx.fillRect(x + pW*1, y + pH*3, pW*6, pH*2); ctx.fillRect(x + pW*2, y + pH*2, pW*4, pH*1); ctx.fillStyle = '#ff0000'; ctx.fillRect(x + pW*3.5, y + pH*1, pW*1, pH*1); ctx.fillStyle = '#fff'; ctx.fillRect(x + pW*2.5, y + pH*3.5, pW*0.5, pH*0.5); ctx.fillRect(x + pW*5, y + pH*3.5, pW*0.5, pH*0.5); };
  const drawPixelCat = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, baseColor: string) => { const pW = w / 8; const pH = h / 8; ctx.fillStyle = '#fff'; ctx.fillRect(x + pW*1, y + pH*2, pW*6, pH*5); ctx.fillRect(x + pW*1, y + pH*1, pW*2, pH*1); ctx.fillRect(x + pW*5, y + pH*1, pW*2, pH*1); ctx.fillStyle = '#ffb7c5'; ctx.fillRect(x + pW*1.5, y + pH*1.5, pW*1, pH*0.5); ctx.fillRect(x + pW*5.5, y + pH*1.5, pW*1, pH*0.5); ctx.fillStyle = '#000'; ctx.fillRect(x + pW*2, y + pH*3.5, pW*1, pH*1); ctx.fillRect(x + pW*5, y + pH*3.5, pW*1, pH*1); ctx.fillStyle = '#ffb7c5'; ctx.fillRect(x + pW*3.5, y + pH*5, pW*1, pH*0.5); };
  const drawBook = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { const centerX = x + w/2; const centerY = y + h/2; const size = Math.min(w, h); ctx.fillStyle = '#eee'; ctx.save(); ctx.translate(centerX, centerY); ctx.beginPath(); ctx.rect(-size*0.4, -size*0.3, size*0.4, size*0.6); ctx.fill(); ctx.beginPath(); ctx.rect(0, -size*0.3, size*0.4, size*0.6); ctx.fill(); ctx.fillStyle = '#444'; for(let i=0; i<4; i++) { ctx.fillRect(-size*0.35, -size*0.2 + i*size*0.12, size*0.3, 2); ctx.fillRect(size*0.05, -size*0.2 + i*size*0.12, size*0.3, 2); } ctx.fillStyle = '#2a0038'; ctx.fillRect(-2, -size*0.32, 4, size*0.64); ctx.shadowBlur = 10; ctx.shadowColor = '#5b1e6e'; ctx.restore(); };
  const drawTeaCup = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { const centerX = x + w/2; const centerY = y + h/2; const size = Math.min(w, h) * 0.8; ctx.fillStyle = '#e0e0e0'; ctx.save(); ctx.translate(centerX, centerY); ctx.beginPath(); ctx.arc(0, 0, size*0.3, 0, Math.PI, false); ctx.lineTo(-size*0.3, 0); ctx.fill(); ctx.strokeStyle = '#e0e0e0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(size*0.3, 0, size*0.1, 0, Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, size*0.35, size*0.4, size*0.05, 0, 0, Math.PI*2); ctx.fill(); ctx.restore(); };
  const drawKnife = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { const centerX = x + w/2; const centerY = y + h/2; const size = Math.min(w, h); ctx.save(); ctx.translate(centerX, centerY); ctx.rotate(Math.PI); ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.moveTo(-size*0.1, -size*0.4); ctx.lineTo(size*0.1, -size*0.4); ctx.lineTo(0, size*0.4); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(-size*0.1, -size*0.6, size*0.2, size*0.2); ctx.strokeStyle = 'white'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-size*0.05, -size*0.3); ctx.lineTo(0, size*0.2); ctx.stroke(); ctx.restore(); };
  const drawPattern = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, pattern: string) => {
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; const centerX = x + w / 2; const centerY = y + h / 2; const size = Math.min(w, h) / 3;
    if (pattern === 'HEART') { ctx.beginPath(); ctx.moveTo(centerX, centerY + size / 4); ctx.bezierCurveTo(centerX, centerY - size / 2, centerX - size, centerY - size / 2, centerX - size, centerY + size / 4); ctx.bezierCurveTo(centerX - size, centerY + size, centerX, centerY + size * 1.2, centerX, centerY + size * 1.5); ctx.bezierCurveTo(centerX, centerY + size * 1.2, centerX + size, centerY + size, centerX + size, centerY + size / 4); ctx.bezierCurveTo(centerX + size, centerY - size / 2, centerX, centerY - size / 2, centerX, centerY + size / 4); ctx.fill(); }
    else if (pattern === 'BOW') { ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.ellipse(centerX - 8, centerY, 10, 6, -0.2, 0, Math.PI * 2); ctx.ellipse(centerX + 8, centerY, 10, 6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(centerX, centerY, 4, 0, Math.PI * 2); ctx.fill(); }
    else if (pattern === 'CLOUD') { ctx.fillStyle = '#222'; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(centerX - 8, centerY - 2, 2.5, 0, Math.PI*2); ctx.arc(centerX + 8, centerY - 2, 2.5, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(centerX, centerY + 2, 3, 0, Math.PI, false); ctx.stroke(); }
    else if (pattern === 'STAR') { ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.lineTo(Math.cos((18 + i * 72) / 180 * Math.PI) * size + centerX, -Math.sin((18 + i * 72) / 180 * Math.PI) * size + centerY); ctx.lineTo(Math.cos((54 + i * 72) / 180 * Math.PI) * (size/2) + centerX, -Math.sin((54 + i * 72) / 180 * Math.PI) * (size/2) + centerY); } ctx.closePath(); ctx.fill(); }
    else if (pattern === 'CAT') drawPixelCat(ctx, x, y, w, h, '#fff');
    else if (pattern === 'CUPCAKE') drawPixelCupcake(ctx, x, y, w, h, '#fff');
    else if (pattern === 'BOOK') drawBook(ctx, x, y, w, h);
    else if (pattern === 'TEA_CUP') drawTeaCup(ctx, x, y, w, h);
    else if (pattern === 'KNIFE') drawKnife(ctx, x, y, w, h);
    else if (pattern === 'EYE') { ctx.beginPath(); ctx.ellipse(centerX, centerY, size, size/3, 0, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#2e003e'; ctx.beginPath(); ctx.arc(centerX, centerY, size/4, 0, Math.PI*2); ctx.fill(); }
    else if (pattern === 'GLITCH') { ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; ctx.beginPath(); ctx.moveTo(centerX, centerY - 10); ctx.lineTo(centerX + 8, centerY); ctx.lineTo(centerX, centerY + 10); ctx.lineTo(centerX - 8, centerY); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  };

  const drawPowerUp = (ctx: CanvasRenderingContext2D, obs: Obstacle, phase: number) => {
      ctx.save(); const centerX = obs.x + obs.width / 2; const centerY = obs.y + obs.height / 2; const bob = Math.sin(framesRef.current * 0.1) * 5;
      ctx.translate(centerX, centerY + bob); if (obs.rotation) ctx.rotate(obs.rotation); ctx.shadowBlur = 20; ctx.shadowColor = '#FFD700';
      if (phase === 1) {
          ctx.fillStyle = '#FFD700'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.quadraticCurveTo(15, -15, 15, 10); ctx.lineTo(18, 15); ctx.lineTo(-18, 15); ctx.lineTo(-15, 10); ctx.quadraticCurveTo(-15, -15, 0, -15); ctx.fill();
          ctx.fillStyle = '#C5A000'; ctx.beginPath(); ctx.arc(0, 15, 4, 0, Math.PI * 2); ctx.fill();
      } else if (phase === 2) {
          ctx.fillStyle = '#D2691E'; 
          ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4B250B';
          for (let i = 0; i < 5; i++) {
              const ang = i * (Math.PI * 2 / 5);
              ctx.beginPath(); ctx.arc(Math.cos(ang) * 10, Math.sin(ang) * 10, 3, 0, Math.PI * 2); ctx.fill();
          }
      } else if (phase === 3) {
          ctx.fillStyle = '#E6E6FA'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(10, 0); ctx.lineTo(0, 20); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(5, 0); ctx.lineTo(0, 20); ctx.fill();
      } else {
          ctx.fillStyle = '#50c878'; const size = 15; ctx.beginPath(); ctx.moveTo(0, size / 4); ctx.bezierCurveTo(0, -size / 2, -size, -size / 2, -size, size / 4);
          ctx.bezierCurveTo(-size, size, 0, size * 1.2, 0, size * 1.5); ctx.bezierCurveTo(0, size * 1.2, size, size, size, size / 4); ctx.bezierCurveTo(size, -size / 2, 0, -size / 2, 0, size / 4);
          ctx.fill(); ctx.strokeStyle = '#FFF'; ctx.lineWidth = 1; ctx.stroke();
      } ctx.restore();
  };

  const drawWarning = (ctx: CanvasRenderingContext2D, warning: Warning) => {
    ctx.save(); const drawX = warning.targetX !== undefined ? warning.targetX : warning.x;
    const centerX = drawX + warning.width / 2; const drawY = FLOOR_HEIGHT + 20; 
    const progress = 1 - (warning.life / warning.maxLife); const alpha = Math.max(0, Math.min(1, progress)); 
    const pulse = 1 + Math.sin(framesRef.current * 0.5) * 0.1 * progress;
    ctx.globalAlpha = alpha * 0.9; 
    ctx.translate(centerX, drawY); ctx.scale(pulse, pulse);
    if (warning.isPowerUp) {
        ctx.fillStyle = '#FFD700'; ctx.shadowBlur = 20; ctx.shadowColor = '#FFD700'; const p = 0.5 + Math.sin(framesRef.current * 0.1) * 0.3; ctx.globalAlpha = p; ctx.fillRect(-warning.width/2, -5, warning.width, 10); ctx.restore(); return;
    }
    if (warning.phase === 1) { ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'; ctx.beginPath(); ctx.arc(0, 0, warning.width / 2.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (warning.phase === 2) { 
        ctx.strokeStyle = '#ff1493'; ctx.lineWidth = 4; const pSizeH = 15; ctx.fillStyle = `rgba(255, 20, 147, ${0.4 + Math.sin(framesRef.current * 0.2) * 0.2})`; ctx.fillRect(-warning.width/2, -pSizeH/2, warning.width, pSizeH); ctx.strokeRect(-warning.width/2, -pSizeH/2, warning.width, pSizeH);
        if (progress > 0.7) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (progress - 0.7) / 0.3; ctx.fillRect(-warning.width/2, -2, warning.width, 4); }
    }
    else if (warning.phase === 3) { ctx.strokeStyle = '#440044'; ctx.lineWidth = 4; const size = warning.width / 3; ctx.beginPath(); ctx.moveTo(-size, -size/2); ctx.lineTo(size, size/2); ctx.moveTo(size, -size/2); ctx.lineTo(-size, size/2); ctx.stroke(); ctx.shadowColor = '#5b1e6e'; ctx.shadowBlur = 10; ctx.stroke(); }
    else if (warning.phase === 4) { ctx.fillStyle = '#00ff00'; ctx.globalAlpha = alpha * (0.5 + Math.random() * 0.5); const ox = (Math.random() - 0.5) * 5; const oy = (Math.random() - 0.5) * 5; ctx.fillRect(-warning.width/2.5 + ox, -warning.width/4 + oy, warning.width/1.25, warning.width/2); if (Math.random() > 0.5) ctx.clearRect(-warning.width/2.5, -5, warning.width/1.25, 10); }
    ctx.restore();
  };

  const drawSpaceWindows = (ctx: CanvasRenderingContext2D) => { ctx.save(); spaceWindowsRef.current.forEach(win => { ctx.beginPath(); ctx.rect(win.x, 50, win.width, 300); ctx.fillStyle = 'rgba(20, 10, 30, 0.5)'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#2c1e4a'; ctx.stroke(); ctx.lineWidth = 5; ctx.beginPath(); window.moveTo(win.x, 200); ctx.lineTo(win.x + win.width, 200); ctx.stroke(); }); ctx.restore(); };
  const drawDeletionTarget = (ctx: CanvasRenderingContext2D) => { const target = deletionTargetRef.current; if (!target.active) return; ctx.save(); if (target.state === 'TRACKING') { ctx.fillStyle = 'rgba(80, 200, 120, 0.2)'; ctx.strokeStyle = '#50c878'; ctx.lineWidth = 2; ctx.setLineDash([10, 5]); ctx.lineDashOffset = -framesRef.current; ctx.fillRect(target.x, 0, target.width, target.height); ctx.strokeRect(target.x, 0, target.width, target.height); ctx.font = '14px monospace'; ctx.fillStyle = '#50c878'; ctx.fillText("SELECTING...", target.x + 10, 50); } else if (target.state === 'LOCKED') { ctx.fillStyle = 'rgba(80, 200, 120, 0.3)'; ctx.strokeStyle = '#50c878'; ctx.lineWidth = 4; ctx.setLineDash([]); const pulse = Math.sin(framesRef.current * 0.5) * 0.1; ctx.globalAlpha = 1.0 + pulse; ctx.fillRect(target.x, 0, target.width, target.height); ctx.strokeRect(target.x, 0, target.width, target.height); ctx.font = 'bold 16px monospace'; ctx.fillStyle = '#50c878'; ctx.fillText("LOCKED", target.x + 10, 50); } else if (target.state === 'EXECUTING') { ctx.fillStyle = framesRef.current % 4 < 2 ? '#ffffff' : '#00ff00'; ctx.globalAlpha = 0.8; ctx.fillRect(target.x, 0, target.width, target.height); ctx.font = 'bold 24px monospace'; ctx.fillStyle = '#000'; ctx.fillText("DELETED", target.x + 10, CANVAS_HEIGHT/2); } ctx.restore(); };

  const draw = (ctx: CanvasRenderingContext2D) => {
    const phase = currentPhaseRef.current; let gloomFactor = 0;
    if (phase === 1 && introFinishedRef.current && !isEndless) { const endFrame = PHASE_DURATION_FRAMES; const startGloom = endFrame - 354; if (gameFramesRef.current > startGloom) gloomFactor = Math.min(1, (gameFramesRef.current - startGloom) / 354); }
    ctx.save(); if (isGameOverRef.current && deathAnimationTimerRef.current > 0) { const shakeX = (Math.random() - 0.5) * deathShakeIntensityRef.current; const shakeY = (Math.random() - 0.5) * deathShakeIntensityRef.current; ctx.translate(shakeX, shakeY); }
    if (phase === 2 && natsukiDistortionTimerRef.current > 0) { if (natsukiDistortionTypeRef.current === 'ZOOM') { ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.scale(1.1, 1.1); ctx.translate(-CANVAS_WIDTH/2, -CANVAS_HEIGHT/2); } else { ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.rotate((5 * Math.PI) / 180); ctx.translate(-CANVAS_WIDTH/2, -CANVAS_HEIGHT/2); } }
    if (natsukiSnapTimerRef.current > 0) { const scaleX = 1.0 + (Math.random() - 0.5) * 0.1; const scaleY = 1.0 + (Math.random() - 0.5) * 0.1; ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.scale(scaleX, scaleY); ctx.rotate((Math.random() - 0.5) * 0.05); ctx.translate(-CANVAS_WIDTH/2, -CANVAS_HEIGHT/2); }
    if (phase === 3) { const waveX = Math.sin(framesRef.current * 0.05) * 5; const waveY = Math.cos(framesRef.current * 0.03) * 5; ctx.translate(waveX, waveY); const breath = 1.0 + Math.sin(framesRef.current * 0.02) * 0.02; ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.scale(breath, breath); ctx.translate(-CANVAS_WIDTH/2, -CANVAS_HEIGHT/2); }
    if (transitionGlitchTimerRef.current > 0) { const shake = 10; ctx.translate((Math.random()-0.5)*shake, (Math.random()-0.5)*shake); if (Math.random() < 0.2) ctx.filter = 'invert(1)'; }
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); if (gloomFactor > 0) ctx.filter = `grayscale(${gloomFactor * 100}%)`;
    if (phase === 1) { ctx.fillStyle = COLORS.sayori.bg; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); if (gloomFactor < 0.8) { const sunGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 300); sunGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)'); sunGrad.addColorStop(0.2, 'rgba(255, 255, 200, 0.3)'); sunGrad.addColorStop(1, 'rgba(255, 255, 255, 0)'); ctx.fillStyle = sunGrad; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); } cloudsRef.current.forEach(cloud => drawCloud(ctx, cloud)); ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 2; ctx.beginPath(); for(let x=0; x<CANVAS_WIDTH; x+=60) { ctx.moveTo(x,0); ctx.lineTo(x, CANVAS_HEIGHT); } for(let y=0; y<CANVAS_HEIGHT; y+=60) { ctx.moveTo(0,y); ctx.lineTo(CANVAS_WIDTH, y); } ctx.stroke(); } 
    else if (phase === 2) { ctx.fillStyle = '#fff0f5'; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = '#ffb7c5'; const checkSize = 50; const scrollX = (gameFramesRef.current * 0.5) % checkSize; const scrollY = (gameFramesRef.current * 0.5) % checkSize; for (let x = -checkSize; x < CANVAS_WIDTH; x += checkSize) { if ((Math.floor((x + scrollX)/checkSize) % 2) === 0) ctx.fillRect(x + scrollX, 0, checkSize, CANVAS_HEIGHT); } for (let y = -checkSize; y < CANVAS_HEIGHT; y += checkSize) { if ((Math.floor((y + scrollY)/checkSize) % 2) === 0) ctx.fillRect(0, y + scrollY, CANVAS_WIDTH, checkSize); } ctx.font = '20px Fredoka'; ctx.fillStyle = 'rgba(255,105,180, 0.2)'; ctx.fillText("cute!", 100, 100 + Math.sin(framesRef.current * 0.05) * 10); ctx.fillText("manga", 600, 200 + Math.cos(framesRef.current * 0.03) * 10); ctx.fillText("cupcakes", 200, 350 + Math.sin(framesRef.current * 0.04) * 10); ctx.restore(); }
    else if (phase === 3) { const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT); gradient.addColorStop(0, '#3e004e'); gradient.addColorStop(0.5, '#5b1e6e'); gradient.addColorStop(1, '#2a0038'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); inkParticlesRef.current.forEach(ink => { ctx.save(); ctx.translate(ink.x, ink.y); ctx.rotate(ink.rotation); ctx.globalAlpha = ink.opacity; ctx.fillStyle = '#1a0020'; ctx.beginPath(); ctx.arc(0, 0, ink.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }); ctx.save(); ctx.globalAlpha = 0.05 + Math.sin(framesRef.current * 0.02) * 0.02; ctx.fillStyle = '#440044'; const eyeScale = 1 + Math.sin(framesRef.current * 0.01) * 0.2; ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.scale(eyeScale, eyeScale); ctx.beginPath(); ctx.ellipse(0, 0, 300, 150, 0, 0, Math.PI*2); ctx.fill(); ctx.restore(); if (bleedIntensityRef.current > 0.01) { ctx.fillStyle = `rgba(100, 0, 0, ${bleedIntensityRef.current})`; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); } const radGrad = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 250, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 600); radGrad.addColorStop(0, 'transparent'); radGrad.addColorStop(1, 'rgba(0,0,0,0.95)'); ctx.fillStyle = radGrad; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); yuriCutsRef.current.forEach(cut => { ctx.save(); if (cut.status === 'WARNING') { const pulse = 0.4 + Math.sin(framesRef.current * 0.2) * 0.2; ctx.globalAlpha = pulse; ctx.strokeStyle = '#a020f0'; ctx.lineWidth = 2; ctx.setLineDash([10, 5]); } else if (cut.status === 'SLASH') { ctx.globalAlpha = 1.0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.shadowBlur = 20; ctx.shadowColor = '#a020f0'; } else if (cut.status === 'SCAR') { ctx.globalAlpha = (cut.timer / 30) * 0.3; ctx.strokeStyle = '#a020f0'; ctx.lineWidth = 1; ctx.setLineDash([2, 4]); } if (cut.status !== 'DONE') { ctx.beginPath(); ctx.moveTo(cut.x1, cut.y1); ctx.lineTo(cut.x2, cut.y2); ctx.stroke(); } ctx.restore(); }); }
    else if (phase === 4) { const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT); gradient.addColorStop(0, '#2c1e4a'); gradient.addColorStop(0.6, '#ff6b9d'); gradient.addColorStop(1, '#ffb74d'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); drawSpaceWindows(ctx); bokehParticlesRef.current.forEach(p => { ctx.save(); const alpha = p.baseAlpha + Math.sin(framesRef.current * 0.05 + p.pulsePhase) * 0.1; ctx.globalAlpha = Math.max(0, alpha); ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }); feathersRef.current.forEach(f => drawFeather(ctx, f)); }
    
    const platformY = FLOOR_HEIGHT; const platWidth = PLATFORM_RIGHT - PLATFORM_LEFT; const platHeight = CANVAS_HEIGHT - platformY + 100;
    ctx.save(); ctx.beginPath(); ctx.rect(PLATFORM_LEFT, platformY, platWidth, platHeight); ctx.clip(); 
    if (phase === 1) { ctx.fillStyle = COLORS.sayori.accent; ctx.fillRect(PLATFORM_LEFT, platformY, platWidth, platHeight); ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; const stripeSize = 40; const scroll = (gameFramesRef.current * 1.5) % stripeSize; for (let i = -platHeight; i < platWidth + stripeSize; i += stripeSize) { const x = PLATFORM_LEFT + i + scroll; ctx.beginPath(); ctx.moveTo(x, platformY); ctx.lineTo(x + stripeSize/2, platformY); ctx.lineTo(x - platHeight + stripeSize/2, platformY + platHeight); ctx.lineTo(x - platHeight, platformY + platHeight); ctx.fill(); } } 
    else if (phase === 2) { ctx.fillStyle = '#ff9eb5'; ctx.fillRect(PLATFORM_LEFT, platformY, platWidth, platHeight); ctx.fillStyle = '#fff5f8'; ctx.beginPath(); ctx.moveTo(PLATFORM_LEFT, platformY); const waveSize = 20; const scroll = (gameFramesRef.current * 2) % waveSize; for (let x = PLATFORM_LEFT - waveSize; x < PLATFORM_RIGHT + waveSize; x += waveSize) { const currentX = x + scroll; ctx.bezierCurveTo(currentX + waveSize/2, platformY + 15, currentX + waveSize/2, platformY + 15, currentX + waveSize, platformY); } ctx.lineTo(PLATFORM_RIGHT, platformY + 30); ctx.lineTo(PLATFORM_RIGHT, platformY); ctx.lineTo(PLATFORM_RIGHT, platformY); ctx.lineTo(PLATFORM_RIGHT, platformY); ctx.lineTo(PLATFORM_LEFT, platformY); ctx.fill(); const sprinkleColors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00']; const sprinkleSpacing = 60; const sScroll = (gameFramesRef.current * 2) % sprinkleSpacing; for(let x = PLATFORM_LEFT; x < PLATFORM_RIGHT; x+=sprinkleSpacing) { for(let y = platformY + 40; y < CANVAS_HEIGHT + 50; y+=sprinkleSpacing) { const sx = x + sScroll; if (sx > PLATFORM_LEFT && sx < PLATFORM_RIGHT) { ctx.fillStyle = sprinkleColors[Math.floor((x+y)%4)]; ctx.beginPath(); ctx.roundRect(sx, y, 8, 4, 2); ctx.fill(); } } } }
    else if (phase === 3) { ctx.fillStyle = '#2a0038'; ctx.fillRect(PLATFORM_LEFT, platformY, platWidth, platHeight); ctx.strokeStyle = '#4a0058'; ctx.lineWidth = 2; ctx.beginPath(); for(let i=0; i<50; i++) { const rx = (Math.sin(i * 12.9898) * 43758.5453) % 1; const ry = (Math.sin(i * 78.233) * 43758.5453) % 1; const x = PLATFORM_LEFT + Math.abs(rx) * platWidth; const y = platformY + Math.abs(ry) * platHeight; ctx.moveTo(x, y); ctx.lineTo(x + (rx > 0.5 ? 20 : -20), y + (ry > 0.5 ? 20 : -20)); } ctx.stroke(); const grad = ctx.createLinearGradient(PLATFORM_LEFT, platformY, PLATFORM_RIGHT, platformY); grad.addColorStop(0, 'rgba(0,0,0,0.3)'); grad.addColorStop(0.5, 'transparent'); grad.addColorStop(1, 'rgba(0,0,0,0.3)'); ctx.fillStyle = grad; ctx.fillRect(PLATFORM_LEFT, platformY, platWidth, platHeight); }
    else if (phase === 4) { ctx.fillStyle = '#110011'; ctx.fillRect(PLATFORM_LEFT, platformY, platWidth, platHeight); ctx.shadowBlur = 5; ctx.shadowColor = '#00ff00'; ctx.strokeStyle = 'rgba(0, 255, 0, 0.2)'; ctx.lineWidth = 1; const gridSize = 40; const scroll = (gameFramesRef.current * 0.5) % gridSize; ctx.beginPath(); for(let x = PLATFORM_LEFT; x <= PLATFORM_RIGHT; x+=gridSize) { ctx.moveTo(x, platformY); ctx.lineTo(x, platformY + platHeight); } for(let y = platformY + scroll - gridSize; y < platformY + platHeight; y+=gridSize) { ctx.moveTo(PLATFORM_LEFT, y); ctx.lineTo(PLATFORM_RIGHT, y); } ctx.stroke(); ctx.shadowBlur = 0; }
    
    obstaclesRef.current.forEach(obs => {
        if (obs.isPowerUp) {
            ctx.save(); ctx.translate(obs.x + obs.width / 2, platformY); const pPulse = 0.3 + Math.sin(framesRef.current * 0.1) * 0.2; ctx.globalAlpha = pPulse; ctx.fillStyle = '#FFD700'; ctx.shadowBlur = 15; ctx.shadowColor = '#FFD700'; ctx.fillRect(-obs.width/2, -5, obs.width, 10); ctx.restore();
        }
    });

    if (!uiDeletedRef.current) warningsRef.current.forEach(w => drawWarning(ctx, w));
    ctx.restore(); if (phase === 4) drawDeletionTarget(ctx);
    ctx.fillStyle = phase === 4 ? '#00ff00' : 'rgba(0,0,0,0.1)'; if (phase === 4) ctx.globalAlpha = 0.2; ctx.fillRect(PLATFORM_LEFT-10, platformY, 10, CANVAS_HEIGHT); ctx.fillRect(PLATFORM_RIGHT, platformY, 10, CANVAS_HEIGHT); ctx.globalAlpha = 1.0;

    obstaclesRef.current.forEach(obs => {
        if (obs.isPowerUp) { drawPowerUp(ctx, obs, phase); return; }
        obs.trail.forEach((pos, idx) => { ctx.globalAlpha = (obs.trail.length - idx) / obs.trail.length * 0.3; ctx.fillStyle = obs.color; ctx.beginPath(); ctx.roundRect(pos.x + 4, pos.y, obs.width - 8, obs.height, 8); ctx.fill(); });
        ctx.globalAlpha = 1.0;
        if (phase === 1 && (obs.pattern === 'BOW' || obs.pattern === 'CLOUD')) { if (obs.pattern === 'BOW') { ctx.fillStyle = '#ffb7c5'; ctx.beginPath(); ctx.roundRect(obs.x + 4, obs.y, obs.width - 8, obs.height, 8); ctx.fill(); ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; ctx.fillRect(obs.x + obs.width/2 - 5, obs.y, 10, obs.height); ctx.fillRect(obs.x + 4, obs.y + obs.height/2 - 5, obs.width - 8, 10); ctx.setLineDash([5, 5]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(obs.x + 8, obs.y + 4, obs.width - 16, obs.height - 8); ctx.setLineDash([]); drawPattern(ctx, obs.x+4, obs.y, obs.width-8, obs.height, obs.pattern); } else { ctx.fillStyle = '#87CEEB'; ctx.beginPath(); ctx.roundRect(obs.x + 4, obs.y, obs.width - 8, obs.height, 8); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke(); drawPattern(ctx, obs.x+4, obs.y, obs.width-8, obs.height, obs.pattern); } }
        else if (phase === 2 && (obs.pattern === 'CUPCAKE' || obs.pattern === 'CAT')) { if (obs.pattern === 'CUPCAKE') drawPixelCupcake(ctx, obs.x, obs.y, obs.width, obs.height, obs.color); else drawPixelCat(ctx, obs.x, obs.y, obs.width, obs.height, obs.color); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(obs.x + 4, obs.y, obs.width - 8, obs.height); }
        else if (phase === 3 && (obs.pattern === 'BOOK' || obs.pattern === 'TEA_CUP' || obs.pattern === 'KNIFE')) { if (obs.pattern === 'BOOK') drawBook(ctx, obs.x, obs.y, obs.width, obs.height); else if (obs.pattern === 'TEA_CUP') drawTeaCup(ctx, obs.x, obs.y, obs.width, obs.height); else if (obs.pattern === 'KNIFE') drawKnife(ctx, obs.x, obs.y, obs.width, obs.height); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.strokeRect(obs.x + 4, obs.y, obs.width - 8, obs.height); }
        else if (phase === 4) { ctx.save(); ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; ctx.shadowColor = '#50c878'; ctx.shadowBlur = 15; ctx.beginPath(); ctx.roundRect(obs.x + 4, obs.y, obs.width - 8, obs.height, 8); ctx.fill(); ctx.strokeStyle = '#50c878'; ctx.lineWidth = 2; ctx.stroke(); drawPattern(ctx, obs.x+4, obs.y, obs.width-8, obs.height, obs.pattern); ctx.restore(); }
        else { ctx.fillStyle = obs.color; if (phase === 1) { ctx.shadowBlur = 15; ctx.shadowColor = obs.color; } else if (phase === 2) { ctx.fillStyle = '#f4a460'; ctx.beginPath(); ctx.rect(obs.x + 4, obs.y, obs.width - 8, obs.height); ctx.fill(); ctx.fillStyle = obs.color; ctx.fillRect(obs.x + 8, obs.y + 10, obs.width - 16, obs.height - 20); ctx.strokeStyle = '#8b4513'; ctx.lineWidth = 2; ctx.strokeRect(obs.x + 4, obs.y, obs.width - 8, obs.height); } else { ctx.shadowBlur = 5; ctx.shadowColor = obs.color; ctx.beginPath(); ctx.roundRect(obs.x + 4, obs.y, obs.width - 8, obs.height, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke(); drawPattern(ctx, obs.x+4, obs.y, obs.width-8, obs.height, obs.pattern); } }
        if (obs.passFlash && obs.passFlash > 0) { ctx.fillStyle = 'white'; ctx.globalAlpha = obs.passFlash / 12; ctx.fill(); obs.passFlash--; }
    });

    const p = playerRef.current;
    if (isGameOverRef.current && deathAnimationTimerRef.current > 0) { 
        deathShardsRef.current.forEach(shard => { 
            ctx.save(); ctx.translate(shard.x + shard.size/2, shard.y + shard.size/2); ctx.rotate(shard.rotation); ctx.fillStyle = shard.color; ctx.globalAlpha = shard.life; ctx.fillRect(-shard.size/2, -shard.size/2, shard.size, shard.size); 
            if (Math.random() < 0.2) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(-shard.size/2, -shard.size/2, shard.size, shard.size); } ctx.restore(); 
        }); 
        if (deathAnimationTimerRef.current > 80) { ctx.fillStyle = 'white'; ctx.fillRect(0,0,CANVAS_WIDTH, CANVAS_HEIGHT); } 
        else if (deathAnimationTimerRef.current < 20) { ctx.fillStyle = `rgba(0,0,0,${1 - (deathAnimationTimerRef.current/20)})`; ctx.fillRect(0,0,CANVAS_WIDTH, CANVAS_HEIGHT); } 
    } 
    else if (!isGameOverRef.current) 
    { 
        ctx.save(); ctx.translate(p.x + p.width / 2, p.y + p.height / 2); ctx.rotate((p.rotation * Math.PI) / 180); 
        let playerColor = COLORS.hotPink; if (phase === 3) playerColor = '#a020f0'; if (phase === 4) playerColor = '#ffffff'; 
        if (phase === 4 && controlInversionTimerRef.current > 0) { ctx.shadowColor = '#00ff00'; ctx.shadowBlur = 20; if (Math.random() > 0.8) { ctx.fillStyle = 'rgba(0, 255, 0, 0.4)'; ctx.fillRect(-p.width/2 + (Math.random()-0.5)*15, -p.height/2, p.width, p.height); } } 
        else if (phase === 2 && natsukiSplatterTimerRef.current > 0) { ctx.shadowColor = '#ff6b9d'; ctx.shadowBlur = 20; if (framesRef.current % 4 < 2) playerColor = '#ffffff'; else playerColor = '#ffb7c5'; } 
        else { ctx.shadowBlur = 10; ctx.shadowColor = playerColor; }
        ctx.fillStyle = playerColor; ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height); ctx.fillStyle = 'white'; 
        const lookDir = keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft'] ? -1 : 1; 
        ctx.beginPath(); ctx.arc(-8 * lookDir, -2, 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(8 * lookDir, -2, 4, 0, Math.PI * 2); ctx.fill(); 
        ctx.fillStyle = phase === 4 ? '#50c878' : '#ff9ebb'; ctx.beginPath(); ctx.arc(-8 * lookDir, -2, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(8 * lookDir, -2, 1.5, 0, Math.PI * 2); ctx.fill(); 
        if (p.hasShield) { ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.strokeStyle = '#FFD700'; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#FFD700'; ctx.fill(); ctx.globalAlpha = 1.0; } 
        ctx.restore(); 
        if (phase === 4 && controlInversionTimerRef.current > 0) {
            const timeRemaining = (controlInversionTimerRef.current / 60); const isCritical = timeRemaining <= 1.0; ctx.save(); ctx.textAlign = 'center'; ctx.shadowBlur = 8; ctx.shadowColor = '#000'; const flicker = Math.random() > 0.1 ? 1 : 0.5; ctx.globalAlpha = flicker;
            if (controlGlitchTextTimerRef.current > 0) { ctx.font = 'bold 16px monospace'; ctx.fillStyle = '#00ff00'; ctx.fillText("REWRITING INPUTS...", p.x + p.width/2, p.y - 45); }
            const pulseRate = isCritical ? 0.3 : 0.1; const pulse = 1 + Math.sin(framesRef.current * pulseRate) * 0.1; ctx.translate(p.x + p.width/2, p.y - 25); ctx.scale(pulse, pulse); ctx.font = 'bold 24px monospace'; ctx.fillStyle = isCritical ? '#ff0000' : '#50c878'; ctx.fillText(`${timeRemaining.toFixed(1)}s`, 0, 0); ctx.restore();
        }
    }
    particlesRef.current.forEach(p => { ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); });
    if (phase === 1) petalsRef.current.forEach(petal => drawPetal(ctx, petal));
    if (natsukiSplatterTimerRef.current > 0) { ctx.save(); ctx.globalAlpha = natsukiSplatterTimerRef.current / 60; ctx.fillStyle = '#ffcade'; ctx.beginPath(); ctx.arc(CANVAS_WIDTH/2 + 20, CANVAS_HEIGHT/2 - 40, 60, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(CANVAS_WIDTH/2 - 50, CANVAS_HEIGHT/2 + 10, 40, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(CANVAS_WIDTH/2 + 70, CANVAS_HEIGHT/2 + 30, 50, 0, Math.PI*2); ctx.fill(); ctx.restore(); }
    ctx.restore(); if (natsukiSnapTimerRef.current > 0) { ctx.save(); if (Math.random() < 0.3) { ctx.fillStyle = 'rgba(255,0,0,0.1)'; ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT); } ctx.restore(); }
    if (safeTransitionTimerRef.current > 0) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT); ctx.font = 'bold 32px Fredoka'; ctx.fillStyle = '#ff6b9d'; ctx.textAlign = 'center'; ctx.fillText("POSITION HANDS!", CANVAS_WIDTH/2, CANVAS_HEIGHT/2); ctx.restore(); }
    if (phase === 1 && gloomFactor > 0 && !isEndless) { ctx.save(); const vignette = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 300, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, CANVAS_WIDTH); vignette.addColorStop(0, 'transparent'); vignette.addColorStop(1, `rgba(0,0,0,${gloomFactor * 0.9})`); ctx.fillStyle = vignette; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); if (gloomFactor > 0.3) { ctx.globalAlpha = (gloomFactor - 0.3) / 0.7; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); for(let i=0; i<10; i++) { const rx = Math.random() * 200; const ry = Math.random() * 200; ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.random()*50, ry + Math.random()*50); const rx2 = CANVAS_WIDTH - Math.random() * 200; const ry2 = CANVAS_HEIGHT - Math.random() * 200; ctx.moveTo(rx2, ry2); ctx.lineTo(rx2 - Math.random()*50, ry2 - Math.random()*50); } ctx.stroke(); } if (gloomFactor > 0.8) { ctx.font = '24px monospace'; ctx.fillStyle = 'black'; ctx.textAlign = 'left'; ctx.fillText("sayori.chr deleted successfully.", 50, 50); } ctx.restore(); }
    if (isEndless) {
        ctx.save();
        ctx.font = 'bold 14px monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.textAlign = 'right';
        ctx.fillText(`DIFF: x${endlessSpeedMultiplierRef.current.toFixed(2)}`, CANVAS_WIDTH - 20, CANVAS_HEIGHT - 20);
        ctx.restore();
    }
  };

  const loop = () => { const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d'); if (!ctx) return; update(); draw(ctx); requestRef.current = requestAnimationFrame(loop); };
  
  const handleJump = useCallback(() => { 
    if (isGameOverRef.current || isPausedRef.current || safeTransitionTimerRef.current > 0) return; 
    if (isJumpingRef.current) return;
    const isOnPlatform = (playerRef.current.x + playerRef.current.width > PLATFORM_LEFT && playerRef.current.x < PLATFORM_RIGHT);
    if (!isOnPlatform) return;
    if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)(); 
    isJumpingRef.current = true;
    playerRef.current.dy = JUMP_STRENGTH;
    playerRef.current.isGrounded = false;
    playSound('jump');
    spawnParticles(playerRef.current.x + 20, playerRef.current.y + 40, '#fff');
  }, []);

  const setKey = (key: string, pressed: boolean) => { if (safeTransitionTimerRef.current > 0) return; keysPressed.current[key] = pressed; };

  useEffect(() => {
    resetGame(); requestRef.current = requestAnimationFrame(loop);
    const handleKeyDown = (e: KeyboardEvent) => { if (e.code === 'KeyG') { toggleGodMode(); } if (isAutoplay && (e.code === 'KeyA' || e.code === 'KeyD' || e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return; if (safeTransitionTimerRef.current > 0) return; keysPressed.current[e.code] = true; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') handleJump(); };
    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current[e.code] = false;
    window.addEventListener('keydown', handleKeyDown); window.addEventListener('keyup', handleKeyUp);
    return () => { cancelAnimationFrame(requestRef.current); window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [handleJump, isAutoplay]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black/50 backdrop-blur-sm overflow-hidden select-none touch-none">
      <div className="absolute inset-0 z-[100] pointer-events-none">
        <div ref={scoreContainerRef} className="fixed top-5 left-5 pointer-events-auto font-fredoka text-lg md:text-3xl px-6 py-2 rounded-full border-4 shadow-[0_4px_10px_rgba(0,0,0,0.2)] text-ddlc-brown bg-white/90 border-ddlc-pink transition-opacity duration-300 min-w-[140px] text-center z-[110]">
            <span className="opacity-60 text-sm uppercase block font-bold tracking-widest -mb-1">Score</span>
            {displayScore}
        </div>
        <div className="fixed top-0 left-0 w-full h-3 bg-gray-100/30 transition-opacity duration-300 pointer-events-none z-[110]">
            <div ref={progressBarRef} className="h-full shadow-[0_2px_10px_rgba(0,0,0,0.1)] transition-all duration-500" style={{ width: '0%', backgroundColor: '#ff6b9d' }} />
        </div>
        <div className="fixed top-5 right-5 flex flex-col items-end gap-3 pointer-events-auto z-[110]">
            {isEndless && (
                <div className="bg-purple-600 text-white px-4 py-1 rounded-full font-fredoka font-bold text-sm border-2 border-white shadow-lg animate-pulse uppercase tracking-widest">
                  Endless
                </div>
            )}
            <button 
              className={`p-2 rounded-full border-4 shadow-lg transition-all transform active:scale-95 ${ godModeActive ? 'bg-yellow-400 border-white text-yellow-900 animate-pulse' : 'bg-white/70 border-white/50 text-gray-400 hover:bg-white' }`} 
              onClick={(e) => { e.stopPropagation(); toggleGodMode(); }}
              onTouchStart={(e) => { e.stopPropagation(); toggleGodMode(); }}
              title="Toggle God Mode" 
            >
                <Shield size={32} strokeWidth={2.5} />
            </button>
            {hasShield && (
                <div className="bg-yellow-400/90 text-white p-2 rounded-full border-4 border-white shadow-lg animate-bounce">
                    <Zap size={28} fill="white" />
                </div>
            )}
            {phaseNum === 2 && (
                <div className="bg-white/90 border-4 border-[#ffb7c5] p-3 rounded-2xl shadow-xl flex flex-col items-center gap-2 transition-all animate-fade-in">
                    <div className="flex items-center gap-2">
                        <Heart size={20} className="text-[#ff6b9d]" fill="#ff6b9d" />
                        <span className="font-fredoka font-bold text-[#ff6b9d] uppercase text-xs tracking-tighter">Cupcake Shield</span>
                    </div>
                    <div className="flex gap-1.5">
                        {[0, 1, 2].map(i => (
                            <div key={i} className={`w-8 h-8 rounded-lg border-2 border-white shadow-sm transition-all duration-300 ${i < currentHP ? 'bg-[#ff6b9d] scale-100' : 'bg-gray-200 scale-90 opacity-40'}`} />
                        ))}
                    </div>
                </div>
            )}
        </div>
        {isTouchDevice && !isGameOverRef.current && (
            <>
                {phaseNum !== 2 ? (
                    <>
                        <div 
                            className="fixed top-[100px] bottom-0 left-0 w-1/2 pointer-events-auto opacity-0 z-[101]" 
                            onTouchStart={(e) => { e.preventDefault(); setKey('ArrowLeft', true); }} 
                            onTouchEnd={(e) => { e.preventDefault(); setKey('ArrowLeft', false); }} 
                            onTouchCancel={(e) => { e.preventDefault(); setKey('ArrowLeft', false); }} 
                        />
                        <div 
                            className="fixed top-[100px] bottom-0 right-0 w-1/2 pointer-events-auto opacity-0 z-[101]" 
                            onTouchStart={(e) => { e.preventDefault(); setKey('ArrowRight', true); }} 
                            onTouchEnd={(e) => { e.preventDefault(); setKey('ArrowRight', false); }} 
                            onTouchCancel={(e) => { e.preventDefault(); setKey('ArrowRight', false); }} 
                        />
                    </>
                ) : (
                    <>
                        <div className="fixed bottom-10 left-10 flex gap-6 pointer-events-auto z-[105]">
                            <button 
                                className="w-24 h-24 bg-white/30 border-4 border-white/60 rounded-2xl backdrop-blur-sm active:scale-90 transition-transform flex items-center justify-center"
                                onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); setKey('ArrowLeft', true); }}
                                onTouchEnd={(e) => { e.preventDefault(); e.stopPropagation(); setKey('ArrowLeft', false); }}
                            >
                                <ArrowLeft size={48} className="text-white" strokeWidth={3} />
                            </button>
                            <button 
                                className="w-24 h-24 bg-white/30 border-4 border-white/60 rounded-2xl backdrop-blur-sm active:scale-90 transition-transform flex items-center justify-center"
                                onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); setKey('ArrowRight', true); }}
                                onTouchEnd={(e) => { e.preventDefault(); e.stopPropagation(); setKey('ArrowRight', false); }}
                            >
                                <ArrowRight size={48} className="text-white" strokeWidth={3} />
                            </button>
                        </div>
                        
                        <div className="fixed bottom-10 right-10 pointer-events-auto z-[105]">
                            <button 
                                id="jumpButton"
                                className="w-32 h-32 bg-ddlc-hot-pink/40 border-4 border-white rounded-full shadow-[0_0_25px_rgba(255,255,255,0.4)] backdrop-blur-md active:scale-75 transition-transform flex items-center justify-center overflow-hidden"
                                style={{ opacity: 0.8 }}
                                onTouchStart={(e) => { 
                                    e.stopPropagation(); 
                                    e.preventDefault(); 
                                    handleJump(); 
                                }}
                            >
                                <span className="font-fredoka font-black text-2xl text-white tracking-widest -rotate-12 drop-shadow-md">JUMP</span>
                            </button>
                        </div>
                    </>
                )}
            </>
        )}
      </div>
      <div className="relative shadow-2xl border-4 md:border-8 border-white rounded-lg overflow-hidden group bg-white">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block w-full h-auto max-w-[100vw]" />
        {activeDialog && !isEndless && ( 
            <div className={`fixed left-0 right-0 z-[150] px-4 md:px-8 flex justify-center animate-bounce-in bottom-10`} onClick={handleDismissDialog}> 
                <div className="relative w-full max-w-2xl border-4 rounded-2xl p-6 shadow-2xl cursor-pointer hover:scale-[1.01] transition-transform pointer-events-auto" style={{ backgroundColor: activeDialog.bg, borderColor: activeDialog.color }}> 
                    <div className="absolute -top-5 left-8 px-6 py-2 rounded-lg font-bold text-white shadow-md text-xl" style={{ backgroundColor: activeDialog.color }}> {activeDialog.name} </div> 
                    <p className="font-fredoka text-xl text-ddlc-brown mt-2 leading-relaxed"> "{activeDialog.text}" </p> 
                    <div className="absolute bottom-4 right-4 animate-bounce text-ddlc-brown opacity-50"> ▶ </div> 
                </div> 
            </div> 
        )}
        {showIntro && !isEndless && ( 
            <div className={`absolute inset-0 z-[200] flex items-center justify-center transition-all duration-300 ${introStep === 5 ? 'bg-black mix-blend-difference' : 'bg-[#fffbf0]'}`} style={{ backgroundImage: introStep < 5 ? 'radial-gradient(circle, #ffe6eb 10%, transparent 10%), radial-gradient(circle, #ffe6eb 10%, transparent 10%)' : 'none', backgroundSize: '20px 20px', backgroundPosition: '0 0, 10px 10px'}}> 
                <div className="relative w-full h-full flex items-center justify-center"> 
                    {introStep >= 1 && introStep < 5 && ( <div className="absolute top-10 left-10 animate-bounce"> <CloudSun size={64} color={PALETTES.SAYORI[0]} fill={PALETTES.SAYORI[1]} /> </div> )} 
                    {introStep >= 2 && introStep < 5 && ( <div className="absolute top-10 right-10 animate-bounce" style={{ animationDelay: '0.1s' }}> <Cat size={64} color={PALETTES.NATSUKI[1]} fill={PALETTES.NATSUKI[2]} /> </div> )} 
                    {introStep >= 3 && introStep < 5 && ( <div className="absolute bottom-10 left-10 animate-bounce" style={{ animationDelay: '0.2s' }}> <BookOpen size={64} color={PALETTES.YURI[0]} fill={PALETTES.YURI[1]} /> </div> )} 
                    {introStep >= 4 && introStep < 5 && ( <div className="absolute bottom-10 right-10 animate-bounce" style={{ animationDelay: '0.3s' }}> <PenTool size={64} color={PALETTES.MONIKA[1]} fill={PALETTES.MONIKA[3]} /> </div> )} 
                    <div className="text-center z-10"> 
                        {introStep < 5 && ( <> <h1 className="font-fredoka text-5xl md:text-7xl text-ddlc-hot-pink font-bold animate-pulse tracking-wider"> Poem Time! </h1> <p className="font-fredoka text-xl text-ddlc-brown mt-4">Get ready...</p> </> )} 
                    </div> 
                    {introStep === 5 && ( <div className="absolute inset-0 bg-white/20 animate-pulse pointer-events-none mix-blend-overlay"></div> )} 
                </div> 
            </div> 
        )}
      </div>
    </div>
  );
};

export default Game;
