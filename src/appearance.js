// Rookhouse 2D artwork.
export const DEFAULT_PIECES='rook_classic';
export const DEFAULT_BOARD='nightfern';
export const pieceSets=["rook_diamond","rook_classic","rook_normal","rook_normal_thick","rook_normal_thick_blue","rook_normal_thick_cream","rook_basic","rook_basic_blue","rook_basic_brown","rook_flat","rook_alien","rook_bold","rook_cute","rook_emerald","rook_ghost","rook_glass","rook_gold","rook_heavy","rook_heavy_rim","rook_line","rook_lowpoly","rook_marble","rook_metal","rook_minimal","rook_mono","rook_neon","rook_ocean","rook_paper","rook_pastel","rook_pixel","rook_plastic","rook_robot","rook_ruby","rook_stone","rook_sunset","rook_wire","rook_wood","rook_aurora","rook_chrome","rook_contour","rook_copper","rook_dusk","rook_etch","rook_flute","rook_goldleaf","rook_pearl","rook_scroll"];
export const boardThemes=["nightfern","mint","walnut","sandstone","jade","obsidian","charcoal","cocoa","concrete_orange","coral","ember","graphite","ice","lavender","lime","midnight","neon_grid","ocean","peach","pixel_forest","plum","rose","rosewood","sandink","sepia","sky","slate","terracotta"];
const rasterSets=new Set(["rook_glass","rook_marble","rook_metal","rook_pixel","rook_plastic","rook_stone","rook_wood"]);

// Migrate legacy appearance preferences without linking to the retired artwork.
const legacyPieces={"3d_chesskid":"rook_cute","3d_plastic":"rook_plastic","3d_staunton":"rook_classic","3d_wood":"rook_wood","8_bit":"rook_pixel","8qetl":"rook_lowpoly","alpha":"rook_bold","bases":"rook_heavy","book":"rook_paper","bubblegum":"rook_pastel","ca09k":"rook_normal","cases":"rook_metal","classic":"rook_classic","club":"rook_normal_thick","condal":"rook_normal","dash":"rook_line","ejgfv":"rook_minimal","game_room":"rook_wood","glass":"rook_glass","gothic":"rook_stone","graffiti":"rook_neon","icy_sea":"rook_ocean","light":"rook_flat","lolz":"rook_cute","luca":"rook_normal","marble":"rook_marble","maya":"rook_lowpoly","metal":"rook_metal","modern":"rook_flat","nature":"rook_emerald","neo_wood":"rook_wood","neon":"rook_neon","newspaper":"rook_paper","ocean":"rook_ocean","sky":"rook_normal_thick_blue","space":"rook_alien","tigers":"rook_sunset","tournament":"rook_heavy","vintage":"rook_classic","wood":"rook_wood","bold":"rook_bold","outline":"rook_wire","flat":"rook_flat","soft":"rook_pastel","glow":"rook_neon"};
const legacyBoards={"4fs27":"slate","6m5lc":"sandink","8_bit":"nightfern","9rdwe":"mint","bases":"graphite","bju81":"cocoa","blue":"sky","brown":"sandink","bubblegum":"rose","burled_wood":"walnut","checkers":"charcoal","dark_wood":"rosewood","dash":"sepia","g715q":"peach","glass":"ice","graffiti":"neon_grid","icy_sea":"ice","light":"slate","lolz":"coral","marble":"sandstone","metal":"graphite","my2xa":"jade","neon":"neon_grid","newspaper":"sepia","ohdxn":"cocoa","orange":"concrete_orange","parchment":"sandink","purple":"plum","red":"ember","sand":"sandstone","tan":"sandink","tournament":"jade","translucent":"ice","z4m3d":"obsidian","forest":"nightfern","classic":"sandink","stone":"sandstone"};
export const normalizePieces=id=>pieceSets.includes(id)?id:Object.hasOwn(legacyPieces,id)?legacyPieces[id]:DEFAULT_PIECES;
export const normalizeBoard=id=>boardThemes.includes(id)?id:Object.hasOwn(legacyBoards,id)?legacyBoards[id]:DEFAULT_BOARD;
export function pieceAsset(piece,set=DEFAULT_PIECES){
  const id=normalizePieces(set);
  return `/pieces/${id}/${piece.color}${piece.type}.${rasterSets.has(id)?'png':'svg'}`;
}
export const boardAsset=(id=DEFAULT_BOARD)=>`/boards/${normalizeBoard(id)}.webp`;
export const niceName=id=>id.replace(/^rook_/,'').replace(/[_-]/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase());
export const appearancePresets=[
  ["diamond","sandstone","rook_diamond","standard"],
  ["classic","nightfern","rook_classic","standard"],
  ["normal","sandink","rook_normal","standard"],
  ["normal-thick","mint","rook_normal_thick","standard"],
  ["normal-thick-blue","sky","rook_normal_thick_blue","standard"],
  ["normal-thick-cream","walnut","rook_normal_thick_cream","wood"],
  ["basic","sandink","rook_basic","standard"],
  ["basic-blue","sky","rook_basic_blue","standard"],
  ["basic-brown","cocoa","rook_basic_brown","standard"],
  ["flat","slate","rook_flat","standard"],
  ["alien","neon_grid","rook_alien","midnight"],
  ["bold","jade","rook_bold","standard"],
  ["cute","rose","rook_cute","standard"],
  ["emerald","jade","rook_emerald","standard"],
  ["ghost","midnight","rook_ghost","midnight"],
  ["glass","ice","rook_glass","standard"],
  ["gold","obsidian","rook_gold","midnight"],
  ["heavy","concrete_orange","rook_heavy","standard"],
  ["heavy-rim","graphite","rook_heavy_rim","standard"],
  ["line","cocoa","rook_line","standard"],
  ["lowpoly","plum","rook_lowpoly","standard"],
  ["marble","sandstone","rook_marble","standard"],
  ["metal","graphite","rook_metal","standard"],
  ["minimal","charcoal","rook_minimal","standard"],
  ["mono","sepia","rook_mono","standard"],
  ["neon","neon_grid","rook_neon","midnight"],
  ["ocean","ocean","rook_ocean","standard"],
  ["paper","sandink","rook_paper","standard"],
  ["pastel","lavender","rook_pastel","standard"],
  ["pixel","pixel_forest","rook_pixel","standard"],
  ["plastic","coral","rook_plastic","standard"],
  ["robot","midnight","rook_robot","midnight"],
  ["ruby","rosewood","rook_ruby","wood"],
  ["stone","sandstone","rook_stone","standard"],
  ["sunset","terracotta","rook_sunset","standard"],
  ["wire","obsidian","rook_wire","midnight"],
  ["wood","walnut","rook_wood","wood"],
  ["aurora","midnight","rook_aurora","midnight"],
  ["chrome","graphite","rook_chrome","standard"],
  ["contour","slate","rook_contour","standard"],
  ["copper","cocoa","rook_copper","wood"],
  ["dusk","plum","rook_dusk","midnight"],
  ["etch","sandink","rook_etch","standard"],
  ["flute","jade","rook_flute","standard"],
  ["goldleaf","obsidian","rook_goldleaf","midnight"],
  ["pearl","ocean","rook_pearl","standard"],
  ["scroll","sepia","rook_scroll","standard"]
];
