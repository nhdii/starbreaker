/* Handcrafted 5-sector campaign, themes, enemy waves, and tactical upgrades */
(function () {
  window.Starbreaker = window.Starbreaker || {};

  const LEVELS = [
    {
      id: 1,
      code: 'SECTOR 01',
      name: 'PERIMETER BREACH',
      subtitle: 'ORBITAL DECK ALPHA',
      accent: '#38bdf8',
      theme: {
        bgTop: '#060c1d',
        bgBottom: '#0b1833',
        gridColor: 'rgba(56, 189, 248, 0.08)',
        borderColor: '#38bdf8',
        starColor: '#dbeafe',
        nebulaA: 'rgba(56, 189, 248, 0.14)',
        nebulaB: 'rgba(99, 102, 241, 0.12)',
        obstacleFill: '#1b2b48',
        obstacleStroke: '#38bdf8',
      },
      arenaObstacles: [
        { rx: 0.24, ry: 0.32, r: 34, destructible: false },
        { rx: 0.76, ry: 0.32, r: 34, destructible: false },
        { rx: 0.24, ry: 0.68, r: 34, destructible: false },
        { rx: 0.76, ry: 0.68, r: 34, destructible: false },
      ],
      hazardType: null,
      waves: [
        {
          label: 'SCOUT PATROL',
          spawns: [
            { type: 'scout', count: 6 },
            { type: 'swarmer', count: 4 },
          ],
        },
        {
          label: 'FLANKING WING',
          spawns: [
            { type: 'scout', count: 6 },
            { type: 'swarmer', count: 6 },
            { type: 'turret', count: 2 },
          ],
        },
        {
          label: 'SECURITY SWEEP',
          spawns: [
            { type: 'scout', count: 5 },
            { type: 'swarmer', count: 8 },
            { type: 'turret', count: 3 },
            { type: 'heavy', count: 1 },
          ],
        },
      ],
      boss: {
        id: 'gatekeeper',
        name: 'GATEKEEPER MK-I',
        maxHp: 580,
        radius: 46,
        color: '#38bdf8',
        accent: '#f43f5e',
        speed: 105,
        score: 2500,
      },
    },
    {
      id: 2,
      code: 'SECTOR 02',
      name: 'ASTEROID FOUNDRY',
      subtitle: 'SMELTER BELT',
      accent: '#f59e0b',
      theme: {
        bgTop: '#160b07',
        bgBottom: '#29150c',
        gridColor: 'rgba(245, 158, 11, 0.08)',
        borderColor: '#f59e0b',
        starColor: '#fef3c7',
        nebulaA: 'rgba(245, 158, 11, 0.14)',
        nebulaB: 'rgba(234, 88, 12, 0.12)',
        obstacleFill: '#3b261b',
        obstacleStroke: '#fb923c',
      },
      arenaObstacles: [
        { rx: 0.5, ry: 0.5, r: 44, destructible: false },
        { rx: 0.22, ry: 0.26, r: 30, destructible: true, hp: 90 },
        { rx: 0.78, ry: 0.26, r: 30, destructible: true, hp: 90 },
        { rx: 0.22, ry: 0.74, r: 30, destructible: true, hp: 90 },
        { rx: 0.78, ry: 0.74, r: 30, destructible: true, hp: 90 },
      ],
      hazardType: null,
      waves: [
        {
          label: 'ORE SENTINELS',
          spawns: [
            { type: 'splitter', count: 4 },
            { type: 'scout', count: 5 },
          ],
        },
        {
          label: 'FOUNDRY AMBUSH',
          spawns: [
            { type: 'splitter', count: 5 },
            { type: 'turret', count: 3 },
            { type: 'swarmer', count: 8 },
          ],
        },
        {
          label: 'HEAVY EXTRACTION',
          spawns: [
            { type: 'heavy', count: 2 },
            { type: 'splitter', count: 5 },
            { type: 'scout', count: 6 },
            { type: 'turret', count: 2 },
          ],
        },
      ],
      boss: {
        id: 'driller',
        name: 'CORE DRILLER',
        maxHp: 920,
        radius: 50,
        color: '#f59e0b',
        accent: '#ef4444',
        speed: 92,
        score: 4000,
      },
    },
    {
      id: 3,
      code: 'SECTOR 03',
      name: 'NEON CIRCUIT',
      subtitle: 'CYBER RELAY GRID',
      accent: '#10b981',
      theme: {
        bgTop: '#031312',
        bgBottom: '#072725',
        gridColor: 'rgba(16, 185, 129, 0.13)',
        borderColor: '#10b981',
        starColor: '#a7f3d0',
        nebulaA: 'rgba(16, 185, 129, 0.14)',
        nebulaB: 'rgba(6, 182, 212, 0.12)',
        obstacleFill: '#0e3230',
        obstacleStroke: '#34d399',
      },
      arenaObstacles: [
        { rx: 0.3, ry: 0.5, r: 30, destructible: false },
        { rx: 0.7, ry: 0.5, r: 30, destructible: false },
        { rx: 0.5, ry: 0.24, r: 26, destructible: false },
        { rx: 0.5, ry: 0.76, r: 26, destructible: false },
      ],
      hazardType: 'laserGrid',
      waves: [
        {
          label: 'PHANTOM UPLINK',
          spawns: [
            { type: 'blinker', count: 4 },
            { type: 'scout', count: 5 },
          ],
        },
        {
          label: 'OPTIC LOCK',
          spawns: [
            { type: 'sniper', count: 3 },
            { type: 'blinker', count: 4 },
            { type: 'swarmer', count: 8 },
          ],
        },
        {
          label: 'CIRCUIT OVERLOAD',
          spawns: [
            { type: 'sniper', count: 4 },
            { type: 'blinker', count: 5 },
            { type: 'heavy', count: 2 },
            { type: 'splitter', count: 3 },
          ],
        },
      ],
      boss: {
        id: 'matrix',
        name: 'PHANTOM MATRIX',
        maxHp: 1220,
        radius: 48,
        color: '#10b981',
        accent: '#22d3ee',
        speed: 135,
        score: 5500,
      },
    },
    {
      id: 4,
      code: 'SECTOR 04',
      name: 'SOLAR CORONA',
      subtitle: 'THERMAL EXCLUSION ZONE',
      accent: '#f43f5e',
      theme: {
        bgTop: '#1b060d',
        bgBottom: '#330c18',
        gridColor: 'rgba(244, 63, 94, 0.1)',
        borderColor: '#f43f5e',
        starColor: '#fecdd3',
        nebulaA: 'rgba(244, 63, 94, 0.18)',
        nebulaB: 'rgba(251, 146, 60, 0.15)',
        obstacleFill: '#3b1521',
        obstacleStroke: '#fb7185',
      },
      arenaObstacles: [
        { rx: 0.28, ry: 0.3, r: 28, destructible: false },
        { rx: 0.72, ry: 0.3, r: 28, destructible: false },
        { rx: 0.28, ry: 0.7, r: 28, destructible: false },
        { rx: 0.72, ry: 0.7, r: 28, destructible: false },
      ],
      hazardType: 'solarFlare',
      waves: [
        {
          label: 'FLARE IGNITION',
          spawns: [
            { type: 'bomber', count: 3 },
            { type: 'swarmer', count: 10 },
            { type: 'sniper', count: 2 },
          ],
        },
        {
          label: 'CORONA SURGE',
          spawns: [
            { type: 'heavy', count: 3 },
            { type: 'bomber', count: 3 },
            { type: 'blinker', count: 4 },
          ],
        },
        {
          label: 'SUPERHEATED WING',
          spawns: [
            { type: 'bomber', count: 4 },
            { type: 'sniper', count: 3 },
            { type: 'heavy', count: 3 },
            { type: 'splitter', count: 4 },
          ],
        },
      ],
      boss: {
        id: 'helios',
        name: 'HELIOS VANGUARD',
        maxHp: 1620,
        radius: 52,
        color: '#f43f5e',
        accent: '#fbbf24',
        speed: 118,
        score: 7500,
      },
    },
    {
      id: 5,
      code: 'SECTOR 05',
      name: 'DREADNOUGHT CITADEL',
      subtitle: 'APEX COMMAND CORE',
      accent: '#a855f7',
      theme: {
        bgTop: '#0d061a',
        bgBottom: '#1c0b33',
        gridColor: 'rgba(168, 85, 247, 0.12)',
        borderColor: '#a855f7',
        starColor: '#f3e8ff',
        nebulaA: 'rgba(168, 85, 247, 0.2)',
        nebulaB: 'rgba(236, 72, 153, 0.15)',
        obstacleFill: '#24143c',
        obstacleStroke: '#c084fc',
      },
      arenaObstacles: [
        { rx: 0.2, ry: 0.5, r: 30, destructible: false },
        { rx: 0.8, ry: 0.5, r: 30, destructible: false },
        { rx: 0.5, ry: 0.26, r: 24, destructible: true, hp: 140 },
        { rx: 0.5, ry: 0.74, r: 24, destructible: true, hp: 140 },
      ],
      hazardType: 'solarFlare',
      waves: [
        {
          label: 'CITADEL VANGUARD',
          spawns: [
            { type: 'heavy', count: 2 },
            { type: 'blinker', count: 5 },
            { type: 'sniper', count: 3 },
            { type: 'swarmer', count: 8 },
          ],
        },
        {
          label: 'APEX SQUADRON',
          spawns: [
            { type: 'bomber', count: 4 },
            { type: 'heavy', count: 3 },
            { type: 'splitter', count: 5 },
            { type: 'turret', count: 3 },
          ],
        },
        {
          label: 'FINAL PERIMETER',
          spawns: [
            { type: 'bomber', count: 4 },
            { type: 'sniper', count: 4 },
            { type: 'blinker', count: 6 },
            { type: 'heavy', count: 3 },
          ],
        },
      ],
      boss: {
        id: 'overlord',
        name: 'OVERLORD-X',
        maxHp: 2450,
        radius: 60,
        color: '#a855f7',
        accent: '#f472b6',
        speed: 122,
        score: 12000,
      },
    },
  ];

  const UPGRADES = [
    {
      id: 'rapid',
      tag: 'OFFENSE',
      name: 'OVERCLOCKED TRIGGER',
      desc: '+24% Fire Rate and +10% projectile velocity.',
      icon: '⚡',
      color: '#fbbf24',
      apply: (p) => {
        p.fireRateMult *= 1.24;
        p.bulletSpeedMult *= 1.1;
      },
    },
    {
      id: 'spread',
      tag: 'WEAPON',
      name: 'MULTI-BARREL ARRAY',
      desc: 'Add +1 extra projectile per shot in a tight spread.',
      icon: '🔱',
      color: '#38bdf8',
      apply: (p) => {
        p.extraProjectiles = Math.min(4, p.extraProjectiles + 1);
      },
    },
    {
      id: 'pierce',
      tag: 'BALLISTICS',
      name: 'HYPER-PIERCE CORE',
      desc: 'Shots pierce +1 enemy and deal +20% damage.',
      icon: '💠',
      color: '#22d3ee',
      apply: (p) => {
        p.pierce += 1;
        p.damageMult *= 1.2;
      },
    },
    {
      id: 'missiles',
      tag: 'ORDNANCE',
      name: 'HOMING POD',
      desc: 'Launches an autonomous seeking missile every 1.4s.',
      icon: '🚀',
      color: '#f472b6',
      apply: (p) => {
        p.missileLevel += 1;
      },
    },
    {
      id: 'hull',
      tag: 'DEFENSE',
      name: 'REINFORCED PLATING',
      desc: '+40 Max Hull HP, full hull repair, and +1 EMP Bomb.',
      icon: '🛡️',
      color: '#34d399',
      apply: (p) => {
        p.maxHp += 40;
        p.hp = p.maxHp;
        p.bombs += 1;
      },
    },
    {
      id: 'shield',
      tag: 'DEFENSE',
      name: 'AEGIS CAPACITOR',
      desc: '+35 Max Shield and +45% faster shield regeneration.',
      icon: '✨',
      color: '#818cf8',
      apply: (p) => {
        p.maxShield += 35;
        p.shield = p.maxShield;
        p.shieldRegenMult *= 1.45;
      },
    },
    {
      id: 'crit',
      tag: 'PRECISION',
      name: 'QUANTUM OPTICS',
      desc: '+18% Critical chance (2x damage) and +15% base damage.',
      icon: '🎯',
      color: '#fb7185',
      apply: (p) => {
        p.critChance = Math.min(0.75, p.critChance + 0.18);
        p.damageMult *= 1.15;
      },
    },
    {
      id: 'dash',
      tag: 'MOBILITY',
      name: 'PHASE THRUSTERS',
      desc: '+14% Move speed, -30% Dash cooldown, and shockwave on dash.',
      icon: '💨',
      color: '#a78bfa',
      apply: (p) => {
        p.speedMult *= 1.14;
        p.dashCooldownMult *= 0.7;
        p.dashNova = true;
      },
    },
  ];

  window.Starbreaker.LEVELS = LEVELS;
  window.Starbreaker.UPGRADES = UPGRADES;
})();
