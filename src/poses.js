// Anti-Clyde Desktop v2.0 — Complete 62-Pose Realistic Catalog of Clyde + Studio Treats & Animated Mouse
// Every scale & topPct is mathematically matched from measured pixel bounds so Clyde stays
// 100% consistent in real-world size across sitting, walking, sprinting, stalking, and catching!

window.CLYDE_POSES = [
  // === IDLE & EXPRESSIONS (6) ===
  { id: 'idle_sit', label: 'Sitting Alert', cat: 'Idle', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.63, 0.25] },
  { id: 'idle_tilt', label: 'Curious Head Tilt', cat: 'Idle', scale: 1.0, topPct: 3, shadowW: 0.50, mouth: [0.64, 0.24] },
  { id: 'idle_slowblink', label: 'Happy Slow Blink', cat: 'Idle', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.63, 0.25] },
  { id: 'idle_meow', label: 'Sweet Meow', cat: 'Idle', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.65, 0.26] },
  { id: 'groom_paw', label: 'Grooming White Paw', cat: 'Idle', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.64, 0.25] },
  { id: 'stretch_front', label: 'Biiig Front Stretch!', cat: 'Idle', scale: 1.32, topPct: 24, shadowW: 0.72, mouth: [0.76, 0.58] },

  // === LOCKED 8-FRAME WALK RIGHT CYCLE (8) — scale 1.56 matches sitting Clyde 1:1! ===
  { id: 'walk_r_1', label: 'Walk Right — Frame 1', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.64, mouth: [0.80, 0.52] },
  { id: 'walk_r_2', label: 'Walk Right — Frame 2', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.66, mouth: [0.80, 0.52] },
  { id: 'walk_r_3', label: 'Walk Right — Frame 3', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.64, mouth: [0.80, 0.52] },
  { id: 'walk_r_4', label: 'Walk Right — Frame 4', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.64, mouth: [0.80, 0.52] },
  { id: 'walk_r_5', label: 'Walk Right — Frame 5', cat: 'Walk Right', scale: 1.56, topPct: 40, shadowW: 0.64, mouth: [0.80, 0.52] },
  { id: 'walk_r_6', label: 'Walk Right — Frame 6', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.66, mouth: [0.80, 0.52] },
  { id: 'walk_r_7', label: 'Walk Right — Frame 7', cat: 'Walk Right', scale: 1.56, topPct: 41, shadowW: 0.64, mouth: [0.80, 0.52] },
  { id: 'walk_r_8', label: 'Walk Right — Frame 8', cat: 'Walk Right', scale: 1.56, topPct: 39, shadowW: 0.66, mouth: [0.80, 0.52] },

  // === LOCKED 8-FRAME WALK LEFT CYCLE (8) — scale 1.62 matches walk_r & sitting Clyde 1:1! ===
  { id: 'walk_l_1', label: 'Walk Left — Frame 1', cat: 'Walk Left', scale: 1.62, topPct: 50, shadowW: 0.64, mouth: [0.16, 0.58] },
  { id: 'walk_l_2', label: 'Walk Left — Frame 2', cat: 'Walk Left', scale: 1.62, topPct: 52, shadowW: 0.66, mouth: [0.16, 0.58] },
  { id: 'walk_l_3', label: 'Walk Left — Frame 3', cat: 'Walk Left', scale: 1.62, topPct: 51, shadowW: 0.64, mouth: [0.16, 0.58] },
  { id: 'walk_l_4', label: 'Walk Left — Frame 4', cat: 'Walk Left', scale: 1.62, topPct: 48, shadowW: 0.64, mouth: [0.16, 0.58] },
  { id: 'walk_l_5', label: 'Walk Left — Frame 5', cat: 'Walk Left', scale: 1.62, topPct: 48, shadowW: 0.64, mouth: [0.16, 0.58] },
  { id: 'walk_l_6', label: 'Walk Left — Frame 6', cat: 'Walk Left', scale: 1.62, topPct: 48, shadowW: 0.66, mouth: [0.16, 0.58] },
  { id: 'walk_l_7', label: 'Walk Left — Frame 7', cat: 'Walk Left', scale: 1.62, topPct: 49, shadowW: 0.64, mouth: [0.16, 0.58] },
  { id: 'walk_l_8', label: 'Walk Left — Frame 8', cat: 'Walk Left', scale: 1.62, topPct: 50, shadowW: 0.66, mouth: [0.16, 0.58] },

  // === 3D FULL-SCREEN ROAMING (4) ===
  { id: 'walk_down_1', label: 'Walk Toward You — Step 1', cat: '3D Roam', scale: 0.98, topPct: 3, shadowW: 0.42, mouth: [0.50, 0.34] },
  { id: 'walk_down_2', label: 'Walk Toward You — Step 2', cat: '3D Roam', scale: 0.98, topPct: 3, shadowW: 0.42, mouth: [0.50, 0.34] },
  { id: 'walk_up_r', label: 'Walk Up-Right (Glancing Back)', cat: '3D Roam', scale: 1.12, topPct: 3, shadowW: 0.66, mouth: [0.78, 0.32] },
  { id: 'walk_up_l', label: 'Walk Up-Left (Glancing Back)', cat: '3D Roam', scale: 1.12, topPct: 3, shadowW: 0.66, mouth: [0.22, 0.32] },

  // === MOUSE HUNTING, SPRINTING & CATCHING (10) ===
  { id: 'hunt_stalk', label: 'Stealth Stalking Crouch', cat: 'Mouse Hunt', scale: 1.22, topPct: 27, shadowW: 0.72, mouth: [0.72, 0.56] },
  { id: 'hunt_wiggle', label: 'Coiled Butt-Wiggle Stance!', cat: 'Mouse Hunt', scale: 1.14, topPct: 11, shadowW: 0.68, mouth: [0.30, 0.56] },
  { id: 'mouse_caught_pin', label: 'Caught the Mouse! (Pinned)', cat: 'Mouse Hunt', scale: 1.04, topPct: 3, shadowW: 0.62, mouth: [0.64, 0.25] },
  { id: 'mouse_caught_carry', label: 'Proud Victory Mouse Carry!', cat: 'Mouse Hunt', scale: 1.12, topPct: 3, shadowW: 0.64, mouth: [0.74, 0.46] },
  { id: 'sprint_r_1', label: 'Sprint Chase Right 1', cat: 'Mouse Hunt', scale: 1.38, topPct: 32, shadowW: 0.68, mouth: [0.78, 0.42] },
  { id: 'sprint_r_2', label: 'Sprint Spring Hop Right', cat: 'Mouse Hunt', scale: 1.38, topPct: 30, shadowW: 0.56, mouth: [0.78, 0.38] },
  { id: 'sprint_r_3', label: 'Sprint Bound Right', cat: 'Mouse Hunt', scale: 1.38, topPct: 30, shadowW: 0.62, mouth: [0.76, 0.42] },
  { id: 'sprint_r_4', label: 'Mid-Air Pounce Leap!', cat: 'Mouse Hunt', scale: 1.40, topPct: 30, shadowW: 0.48, mouth: [0.78, 0.38] },
  { id: 'run_l_1', label: 'Mid-Air Pounce Left!', cat: 'Mouse Hunt', scale: 1.14, topPct: 15, shadowW: 0.54, mouth: [0.20, 0.36] },
  { id: 'leap_pounce_r', label: 'Zoomies Flying Leap!', cat: 'Mouse Hunt', scale: 1.24, topPct: 12, shadowW: 0.50, mouth: [0.84, 0.34] },

  // === PURR POP HAND-FEEDING (7) ===
  { id: 'purrpop_sniff', label: 'Purr Pop — Eager Sniff', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.68, 0.22] },
  { id: 'purrpop_lick_1', label: 'Purr Pop — Happy Lick 1', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.66, 0.24] },
  { id: 'purrpop_lick_2', label: 'Purr Pop — Tilted Lick 2', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.66, 0.24] },
  { id: 'purrpop_lick_bliss', label: 'Purr Pop — Pure Bliss Lick!', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.65, 0.26] },
  { id: 'purrpop_lick_scrunch', label: 'Purr Pop — Eyes-Shut Lick', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.64, 0.25] },
  { id: 'purrpop_lip_lick', label: 'Purr Pop — Dreamy Lip Lick', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.65, 0.25] },
  { id: 'purrpop_lip_lick_alert', label: 'Purr Pop — Yummy Lip Lick', cat: 'Purr Pops', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.65, 0.25] },

  // === SNACKS, WET FOOD & PAW WAVE (4) ===
  { id: 'eat_bowl_1', label: 'Eating Wet Food — Nibble', cat: 'Snacks', scale: 1.18, topPct: 32, shadowW: 0.72, mouth: [0.76, 0.74] },
  { id: 'eat_bowl_2', label: 'Eating Wet Food — Happy Lick', cat: 'Snacks', scale: 1.18, topPct: 30, shadowW: 0.72, mouth: [0.76, 0.72] },
  { id: 'eat_crunch', label: 'Crunching Crispy Treat', cat: 'Snacks', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.65, 0.26] },
  { id: 'paw_wave_beg', label: 'Paw Wave / Ask for Treats', cat: 'Snacks', scale: 1.02, topPct: 3, shadowW: 0.52, mouth: [0.62, 0.24] },

  // === SLEEP, LOAF, BELLY RUBS & PETTING (6) ===
  { id: 'loaf_awake', label: 'Plump Cozy Cat Loaf', cat: 'Cozy & Petting', scale: 1.18, topPct: 29, shadowW: 0.74, mouth: [0.70, 0.50] },
  { id: 'nap_curled', label: 'Curled Cinnamon-Roll Sleep', cat: 'Cozy & Petting', scale: 1.18, topPct: 34, shadowW: 0.74, mouth: [0.68, 0.66] },
  { id: 'belly_up_sweet', label: 'Belly-Up Bunny Paws', cat: 'Cozy & Petting', scale: 1.24, topPct: 33, shadowW: 0.74, mouth: [0.76, 0.50] },
  { id: 'belly_up_rub_bliss', label: 'Belly Rub Bliss & Toe Beans', cat: 'Cozy & Petting', scale: 1.04, topPct: 3, shadowW: 0.62, mouth: [0.66, 0.22] },
  { id: 'pet_lean_arch', label: 'Arching Into Pets', cat: 'Cozy & Petting', scale: 1.12, topPct: 3, shadowW: 0.62, mouth: [0.68, 0.30] },
  { id: 'pet_purr_melt', label: 'Purring Head-Rub Melt', cat: 'Cozy & Petting', scale: 1.0, topPct: 3, shadowW: 0.52, mouth: [0.64, 0.25] },

  // === REAL PHOTO MEMORIES OF CLYDE (5) ===
  { id: 'real_sit_tailout', label: 'Real Clyde — Sitting Cozy', cat: 'Real Photos', scale: 1.08, topPct: 12, shadowW: 0.64, mouth: [0.56, 0.50] },
  { id: 'real_lounge_sun', label: 'Real Clyde — Sunbathing Lounge', cat: 'Real Photos', scale: 1.38, topPct: 48, shadowW: 0.78, mouth: [0.88, 0.60] },
  { id: 'real_splay_lounge', label: 'Real Clyde — Turf Sprawl', cat: 'Real Photos', scale: 1.22, topPct: 29, shadowW: 0.74, mouth: [0.74, 0.54] },
  { id: 'real_sniff_floor', label: 'Real Clyde — Curious Sniff', cat: 'Real Photos', scale: 1.02, topPct: 3, shadowW: 0.52, mouth: [0.68, 0.82] },
  { id: 'real_nap_toebeans', label: 'Real Clyde — Pink Toe-Beans Nap', cat: 'Real Photos', scale: 1.08, topPct: 7, shadowW: 0.74, mouth: [0.78, 0.46] },

  // === SCREEN EDGE PEEKING (4) ===
  { id: 'peek_alert', label: 'Peeking Up — Alert', cat: 'Peeking', scale: 0.96, topPct: 55, shadowW: 0.0, mouth: [0.56, 0.74] },
  { id: 'peek_tilt', label: 'Peeking Up — Head Tilt', cat: 'Peeking', scale: 0.96, topPct: 55, shadowW: 0.0, mouth: [0.58, 0.74] },
  { id: 'peek_meow', label: 'Peeking Up — Saying Hi!', cat: 'Peeking', scale: 0.96, topPct: 55, shadowW: 0.0, mouth: [0.58, 0.74] },
  { id: 'peek_bliss', label: 'Peeking Up — Sleepy Purr', cat: 'Peeking', scale: 0.96, topPct: 56, shadowW: 0.0, mouth: [0.56, 0.74] },
];

window.CLYDE_POSE_MAP = Object.fromEntries(window.CLYDE_POSES.map((p) => [p.id, p]));

window.CLYDE_MOUSE_FRAMES = {
  right: ['../assets/mouse/mouse_r_1.png', '../assets/mouse/mouse_r_2.png'],
  left: ['../assets/mouse/mouse_l_1.png', '../assets/mouse/mouse_l_2.png'],
};

window.CLYDE_TREATS = {
  purrpop_chicken: {
    id: 'purrpop_chicken',
    name: 'Chicky Licks Purr Pop',
    file: '../assets/treats/purrpop_chicken.png',
    stickFile: '../assets/treats/purrpop_stick.png',
    meatFile: '../assets/treats/purrpop_meat_chicken.png',
    flavor: 'chicken',
    licksTotal: 8,
  },
  purrpop_salmon: {
    id: 'purrpop_salmon',
    name: 'Salmon & Tuna Purr Pop',
    file: '../assets/treats/purrpop_salmon.png',
    stickFile: '../assets/treats/purrpop_stick.png',
    meatFile: '../assets/treats/purrpop_meat_salmon.png',
    flavor: 'salmon',
    licksTotal: 8,
  },
  purrpop_catnip: {
    id: 'purrpop_catnip',
    name: 'Catnip Blast Purr Pop',
    file: '../assets/treats/purrpop_catnip.png',
    stickFile: '../assets/treats/purrpop_stick.png',
    meatFile: '../assets/treats/purrpop_meat_catnip.png',
    flavor: 'catnip',
    licksTotal: 8,
  },
  wetfood: {
    id: 'wetfood',
    name: 'Green Wet Food Plate',
    file: '../assets/treats/wetfood_greenplate.png',
    emptyFile: '../assets/treats/wetfood_greenplate_empty.png',
    foodFile: '../assets/treats/wetfood_food_pile.png',
    width: 122,
    height: 122,
    bitesTotal: 8,
    edible: true,
    eatType: 'bowl',
  },
  crunchy: {
    id: 'crunchy',
    name: 'Crunchy Cat Treats',
    file: '../assets/treats/crunchy_treats.png',
    width: 82,
    height: 57,
    bitesTotal: 6,
    edible: true,
    eatType: 'crunch',
  },
  salmon: {
    id: 'salmon',
    name: 'Salmon & Minnow Bites',
    file: '../assets/treats/salmon_snack.png',
    width: 86,
    height: 60,
    bitesTotal: 6,
    edible: true,
    eatType: 'crunch',
  },
  mouse: {
    id: 'mouse',
    name: 'Live Scurrying Mouse',
    file: '../assets/mouse/mouse_r_2.png',
    width: 74,
    height: 74,
    edible: false,
    toy: true,
  },
  turf: {
    id: 'turf',
    name: "Clyde's Green Turf Mat",
    file: '../assets/treats/clyde_turf_mat.png',
    width: 240,
    height: 120,
    edible: false,
    mat: true,
  },
};
