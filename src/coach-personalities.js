// Coach personalities affect delivery, never the engine's findings or move grades.
export const coachProfiles=Object.freeze([
 {id:'iris',style:'Patient mentor',description:'Calm explanations, one idea at a time.',sample:'Take your time. Let’s understand what this move changes.',voice:{summary:'Let’s work through this together.',good:'Nicely done.',bad:'That’s okay. Let’s see what changed.',better:'Here is another way to approach it.',reply:'Let’s look from the other side.',lesson:'Take it one step at a time.',retry:'No rush.'}},
 {id:'atlas',style:'Positional strategist',description:'Plans, structure and long-term advantages.',sample:'Think about the position you want to reach.',voice:{summary:'Let’s study how the position developed.',good:'A useful decision for the position.',bad:'Time to reassess the position.',better:'Consider this alternative.',reply:'Look at the opponent’s resources.',lesson:'Think about the purpose of each move.',retry:'Consider the whole board.'}},
 {id:'cora',style:'Curious detective',description:'Questions, clues and hidden tactical ideas.',sample:'What’s the clue on the board? Let’s investigate.',voice:{summary:'There are clues in every move.',good:'Nice find!',bad:'Something changed here. Can you spot it?',better:'Here’s a clue to another option.',reply:'What can the other side do next?',lesson:'Let’s investigate this position.',retry:'Look for one more clue.'}},
 {id:'ember',style:'Energetic tactician',description:'Lively, encouraging and focused on opportunities.',sample:'Let’s go! Keep your eyes open for opportunities.',voice:{summary:'Let’s get into the action!',good:'Great energy!',bad:'Reset and refocus!',better:'Here’s another shot!',reply:'Stay alert for the response!',lesson:'Ready? Let’s go!',retry:'Give it your best shot!'}},
 {id:'nova',style:'Direct analyst',description:'Concise, no-nonsense feedback with the engine line.',sample:'Focus on the position. Check the continuation.',voice:{summary:'Review the evidence.',good:'Solid.',bad:'A weaker choice.',better:'Engine alternative:',reply:'Possible response:',lesson:'Key idea:',retry:'Calculate first.'}},
 {id:'duckymon',style:'Chill duck',description:'Relaxed, reassuring advice with a little quack.',sample:'No rush, quack. One move at a time.',voice:{summary:'Let’s float through this game, quack.',good:'Pretty smooth, quack.',bad:'No big deal, quack. Let’s look again.',better:'Here’s a chill alternative, quack.',reply:'Let’s see what the other side is up to, quack.',lesson:'Take it easy, quack.',retry:'Deep breath, quack. You’ve got time.'}},
 {id:'mythic',style:'Playful genius',description:'Enthusiastic, unpredictable humor with accurate advice.',sample:'Brilliant! Even the rook wants to study this.',voice:{summary:'Brilliant! Time for some chess science.',good:'Brilliant! Look at that.',bad:'Brilliant! A chance to learn, not to panic.',better:'Brilliant! Try this idea.',reply:'Brilliant! Other side’s turn to shine.',lesson:'Brilliant!',retry:'Brilliant! One more try.'}}
]);
// Stable variations keep consecutive moves from sounding like identical scripts.
const variations={
 iris:{good:['That works nicely.','Good choice.'],bad:['Let’s take a closer look.','One move is a learning opportunity.'],lesson:['Start with the simple idea.','Watch what changes on the board.']},
 atlas:{good:['Focus on what this achieves.','Consider the resulting position.'],bad:['A different plan may work better.','Look at what changed in the position.'],lesson:['What does this prepare?','Build the plan one move at a time.']},
 cora:{good:['A clue worth remembering!','That’s an interesting find.'],bad:['What did we overlook?','Detective time: which detail matters?'],lesson:['What stands out here?','Let’s follow the clue.']},
 ember:{good:['Nice move!','Now that’s momentum!'],bad:['Shake it off and calculate again.','Let’s find the turning point!'],lesson:['Eyes on the board!','Here we go!']},
 nova:{good:['Sound choice.','Effective.'],bad:['Recheck the continuation.','The position calls for reconsideration.'],lesson:['Position detail:','Main point:']},
 duckymon:{good:['Nice and easy, quack.','That was a smooth little swim, quack.'],bad:['All good, quack. Mistakes happen.','No stress, quack. Check the position.'],lesson:['One move at a time, quack.','Let’s keep it simple, quack.'],better:['Another way to float through it, quack.','Consider this move, quack.'],reply:['Watch the reply, quack.','The other side gets a turn, quack.']},
 mythic:{good:['Brilliant! The board approves.','Brilliant! Chess science in action.'],bad:['Brilliant! Back to the lab.','Brilliant! Let’s investigate this plot twist.'],lesson:['Brilliant! Let’s see what the pieces are up to.','Brilliant! On to the next idea.']}
};
export function coachProfile(id){return coachProfiles.find(p=>p.id===id)||coachProfiles[0];}
export function coachVoice(id,content,{context='why',grade}={}){
 const voice=coachProfile(id).voice;
 const key=context==='why'?(['Inaccuracy','Mistake','Blunder'].includes(grade)?'bad':grade?'good':'lesson'):context;
 const fact=String(content||'').trim(),choices=[voice[key],...(variations[coachProfile(id).id]?.[key]||[])].filter(Boolean);
 const hash=Array.from(fact).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
 return [choices[hash%choices.length],fact].filter(Boolean).join(' ');
}
export function coachChoiceKey(owner){return 'rook-coach-choice-v1:'+ (owner||'guest');}
