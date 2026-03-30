// Simple Map of Block IDs to names and properties
export const blocks = {
  empty: { id: 0, name: 'Empty', solid: false },
  grass: { id: 1, name: 'Grass', solid: true, color: 0x55aa55 },
  dirts: { id: 2, name: 'Dirt', solid: true, color: 0x654321 }, // dirt
  stone: { id: 3, name: 'Stone', solid: true, color: 0x888888 },
  wood:  { id: 4, name: 'Wood', solid: true, color: 0x8b5a2b },
  leaf:  { id: 5, name: 'Leaves', solid: true, color: 0x228b22 }
};

export const blockIds = {
  empty: blocks.empty.id,
  grass: blocks.grass.id,
  dirt: blocks.dirts.id,
  stone: blocks.stone.id,
  wood: blocks.wood.id,
  leaf: blocks.leaf.id
};

// Colors for simple face lighting and texturing (since we avoid a complex texture atlas for the *very* first prototype, but we will use vertex colors to mimic texturing and lighting)
export const blockColors = {
  [blocks.grass.id]: [ 85, 170,  85],
  [blocks.dirts.id]: [101,  67,  33],
  [blocks.stone.id]: [136, 136, 136],
  [blocks.wood.id]:  [139,  90,  43],
  [blocks.leaf.id]:  [ 34, 139,  34]
};
