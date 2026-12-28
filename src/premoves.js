export const MAX_PREMOVES=5;
export const PREMOVE_MS=100;
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);

// A speculative board only. Future captures, checks and open lines depend on
// the opponent's reply. The real position is always checked at execution.
export function previewQueue(position,side,steps){
  if(!Array.isArray(steps)||steps.length>MAX_PREMOVES)return null;
  const changes=new Map(),tiles=new Set(),moves=[];
  const get=s=>changes.has(s)?changes.get(s):position.get(s);
  function shift(from,to,piece){
    changes.set(from,null);changes.set(to,{...piece,square:to});
    tiles.add(from);tiles.add(to);
  }
  for(const step of steps){
    const {from,to}=step||{};
    if(!square(from)||!square(to)||from===to)return null;
    const pc=get(from),target=get(to);
    if(!pc||pc.color!==side||target?.color===side||target?.type==='k')return null;
    const dx=Math.abs(from.charCodeAt(0)-to.charCodeAt(0)),dy=Math.abs(+from[1]-to[1]);
    const forward=(+to[1]-from[1])*(side==='w'?1:-1);
    const home=side==='w'?'1':'8';
    const castle=pc.type==='k'&&from==='e'+home&&dy===0&&dx===2;
    switch(pc.type){
      case 'p':
        if(!(forward===1&&dx<=1)&&!(forward===2&&!dx&&from[1]===(side==='w'?'2':'7')))return null;
        break;
      case 'n':if(dx*dy!==2)return null;break;
      case 'r':if(dx&&dy)return null;break;
      case 'b':if(dx!==dy)return null;break;
      case 'q':if(dx&&dy&&dx!==dy)return null;break;
      case 'k':
        if(castle){
          const short=to[0]==='g',rookFrom=(short?'h':'a')+home,rookTo=(short?'f':'d')+home;
          const rook=get(rookFrom);
          if(rook?.type!=='r'||rook.color!==side||get(rookTo))return null;
          shift(rookFrom,rookTo,rook);
        }else if(dx>1||dy>1)return null;
        break;
      default:return null;
    }
    if(pc.type!=='n'&&!castle){
      const file=from.charCodeAt(0),sx=Math.sign(to.charCodeAt(0)-file),sy=Math.sign(to[1]-from[1]);
      for(let n=1;n<Math.max(dx,dy);n++){
        if(get(String.fromCharCode(file+n*sx)+(+from[1]+n*sy))?.color===side)return null;
      }
    }
    const promote=pc.type==='p'&&'18'.includes(to[1]);
    shift(from,to,promote?{...pc,type:'q'}:pc);
    moves.push({from,to,type:pc.type,...(promote?{promotion:'q'}:{})});
  }
  return {get,tiles,moves};
}

export function isLegalReply(position,move){
  const pc=position.get(move.from);
  return pc?.color===position.turn()&&pc.type===move.type&&
    position.moves({square:move.from,verbose:true}).some(m=>m.to===move.to&&m.promotion===move.promotion);
}

// Draw knight paths along files/ranks, never along screen axes on an angled board.
export function knightElbow(from,to){
  const dx=Math.abs(from.charCodeAt(0)-to.charCodeAt(0)),dy=Math.abs(from[1]-to[1]);
  return dx*dy===2?(dx===2?to[0]+from[1]:from[0]+to[1]):null;
}
