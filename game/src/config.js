// VOID SALVAGE — tuning constants. One job: every number the game balances on.
// Change a value here and the whole game retunes; no other file holds magic numbers.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 430,
  fireInterval: 0.15,
  bulletSpeed: 660,
  dashTime: 0.16,
  dashCooldown: 1.5,
  dashSpeed: 980,
  invulnTime: 2.0,
  startLives: 3,
};

export const SCORE = { shard: 10, rock: 5, nearMiss: 5, waveBonus: 250 };
export const COMBO = { windowSeconds: 2.5, max: 8 };
export const BULLET = { radius: 5, streak: 0.018 };

export const COLORS = {
  bgTop: '#070b1e',
  bgBottom: '#140a2a',
  shard: '#39e6ff',
  shardCore: '#eafcff',
  rock: '#c07a3e',
  rockDark: '#6e4218',
  rockEdge: '#ffb36b',
  player: '#ff4fd8',
  playerCore: '#ffe9f8',
  bullet: '#ffe95e',
  shield: '#4fd8ff',
  magnet: '#7dff6a',
  double: '#ffc93c',
  text: '#f2f6ff',
  dim: '#93a7cf',
  danger: '#ff4d5e',
  gold: '#ffd94d',
};

// How each wave plays: more shards to clear, faster and more numerous rocks.
export function waveSpec(wave) {
  return {
    shardQuota: 10 + wave * 4,
    rockInterval: Math.max(0.34, 1.05 - wave * 0.07),
    rockSpeed: 62 + wave * 13,
    maxRocks: Math.min(4 + wave * 2, 16),
    shardInterval: 0.55,
  };
}
