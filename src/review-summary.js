import {evaluationBar} from './evaluation-bar.js';
import {Chess} from 'chess.js';

// Display the actual classifications from Rookhouse's Stockfish review.
// Do not infer book moves, estimated Elo, or skills from unavailable evidence.
export const reviewGrades=Object.freeze([
 {label:'Brilliant candidate',name:'Brilliant candidate',id:'brilliant',symbol:'!',color:'#50b8c0'},
 {label:'Best',name:'Best',id:'best',symbol:'✓',color:'#a6ce80'},
 {label:'Good',name:'Good',id:'good',symbol:'·',color:'#b4b9ad'},
 {label:'Inaccuracy',name:'Inaccuracy',id:'inaccuracy',symbol:'~',color:'#d6b65c'},
 {label:'Mistake',name:'Mistake',id:'mistake',symbol:'?',color:'#e79b57'},
 {label:'Blunder',name:'Blunder',id:'blunder',symbol:'×',color:'#eb7974'}
]);
export const gradeInfo=label=>reviewGrades.find(g=>g.label===label)||null;

// Local estimate, not a rating or another chess platform's accuracy formula.
// Each move earns 100 * exp(-centipawn loss / 200), then average by side.
export function reviewSummary(rows){
 const sides=[0,1].map(()=>({moves:0,scored:0,total:0,accuracy:null,counts:Object.fromEntries(reviewGrades.map(g=>[g.id,0]))}));
 for(const [i,row] of rows.entries()){
  const side=sides[i%2],grade=gradeInfo(row.label);
  side.moves++;
  if(grade)side.counts[grade.id]++;
  if(Number.isFinite(row.loss)&&row.loss>=0){side.total+=100*Math.exp(-row.loss/200);side.scored++;}
 }
 for(const side of sides)if(side.scored)side.accuracy=Math.round(side.total/side.scored*10)/10;
 return {white:sides[0],black:sides[1]};
}
export function reviewTrend(rows,initial){
 const points=[initial,...rows.map(r=>r.score)].map((score,i)=>{
  const evaluation=evaluationBar(score);
  return {index:i-1,x:rows.length?i/rows.length*100:0,y:100-evaluation.white,valid:evaluation.valid,grade:i?gradeInfo(rows[i-1].label):null};
 });
 // Don't draw made-up values when a legacy review has no engine evaluation.
 return points.every(p=>p.valid)?points:[];
}
export function reviewMoveAt(rows,index,initialFen){
 if(index<0||index>=rows.length)return null;
 const row=rows[index];
 try{
  const b=new Chess(index?rows[index-1].fen:initialFen);
  return b.move(row.san);
 }catch{return null;}
}
