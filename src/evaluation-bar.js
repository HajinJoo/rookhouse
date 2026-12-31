// White-perspective UCI values. A smooth bounded visual scale; this is not a
// literal win probability or material count.
export function evaluationBar(score,flipped=false){
 const valid=!!score&&['cp','mate'].includes(score.type)&&Number.isFinite(score.value);
 const value=valid?score.value:0;
 const mate=valid&&score.type==='mate';
 const white=mate?(value>0?100:value<0?0:50):50+48*Math.tanh(value/350);
 const bottom=flipped?100-white:white;
 const sign=value>0?'+':value<0?'−':'';
 const text=!valid?'…':mate?sign+'M'+(score.terminal==='mate'?0:Math.abs(value)):sign+(Math.abs(value)/100).toFixed(2);
 const whiteFavored=value>=0;
 const labelBottom=whiteFavored!==flipped;
 const description=!valid?'Analyzing position':mate?(score.terminal==='mate'?(value>0?'White wins by checkmate':'Black wins by checkmate'):((value>0?'White':'Black')+' has mate in '+Math.abs(value))):value===0?'Equal position':((value>0?'White':'Black')+' advantage '+(Math.abs(value)/100).toFixed(2));
 return {bottom,white,text,labelBottom,whiteFavored,description,valid};
}
