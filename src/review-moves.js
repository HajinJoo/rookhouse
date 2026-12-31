// Each review entry describes the position after one ply, not a full turn.
export function reviewMovePairs(rows=[]){
 const pairs=[];
 for(let index=0;index<rows.length;index++){
  const number=Math.floor(index/2)+1,color=index%2?'Black':'White';
  if(index%2===0)pairs.push({number,white:null,black:null});
  pairs[pairs.length-1][color.toLowerCase()]={number,color,index,san:rows[index].san};
 }
 return pairs;
}
export function reviewMoveIndex(index,length){
 return Math.max(-1,Math.min(length-1,index));
}

// Figurine notation swaps only the leading piece symbol. Preserve every other
// SAN character, including disambiguation, capture, promotion, check and mate.
export function reviewNotation(san){
 const notation=String(san??'');
 const piece=/^[KQRBN]/.test(notation)?notation[0]:null;
 return {piece,text:piece?notation.slice(1):notation};
}

// Original, compact chess silhouettes drawn on a 20 × 20 grid. Both sides
// share the same silhouettes; CSS selects solid or outlined rendering.
export const reviewPiecePaths=Object.freeze({
 K:'M9 2h2v3h3v2h-3v2l4-1 2 3-3 5H6l-3-5 2-3 4 1V7H6V5h3Z M5 17h10v2H5Z',
 Q:'M3 5l4 4 3-6 3 6 4-4-2 10H5Z M5 17h10v2H5Z',
 R:'M3 3h3v3h2V3h4v3h2V3h3v6l-3 2v5H6v-5L3 9Z M5 17h10v2H5Z',
 B:'M10 2c1.3 0 2.2 1 2.2 2.2 0 .6-.2 1-.5 1.4L13 7.2l-2.8 3.4 1.2 1 2.7-3.2.8 1c2 2.4.5 6.6-3.4 6.6h-3c-4 0-5.4-4.2-3.4-6.6l3.2-3.8a2.2 2.2 0 0 1-.5-1.4C7.8 3 8.7 2 10 2Z M5 17h10v2H5Z',
 N:'M5 16c0-4 2-5 5-8L7 9 4 8l2-4 4-2 1 2c4 0 6 3 6 7v5Z M4 17h13v2H4Z'
});
