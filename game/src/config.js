// Stillwater Ledger — species table, lakes, shop gear and day palettes.
// Everything the simulation and renderer agree on lives here.

// rarity: 1 common … 5 legendary. weight in kg, value in coins per kg.
// fight: stamina/tension multiplier. when: [dawn, day, dusk] affinity 0..1.
// depth: preferred cast distance 0 (near dock) .. 1 (far shore).
export const SPECIES = [
  { id: 'minnow',   name: 'Silver Minnow',     rarity: 1, wMin: 0.08, wMax: 0.35, perKg: 14, fight: 0.35, when: [0.8, 1.0, 0.7], depth: 0.15, body: '#b9c9cf', belly: '#eef4f2', accent: '#5f7d8c', pattern: 'stripe' },
  { id: 'perch',    name: 'Sun Perch',         rarity: 1, wMin: 0.25, wMax: 1.10, perKg: 18, fight: 0.55, when: [1.0, 0.9, 0.6], depth: 0.35, body: '#e0a83c', belly: '#f7e3ae', accent: '#8a5a1d', pattern: 'bands' },
  { id: 'carp',     name: 'Reed Carp',         rarity: 2, wMin: 0.80, wMax: 3.40, perKg: 16, fight: 0.85, when: [0.9, 0.8, 0.9], depth: 0.45, body: '#9a8a4f', belly: '#ddd2a4', accent: '#5e5326', pattern: 'scales' },
  { id: 'pike',     name: 'Moss Pike',         rarity: 2, wMin: 0.90, wMax: 3.80, perKg: 22, fight: 1.05, when: [0.7, 0.9, 1.0], depth: 0.55, body: '#5d7a45', belly: '#cfd8a8', accent: '#2f4423', pattern: 'spots', long: true },
  { id: 'trout',    name: 'Mountain Trout',    rarity: 3, wMin: 0.60, wMax: 2.60, perKg: 34, fight: 1.00, when: [1.0, 0.7, 0.8], depth: 0.65, body: '#7d9db5', belly: '#f2d7c9', accent: '#c65f4e', pattern: 'spots' },
  { id: 'eel',      name: 'Glass Eel',         rarity: 3, wMin: 0.40, wMax: 1.60, perKg: 40, fight: 0.80, when: [0.5, 0.4, 1.0], depth: 0.70, body: '#a8c8bd', belly: '#e6f2e4', accent: '#4e7d6b', pattern: 'stripe', long: true },
  { id: 'salmon',   name: 'Ember Salmon',      rarity: 4, wMin: 1.80, wMax: 5.20, perKg: 46, fight: 1.35, when: [0.9, 0.6, 1.0], depth: 0.80, body: '#c96a4a', belly: '#f4cfae', accent: '#7d3524', pattern: 'bands' },
  { id: 'koi',      name: 'Golden Koi',        rarity: 4, wMin: 1.20, wMax: 4.00, perKg: 72, fight: 0.95, when: [1.0, 0.8, 0.9], depth: 0.60, body: '#e8b23a', belly: '#fdf0c0', accent: '#c2541e', pattern: 'patches' },
  { id: 'catfish',  name: 'Moon Catfish',      rarity: 4, wMin: 2.50, wMax: 7.50, perKg: 38, fight: 1.45, when: [0.4, 0.3, 1.0], depth: 0.85, body: '#4c5a75', belly: '#b9c2d4', accent: '#26314a', pattern: 'spots', whiskers: true },
  { id: 'sturgeon', name: 'Starlight Sturgeon',rarity: 5, wMin: 4.00, wMax: 11.0, perKg: 95, fight: 1.70, when: [0.8, 0.4, 1.0], depth: 0.95, body: '#5a6e8c', belly: '#d9e2ee', accent: '#f2d98c', pattern: 'stars', long: true },
];

export const LAKES = [
  { name: 'Stillwater',  note: 'balanced water, honest fish', rare: 1.0, bite: 1.0, fight: 1.0, value: 1.0, tint: null },
  { name: 'Mistfall',    note: 'rarer fish, harder fights',   rare: 1.7, bite: 0.85, fight: 1.25, value: 1.15, tint: '#8fb4c7' },
  { name: 'Embermere',   note: 'quick bites, rich table',     rare: 1.25, bite: 1.35, fight: 1.1, value: 1.3, tint: '#e8a56b' },
];

export const WEATHERS = [
  { name: 'Clear',      icon: '☀', bite: 1.0,  rare: 1.0,  mist: 0.35, rain: 0,    wind: 0.3 },
  { name: 'Morning mist', icon: '≋', bite: 1.1, rare: 1.35, mist: 1.0,  rain: 0,    wind: 0.1 },
  { name: 'Lake breeze', icon: '〰', bite: 1.2, rare: 0.95, mist: 0.2,  rain: 0,    wind: 1.0 },
  { name: 'Light rain', icon: '☂', bite: 1.35, rare: 1.2,  mist: 0.55, rain: 1.0,  wind: 0.5 },
];

// Shop tracks: three tiers each, bought between days with the day's earnings.
export const GEAR = [
  { id: 'bait', label: 'Bait', tiers: [
    { name: 'Garden Worms', cost: 0 }, { name: 'Crickets & Corn', cost: 60 }, { name: 'Glow Lure', cost: 150 }] },
  { id: 'rod', label: 'Rod', tiers: [
    { name: 'Bamboo Rod', cost: 0 }, { name: 'Cedar Rod', cost: 80 }, { name: 'Carbon Rod', cost: 190 }] },
  { id: 'line', label: 'Line', tiers: [
    { name: 'Twine Line', cost: 0 }, { name: 'Braided Line', cost: 70 }, { name: 'Silksteel Line', cost: 170 }] },
];
export const GEAR_EFFECT = {
  bait: ['bites as they come', 'bites 30% sooner', 'bites sooner, rarer fish'],
  rod: ['reels at a stroll', 'reels 25% faster', 'reels 55% faster'],
  line: ['snaps if you bully it', 'takes 40% more strain', 'nearly unbreakable'],
};

// Palette keyframes across the fishing day (hour -> colours).
export const PALETTES = [
  { h: 5.6,  skyTop: '#3d4a7d', skyBot: '#f2a56b', sun: '#ffd9a0', far: '#5a6390', near: '#33415e', pine: '#22304a', waterTop: '#7d7fa8', waterBot: '#2e3d63', glow: '#ffb877' },
  { h: 8.0,  skyTop: '#6fa8cf', skyBot: '#f7dcb0', sun: '#fff0c4', far: '#7d97b5', near: '#46617f', pine: '#2c4a44', waterTop: '#7fb0c4', waterBot: '#33627e', glow: '#ffe9b8' },
  { h: 13.0, skyTop: '#4f97cf', skyBot: '#cfe8ef', sun: '#fffbe8', far: '#8aa9bf', near: '#4d7186', pine: '#2e5546', waterTop: '#63a8c2', waterBot: '#25607f', glow: '#ffffff' },
  { h: 17.0, skyTop: '#5d7fb8', skyBot: '#f7bd7a', sun: '#ffcf8a', far: '#6d739e', near: '#3d4a6e', pine: '#26384a', waterTop: '#7d8fb4', waterBot: '#2c4468', glow: '#ffc27d' },
  { h: 19.2, skyTop: '#2c2f5e', skyBot: '#e87a5e', sun: '#ff9d6b', far: '#464a78', near: '#262c4e', pine: '#182238', waterTop: '#5a5f92', waterBot: '#1d2748', glow: '#ff9d6b' },
  { h: 20.0, skyTop: '#1b1f42', skyBot: '#8a4f66', sun: '#e87a5e', far: '#32365e', near: '#1b213e', pine: '#10182c', waterTop: '#3d4470', waterBot: '#141c36', glow: '#e87a5e' },
];

export const DAY_START = 6;    // 06:00 first light
export const DAY_END = 19;     // 19:00 last light, ledger time
export const W = 1280, H = 720, HORIZON = 342;
