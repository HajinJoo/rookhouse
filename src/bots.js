// Add a bot to this array and the picker automatically groups it by category.
export const BOT_CATEGORIES=[
  "New to Chess",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Master",
  "Adaptive",
  "Athletes",
  "Musicians",
  "Creators",
  "Top Players",
  "Personalities",
  "Visualization",
  "Engine"
];
export const BOTS=[
  {
    "id": "sprout",
    "name": "Sprout",
    "elo": 200,
    "category": "New to Chess",
    "icon": "🌱",
    "color": "#506b45",
    "tag": "Pushes pawns and misses recaptures",
    "style": "random",
    "delay": 650,
    "lines": {
      "intro": "I'm growing one move at a time.",
      "move": "Every square is a little garden.",
      "capture": "Look what just sprouted!",
      "lose": "A new leaf for next time.",
      "win": "Every square is a little garden. Well played!",
      "draw": "A balanced finish. A new leaf for next time."
    }
  },
  {
    "id": "milo",
    "name": "Milo",
    "elo": 350,
    "category": "New to Chess",
    "icon": "🐱",
    "color": "#926746",
    "tag": "Loves early knight jumps",
    "style": "random",
    "delay": 700,
    "lines": {
      "intro": "Is this the mouse-catching game?",
      "move": "That square looks cozy.",
      "capture": "Purrfect timing!",
      "lose": "I need a catnap.",
      "win": "That square looks cozy. Well played!",
      "draw": "A balanced finish. I need a catnap."
    }
  },
  {
    "id": "pip",
    "name": "Pip",
    "elo": 450,
    "category": "New to Chess",
    "icon": "🐣",
    "color": "#8e773f",
    "tag": "Fights for the center",
    "style": "center",
    "delay": 680,
    "lines": {
      "intro": "My first chess adventure starts here!",
      "move": "Small steps, big dreams.",
      "capture": "I found a shiny piece!",
      "lose": "Practice makes progress.",
      "win": "Small steps, big dreams. Well played!",
      "draw": "A balanced finish. Practice makes progress."
    }
  },
  {
    "id": "duckymon",
    "name": "Duckymon",
    "elo": 483,
    "category": "Personalities",
    "color": "#c59a3d",
    "tag": "Chill pond-side chess, with a soft spot for knights",
    "style": "center",
    "delay": 1030,
    "lines": {
      "intro": "Hey, quack. Let’s just enjoy the game.",
      "move": "Just floating along, quack.",
      "capture": "A little snack for the pond, quack.",
      "win": "Good game, quack. The pond is peaceful.",
      "lose": "No worries, quack. That was a fun game.",
      "draw": "Perfectly chill, quack. A draw works for me."
    }
  },
  {
    "id": "cora",
    "name": "Cora",
    "elo": 600,
    "category": "Beginner",
    "icon": "🦊",
    "color": "#9a523b",
    "tag": "Grabs loose pieces",
    "style": "capture",
    "delay": 760,
    "lines": {
      "intro": "Watch for little tricks.",
      "move": "I have a curious idea.",
      "capture": "A little fox trick!",
      "lose": "You spotted my trick.",
      "win": "I have a curious idea. Well played!",
      "draw": "A balanced finish. You spotted my trick."
    }
  },
  {
    "id": "benny",
    "name": "Benny",
    "elo": 750,
    "category": "Beginner",
    "icon": "🐻",
    "color": "#795a48",
    "tag": "Castles early and guards the king",
    "style": "safe",
    "delay": 850,
    "lines": {
      "intro": "I'll try to keep my pieces safe.",
      "move": "Steady does it.",
      "capture": "That seemed worth taking.",
      "lose": "Good game, friend.",
      "win": "Steady does it. Well played!",
      "draw": "A balanced finish. Good game, friend."
    }
  },
  {
    "id": "tempo",
    "name": "Tempo",
    "elo": 950,
    "category": "Intermediate",
    "icon": "🎧",
    "color": "#4b638a",
    "tag": "Looks for checks and captures",
    "style": "attack",
    "delay": 430,
    "lines": {
      "intro": "Find the rhythm of the position.",
      "move": "Keeping the beat.",
      "capture": "That was on tempo.",
      "lose": "You changed the rhythm.",
      "win": "Keeping the beat. Well played!",
      "draw": "A balanced finish. You changed the rhythm."
    }
  },
  {
    "id": "iris",
    "name": "Iris",
    "elo": 1150,
    "category": "Intermediate",
    "icon": "🦉",
    "color": "#675a90",
    "tag": "Protects the king and checks trades",
    "style": "safe",
    "delay": 950,
    "lines": {
      "intro": "Patience reveals the right square.",
      "move": "I'm looking for balance.",
      "capture": "A careful exchange.",
      "lose": "A lesson worth keeping.",
      "win": "I'm looking for balance. Well played!",
      "draw": "A balanced finish. A lesson worth keeping."
    }
  },
  {
    "id": "atlas",
    "name": "Atlas",
    "elo": 1400,
    "category": "Advanced",
    "icon": "🗻",
    "color": "#426b79",
    "tag": "Builds a strong pawn center",
    "style": "center",
    "delay": 950,
    "lines": {
      "intro": "Control the center, control the journey.",
      "move": "One square at a time.",
      "capture": "The route is opening.",
      "lose": "An impressive climb.",
      "win": "One square at a time. Well played!",
      "draw": "A balanced finish. An impressive climb."
    }
  },
  {
    "id": "ember",
    "name": "Ember",
    "elo": 1650,
    "category": "Advanced",
    "icon": "🔥",
    "color": "#9c4338",
    "tag": "Brings pieces toward your king",
    "style": "attack",
    "delay": 800,
    "lines": {
      "intro": "Let's create some pressure.",
      "move": "The position is heating up.",
      "capture": "A spark of opportunity.",
      "lose": "You put out the fire.",
      "win": "The position is heating up. Well played!",
      "draw": "A balanced finish. You put out the fire."
    }
  },
  {
    "id": "sage",
    "name": "Sage",
    "elo": 1900,
    "category": "Master",
    "icon": "🧙",
    "color": "#586b50",
    "tag": "Targets weak pawn structures",
    "style": "safe",
    "delay": 1100,
    "lines": {
      "intro": "The board rewards patience.",
      "move": "Everything has its place.",
      "capture": "A necessary exchange.",
      "lose": "Wisdom comes from every game.",
      "win": "Everything has its place. Well played!",
      "draw": "A balanced finish. Wisdom comes from every game."
    }
  },
  {
    "id": "nova",
    "name": "Nova",
    "elo": 2200,
    "category": "Master",
    "icon": "🌌",
    "color": "#454c84",
    "tag": "Precise calculator",
    "style": "best",
    "delay": 1050,
    "lines": {
      "intro": "Calculating the next constellation.",
      "move": "The lines are aligning.",
      "capture": "A clean calculation.",
      "lose": "A new mystery to study.",
      "win": "The lines are aligning. Well played!",
      "draw": "A balanced finish. A new mystery to study."
    }
  },
  {
    "id": "echo",
    "name": "Echo",
    "elo": 1000,
    "category": "Adaptive",
    "icon": "🪞",
    "color": "#446e75",
    "tag": "Looks deeper when behind",
    "style": "adaptive",
    "delay": 700,
    "lines": {
      "intro": "I'll adapt to your position.",
      "move": "Every move changes the plan.",
      "capture": "I can work with that.",
      "lose": "You kept me guessing.",
      "win": "Every move changes the plan. Well played!",
      "draw": "A balanced finish. You kept me guessing."
    }
  },
  {
    "id": "orbit",
    "name": "Orbit",
    "elo": 1300,
    "category": "Adaptive",
    "icon": "🪐",
    "color": "#755d92",
    "tag": "Eases off with a material lead",
    "style": "adaptive",
    "delay": 880,
    "lines": {
      "intro": "Let's see where the board takes us.",
      "move": "A shift in the orbit.",
      "capture": "A gravitational capture.",
      "lose": "You've changed my trajectory.",
      "win": "A shift in the orbit. Well played!",
      "draw": "A balanced finish. You've changed my trajectory."
    }
  },
  {
    "id": "dash",
    "name": "Dash",
    "elo": 850,
    "category": "Athletes",
    "icon": "🏃",
    "color": "#477652",
    "tag": "Develops quickly and gives checks",
    "style": "attack",
    "delay": 400,
    "lines": {
      "intro": "On your marks!",
      "move": "Keep the momentum.",
      "capture": "A quick breakaway.",
      "lose": "Great finish.",
      "win": "Keep the momentum. Well played!",
      "draw": "A balanced finish. Great finish."
    }
  },
  {
    "id": "ace",
    "name": "Ace",
    "elo": 1200,
    "category": "Athletes",
    "icon": "🎾",
    "color": "#6c813d",
    "tag": "Favors checks and recaptures",
    "style": "capture",
    "delay": 640,
    "lines": {
      "intro": "Your serve!",
      "move": "Back across the court.",
      "capture": "A clean winner.",
      "lose": "Match well played.",
      "win": "Back across the court. Well played!",
      "draw": "A balanced finish. Match well played."
    }
  },
  {
    "id": "jazz",
    "name": "Jazz",
    "elo": 900,
    "category": "Musicians",
    "icon": "🎷",
    "color": "#a07943",
    "tag": "Plays gambits and takes chances",
    "style": "random",
    "delay": 720,
    "lines": {
      "intro": "Let's improvise a little.",
      "move": "A different note this time.",
      "capture": "That's a bold chord.",
      "lose": "What a jam session.",
      "win": "A different note this time. Well played!",
      "draw": "A balanced finish. What a jam session."
    }
  },
  {
    "id": "sonata",
    "name": "Sonata",
    "elo": 1450,
    "category": "Musicians",
    "icon": "🎹",
    "color": "#655779",
    "tag": "Develops pieces before attacking",
    "style": "center",
    "delay": 950,
    "lines": {
      "intro": "Every move is a note.",
      "move": "The melody is developing.",
      "capture": "A decisive accent.",
      "lose": "Beautifully played.",
      "win": "The melody is developing. Well played!",
      "draw": "A balanced finish. Beautifully played."
    }
  },
  {
    "id": "pixel",
    "name": "Pixel",
    "elo": 1100,
    "category": "Creators",
    "icon": "👾",
    "color": "#526b89",
    "tag": "Looks for active knight moves",
    "style": "attack",
    "delay": 580,
    "lines": {
      "intro": "Loading a new board.",
      "move": "That was an interesting build.",
      "capture": "Achievement unlocked!",
      "lose": "Time for a new level.",
      "win": "That was an interesting build. Well played!",
      "draw": "A balanced finish. Time for a new level."
    }
  },
  {
    "id": "canvas",
    "name": "Canvas",
    "elo": 700,
    "category": "Creators",
    "icon": "🎨",
    "color": "#9c625f",
    "tag": "Starts on the flanks",
    "style": "center",
    "delay": 850,
    "lines": {
      "intro": "Let's paint a position.",
      "move": "A new color for the board.",
      "capture": "A bold brushstroke.",
      "lose": "A masterpiece in progress.",
      "win": "A new color for the board. Well played!",
      "draw": "A balanced finish. A masterpiece in progress."
    }
  },
  {
    "id": "regent",
    "name": "Regent",
    "elo": 2000,
    "category": "Top Players",
    "icon": "👑",
    "color": "#947243",
    "tag": "Values a safe king and sound trades",
    "style": "best",
    "delay": 1050,
    "lines": {
      "intro": "A calm mind sees far.",
      "move": "The position demands precision.",
      "capture": "A calculated exchange.",
      "lose": "Well contested.",
      "win": "The position demands precision. Well played!",
      "draw": "A balanced finish. Well contested."
    }
  },
  {
    "id": "mf-bot",
    "name": "MF Bot",
    "elo": 100,
    "category": "Personalities",
    "icon": "🏀",
    "color": "#8c5745",
    "tag": "The rook enthusiast",
    "style": "random",
    "delay": 740,
    "lines": {
      "intro": "MF Bot is on the court.",
      "move": "That's a questionable play.",
      "capture": "That's a rebound!",
      "lose": "We go next.",
      "win": "That's game.",
      "draw": "Overtime next time."
    }
  },
  {
    "id": "ziathegoat",
    "name": "ZiaTheGoat",
    "elo": -20,
    "category": "Personalities",
    "icon": "🍗",
    "color": "#a74934",
    "tag": "Opening first, chaos later",
    "style": "worst",
    "delay": 690,
    "lines": {
      "intro": "Ready for my opening.",
      "move": "Trust the process.",
      "capture": "A surprising development.",
      "lose": "That was part of the plan.",
      "win": "Unexpected victory.",
      "draw": "A draw is a win in spirit."
    }
  },
  {
    "id": "mythic",
    "name": "Mythic",
    "elo": 3000,
    "category": "Personalities",
    "icon": "🍗",
    "color": "#a74934",
    "tag": "Alien Gambit specialist",
    "style": "best",
    "delay": 690,
    "lines": {
      "intro": "Let's see if the Alien Gambit is on.",
      "move": "I'm looking one move deeper.",
      "capture": "I'll take that trade.",
      "lose": "You found the move I missed.",
      "win": "That was a spicy finish.",
      "draw": "We'll call it even.",
      "rook": "Oo ah ah he sac the queen ah ah he sac the queen"
    }
  },
  {
    "id": "prism",
    "name": "Prism",
    "elo": 1250,
    "category": "Visualization",
    "icon": "🔮",
    "color": "#6b548b",
    "tag": "Favors the bishop pair",
    "style": "center",
    "delay": 850,
    "lines": {
      "intro": "See the patterns on the board.",
      "move": "A new shape is forming.",
      "capture": "The pattern is clear.",
      "lose": "A different perspective wins.",
      "win": "A new shape is forming. Well played!",
      "draw": "A balanced finish. A different perspective wins."
    }
  },
  {
    "id": "rook-engine",
    "name": "Rook Engine",
    "elo": 2300,
    "category": "Engine",
    "icon": "⚙️",
    "color": "#4c646a",
    "tag": "Calculates forcing lines",
    "style": "best",
    "delay": 550,
    "lines": {
      "intro": "Search initialized.",
      "move": "Position evaluated.",
      "capture": "Material balance updated.",
      "lose": "Search complete.",
      "win": "Position evaluated. Well played!",
      "draw": "A balanced finish. Search complete."
    }
  },
  {
    "id": "vector",
    "name": "Vector",
    "elo": 1700,
    "category": "Engine",
    "icon": "🤖",
    "color": "#52647e",
    "tag": "Tactical search",
    "style": "capture",
    "delay": 650,
    "lines": {
      "intro": "Systems ready.",
      "move": "Analyzing candidate moves.",
      "capture": "Capture processed.",
      "lose": "Session complete.",
      "win": "Analyzing candidate moves. Well played!",
      "draw": "A balanced finish. Session complete."
    }
  },
{
  "id": "gxldennnn",
  "name": "Gxldennnn",
  "elo": 500,
  "category": "Personalities",
  "color": "#777b7d",
  "tag": "Tactical ideas, occasional big mistakes",
  "style": "tactical-blunders",
  "delay": 850,
  "lines": {
    "intro": "I can see the next moves already.",
    "move": "I see a line here.",
    "capture": "That was part of the plan.",
    "win": "mate, mate, mate...",
    "lose": "I missed that one.",
    "draw": "So close to mate."
  }
},
{
  "id": "sonneti-larper",
  "name": "SonnetiLarper",
  "elo": 234,
  "category": "Personalities",
  "color": "#303030",
  "tag": "Unpredictable gambit enthusiast",
  "style": "random",
  "delay": 760,
  "lines": {
    "intro": "Time for a legacy game.",
    "move": "It's all part of the gambit.",
    "capture": "The gambit is working.",
    "win": "My gabit my legacy",
    "lose": "We go again.",
    "draw": "A legacy performance."
  }
}
];
export const getBot=id=>BOTS.find(bot=>bot.id===id)||BOTS[0];
export function botLine(bot,event,move,advantage=0,random=Math.random){
  const ahead=event==='win'||((event==='move'||event==='capture')&&advantage>=180);
  if(ahead&&bot.id==='gxldennnn')return 'mate, mate, mate...';
  if(ahead&&bot.id==='sonneti-larper')return random()<.5?'Oh my gosh thats alien gambit':'My gabit my legacy';
  if(bot.id==='mf-bot'&&move?.piece==='r')return 'Sacrifice the ROOK';
  if(bot.id==='duckymon'){
    const variations={
      move:[bot.lines.move,'No need to rush, quack.','That square looks comfy, quack.','We’re just vibing, quack.'],
      capture:[bot.lines.capture,'Oops, that one wandered into my pond, quack.','A little trade, quack. All good.']
    };
    const pool=variations[event];
    if(pool)return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
  }
  const line=bot.lines[event]||bot.lines.move;
  if(bot.id==='ziathegoat')return 'HarrisLarpity '+line;
  if(bot.id==='mythic')return 'Brilliant! '+line;
  return line;
}
// Per-match targets, not shared across games. Two intentional tactical errors
// are attempted when suitable legal alternatives exist; short games may end first.
export function createBotSession(random=Math.random){
  return {turns:0,blunders:0,opening:null,bookClosed:false,targets:[5+Math.floor(random()*5),13+Math.floor(random()*8)]};
}
