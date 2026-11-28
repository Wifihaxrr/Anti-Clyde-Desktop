// Anti-Clyde Desktop — Complete Catalog of All 50 Photorealistic Clyde Poses + 8 Treats & Props
// Every face/muzzle pose faithfully preserves Clyde's signature orange lip spot on his right upper lip.

window.CLYDE_POSES = [
  // === IDLE & EXPRESSIONS (4) ===
  { id: 'idle_sit', label: 'Sitting Alert', cat: 'Idle', scale: 1.0, shadowW: 0.56, mouth: [0.63, 0.25] },
  { id: 'idle_tilt', label: 'Curious Head Tilt', cat: 'Idle', scale: 1.0, shadowW: 0.56, mouth: [0.64, 0.24] },
  { id: 'idle_slowblink', label: 'Happy Slow Blink', cat: 'Idle', scale: 1.0, shadowW: 0.56, mouth: [0.63, 0.25] },
  { id: 'idle_meow', label: 'Sweet Meow', cat: 'Idle', scale: 1.0, shadowW: 0.56, mouth: [0.65, 0.26] },

  // === WALK RIGHT CYCLE (7) ===
  { id: 'walk_r_1', label: 'Walk Right — Step 1', cat: 'Walk Right', scale: 1.08, shadowW: 0.72, mouth: [0.80, 0.30] },
  { id: 'walk_r_2', label: 'Walk Right — Stride 2', cat: 'Walk Right', scale: 1.10, shadowW: 0.76, mouth: [0.82, 0.30] },
  { id: 'walk_r_3', label: 'Walk Right — Pass 3', cat: 'Walk Right', scale: 1.08, shadowW: 0.72, mouth: [0.80, 0.31] },
  { id: 'walk_r_4', label: 'Walk Right — Reach 4', cat: 'Walk Right', scale: 1.10, shadowW: 0.76, mouth: [0.82, 0.31] },
  { id: 'walk_r_5', label: 'Strut Right — Glance 1', cat: 'Walk Right', scale: 1.08, shadowW: 0.72, mouth: [0.76, 0.30] },
  { id: 'walk_r_6', label: 'Strut Right — Glance 2', cat: 'Walk Right', scale: 1.08, shadowW: 0.72, mouth: [0.76, 0.30] },
  { id: 'walk_r_7', label: 'Strut Right — Stride 3', cat: 'Walk Right', scale: 1.10, shadowW: 0.74, mouth: [0.80, 0.32] },

  // === WALK LEFT CYCLE (5) ===
  { id: 'walk_l_1', label: 'Walk Left — Step 1', cat: 'Walk Left', scale: 1.08, shadowW: 0.72, mouth: [0.24, 0.30] },
  { id: 'walk_l_2', label: 'Walk Left — Stride 2', cat: 'Walk Left', scale: 1.10, shadowW: 0.76, mouth: [0.22, 0.30] },
  { id: 'walk_l_3', label: 'Walk Left — Pass 3', cat: 'Walk Left', scale: 1.08, shadowW: 0.72, mouth: [0.24, 0.32] },
  { id: 'walk_l_4', label: 'Walk Left — Reach 4', cat: 'Walk Left', scale: 1.10, shadowW: 0.76, mouth: [0.24, 0.32] },
  { id: 'walk_l_5', label: 'Walk Left — Profile', cat: 'Walk Left', scale: 1.08, shadowW: 0.74, mouth: [0.20, 0.34] },

  // === 3D FULL-SCREEN ROAMING (4) ===
  { id: 'walk_down_1', label: 'Walk Toward You — Left Paw', cat: '3D Roam', scale: 0.96, shadowW: 0.52, mouth: [0.50, 0.34] },
  { id: 'walk_down_2', label: 'Walk Toward You — Right Paw', cat: '3D Roam', scale: 0.96, shadowW: 0.52, mouth: [0.50, 0.34] },
  { id: 'walk_up_r', label: 'Walk Up-Right (Glancing Back)', cat: '3D Roam', scale: 1.08, shadowW: 0.72, mouth: [0.78, 0.32] },
  { id: 'walk_up_l', label: 'Walk Up-Left (Glancing Back)', cat: '3D Roam', scale: 1.08, shadowW: 0.72, mouth: [0.22, 0.32] },

  // === ZOOMIES & PLAYFUL LEAP (4) ===
  { id: 'run_r_1', label: 'Zoomies Trot Right', cat: 'Zoomies', scale: 1.12, shadowW: 0.74, mouth: [0.80, 0.32] },
  { id: 'leap_pounce_r', label: 'Mid-Air Playful Pounce!', cat: 'Zoomies', scale: 1.14, shadowW: 0.56, mouth: [0.84, 0.32] },
  { id: 'run_l_1', label: 'Zoomies Bound Left', cat: 'Zoomies', scale: 1.12, shadowW: 0.74, mouth: [0.20, 0.32] },
  { id: 'run_r_2', label: 'Zoomies Gallop Right', cat: 'Zoomies', scale: 1.12, shadowW: 0.72, mouth: [0.80, 0.34] },

  // === PURR POP HAND-FEEDING (7) ===
  { id: 'purrpop_sniff', label: 'Purr Pop — Eager Sniff', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.68, 0.22] },
  { id: 'purrpop_lick_1', label: 'Purr Pop — Happy Lick 1', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.66, 0.24] },
  { id: 'purrpop_lick_2', label: 'Purr Pop — Tilted Lick 2', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.66, 0.24] },
  { id: 'purrpop_lick_bliss', label: 'Purr Pop — Pure Bliss Lick!', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.65, 0.26] },
  { id: 'purrpop_lick_scrunch', label: 'Purr Pop — Eyes-Shut Lick', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.64, 0.25] },
  { id: 'purrpop_lip_lick', label: 'Purr Pop — Dreamy Lip Lick', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.65, 0.25] },
  { id: 'purrpop_lip_lick_alert', label: 'Purr Pop — Yummy Lip Lick', cat: 'Purr Pops', scale: 1.0, shadowW: 0.56, mouth: [0.65, 0.25] },

  // === SNACKS, WET FOOD & PAW WAVE (4) ===
  { id: 'eat_bowl_1', label: 'Eating Wet Food — Nibble', cat: 'Snacks', scale: 1.04, shadowW: 0.74, mouth: [0.76, 0.68] },
  { id: 'eat_bowl_2', label: 'Eating Wet Food — Happy Lick', cat: 'Snacks', scale: 1.04, shadowW: 0.74, mouth: [0.76, 0.66] },
  { id: 'eat_crunch', label: 'Crunching Crispy Treat', cat: 'Snacks', scale: 1.0, shadowW: 0.56, mouth: [0.65, 0.26] },
  { id: 'paw_wave_beg', label: 'Paw Wave / Ask for Treats', cat: 'Snacks', scale: 1.02, shadowW: 0.56, mouth: [0.62, 0.24] },

  // === BELLY RUBS & PETTING BLISS (4) ===
  { id: 'belly_up_sweet', label: 'Belly-Up Bunny Paws', cat: 'Petting', scale: 1.12, shadowW: 0.76, mouth: [0.76, 0.44] },
  { id: 'belly_up_rub_bliss', label: 'Belly Rub Bliss & Toe Beans', cat: 'Petting', scale: 1.04, shadowW: 0.64, mouth: [0.66, 0.22] },
  { id: 'pet_lean_arch', label: 'Arching Into Pets', cat: 'Petting', scale: 1.08, shadowW: 0.66, mouth: [0.68, 0.30] },
  { id: 'pet_purr_melt', label: 'Purring Head-Rub Melt', cat: 'Petting', scale: 1.0, shadowW: 0.56, mouth: [0.64, 0.25] },

  // === REAL PHOTO MEMORIES OF CLYDE (7) ===
  { id: 'real_sit_tailout', label: 'Real Clyde — Sitting Cozy', cat: 'Real Photos', scale: 1.08, shadowW: 0.66, mouth: [0.56, 0.50] },
  { id: 'real_lounge_sun', label: 'Real Clyde — Sunbathing Lounge', cat: 'Real Photos', scale: 1.14, shadowW: 0.80, mouth: [0.88, 0.42] },
  { id: 'real_splay_lounge', label: 'Real Clyde — Turf Sprawl', cat: 'Real Photos', scale: 1.14, shadowW: 0.78, mouth: [0.74, 0.50] },
  { id: 'real_walk_step', label: 'Real Clyde — Mid-Step Paw Up', cat: 'Real Photos', scale: 1.04, shadowW: 0.60, mouth: [0.32, 0.68] },
  { id: 'real_sniff_floor', label: 'Real Clyde — Curious Sniff', cat: 'Real Photos', scale: 1.02, shadowW: 0.56, mouth: [0.68, 0.82] },
  { id: 'real_nap_toebeans', label: 'Real Clyde — Pink Toe-Beans Nap', cat: 'Real Photos', scale: 1.08, shadowW: 0.78, mouth: [0.78, 0.46] },
  { id: 'real_eat_greenplate', label: 'Real Clyde — Prowling Down', cat: 'Real Photos', scale: 1.04, shadowW: 0.62, mouth: [0.16, 0.80] },

  // === SCREEN EDGE PEEKING (4) ===
  { id: 'peek_alert', label: 'Peeking Up — Alert', cat: 'Peeking', scale: 0.96, shadowW: 0.0, mouth: [0.56, 0.74] },
  { id: 'peek_tilt', label: 'Peeking Up — Head Tilt', cat: 'Peeking', scale: 0.96, shadowW: 0.0, mouth: [0.58, 0.74] },
  { id: 'peek_meow', label: 'Peeking Up — Saying Hi!', cat: 'Peeking', scale: 0.96, shadowW: 0.0, mouth: [0.58, 0.74] },
  { id: 'peek_bliss', label: 'Peeking Up — Sleepy Purr', cat: 'Peeking', scale: 0.96, shadowW: 0.0, mouth: [0.56, 0.74] },
];

window.CLYDE_POSE_MAP = Object.fromEntries(window.CLYDE_POSES.map((p) => [p.id, p]));

window.CLYDE_TREATS = {
  purrpop_chicken: {
    id: 'purrpop_chicken',
    name: 'Chicky Licks Purr Pop',
    file: '../assets/treats/purrpop_chicken.png',
    flavor: 'chicken',
    licksTotal: 10,
  },
  purrpop_salmon: {
    id: 'purrpop_salmon',
    name: 'Salmon & Tuna Purr Pop',
    file: '../assets/treats/purrpop_salmon.png',
    flavor: 'salmon',
    licksTotal: 10,
  },
  purrpop_catnip: {
    id: 'purrpop_catnip',
    name: 'Catnip Blast Purr Pop',
    file: '../assets/treats/purrpop_catnip.png',
    flavor: 'catnip',
    licksTotal: 10,
  },
  wetfood: {
    id: 'wetfood',
    name: 'Green Wet Food Plate',
    file: '../assets/treats/wetfood_greenplate.png',
    width: 112,
    height: 77,
    bitesTotal: 10,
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
    name: 'Catnip Plush Mouse',
    file: '../assets/treats/catnip_mouse.png',
    width: 78,
    height: 57,
    edible: false,
    toy: true,
  },
  turf: {
    id: 'turf',
    name: "Clyde's Green Turf Mat",
    file: '../assets/treats/clyde_turf_mat.png',
    width: 220,
    height: 110,
    edible: false,
    mat: true,
  },
};
