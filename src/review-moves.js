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
