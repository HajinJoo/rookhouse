import {clockElapsed,recordMoveTime,humanMoveTimes,formatMoveTime,moveTimeWidth} from './move-times.js';
import {reviewGrades,gradeInfo,reviewSummary,reviewTrend,reviewMoveAt} from './review-summary.js';
import {archiveRoute,privatePath,matchReviewPath,readPractice,writePractice,practiceRecords,replayChess,variantReplay,readReviewCache,writeReviewCache} from './match-archive.js';
import {evaluationBar} from './evaluation-bar.js';
import {reviewMovePairs,reviewMoveIndex,reviewNotation,reviewPiecePaths} from './review-moves.js';
import {coachTopics,legalLine,coachPracticeMove} from './coach.js';
import {coachProfiles,coachProfile,coachVoice,coachChoiceKey} from './coach-personalities.js';
import {localTypes,localTimes,newLocalSetup,localPlayers,localMatchSettings,localPieceAngle} from './local-play.js';
import {leaderboardEntries} from './leaderboard.js';
import {historyOrders,normalizeHistoryOrder,gameDate,sortHistory} from './game-history.js';
import {previewQueue,MAX_PREMOVES,PREMOVE_MS,knightElbow,isLegalReply} from './premoves.js';
import { Chess } from 'chess.js';
import { ranked, evaluate } from './engine.js';
import {stockfishPosition,stockfishReview,preferredReviewFlavor,sanLine,SF_FULL,SF_LITE} from './stockfish.js';
import { challenges as puzzles, challengeCategories, challengeDifficulties } from './challenges.js';
import { BOTS, BOT_CATEGORIES, getBot, botLine, createBotSession } from './bots.js';
import { botArtwork } from './bot-art.js';
import { analyzeBot } from './bot-search.js';
import { selectCandidate } from './bot-profiles.js';
import { thinkTime, ponderDecision, usePlan } from './bot-timing.js';
import { openingProfile, openingMove } from './bot-openings.js';
import { VARIANTS, variantById, normalizeVariant, modeOutcome, checkCount, laserTargetError } from './variants.js';
import { tournamentSizes, tournamentBracketSize, tournamentStandings } from './tournament.js';
import { customModes, newCustomGame, legalMoves as customLegal, checked as customChecked, botMove as customBotMove, variantBotScore } from './custom-variants.js';
import { seatCount, boardSeat, roomTeam, newVariantRoom, startVariantRoom, remaining as variantRemaining, roomMove, roomResign, tickVariantRoom } from './variant-rooms.js';
import { angledSets, angledBoards, angledMarkup, isoCenter, isoSquareAt, isoDiamond, ISO_W, ISO_H } from './angled-board.js';
import { renderMarkup } from './render-markup.js';
import { playBoardCue, prepareBoardEffect, unlockBoardAudio, rememberDragLanding } from './board-feedback.js';
import {mateMarkup} from './checkmate.js';
import { installPieceDrag, setSelectionOrigin, flashInvalidDrop } from './board-interaction.js';
import { DEFAULT_PIECES, DEFAULT_BOARD, pieceSets, boardThemes, appearancePresets, pieceAsset, boardAsset, niceName, normalizePieces, normalizeBoard } from './appearance.js';
import { findFriendMatches } from './friend-search.js';
import { LEARNING_UNITS, learningPath, checkpointIndices, variationCount } from './learning-path.js';
import { LESSONS, getLesson, lessonPosition, nextLessonMove, commonLessonPrefix, predictionPoints, describeExplorationMove } from './lessons.js';
import './style.css';
import './checkmate.css';
import './club.css';
import './predictions.css';
import './flair.css';
import './coach.css';
import './evaluation-bar.css';
import './review-moves.css';
import {flairSettings,applyFlair,dockMotion,entrance,entranceActive} from './flair.js';
import {matchStyle} from './match-style.js';
import {captureArt} from './board-feedback.js';

/* ROOKHOUSE • Original interface, inspired by modern chess-club dashboards. */
const app = document.querySelector('#app');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const slug = value => String(value || '').trim().toLowerCase();
const pieceLabels={k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const pieceSrc=(piece,set=prefs.pieces)=>pieceAsset(piece,set);
const boardSrc=(name=prefs.board)=>boardAsset(name);
const boardAttr=(name=prefs.board)=>`style="--board-image:url('${boardSrc(name)}')"`;
const pieceHTML=(piece,options={})=>{const {square='',extraClass='',set}=options;return `<img class="piece ${piece.color} ${extraClass}" ${square?`data-piece=\"${square}\"`:''} src="${pieceSrc(piece,set||prefs.pieces)}" alt="${piece.color==='w'?'White':'Black'} ${pieceLabels[piece.type]}" draggable="false">`;};
const variants=boardThemes;
const colorNames=Object.fromEntries(boardThemes.map(id=>[id,niceName(id)]));
const defaultPrefs = {dock:'left',lift:'classic',focusGlowTransparency:0,focusGlowRadius:7,pulseGlowTransparency:0,pulseGlowRadius:7,glow:'single',capture:'classic',intro:'slide',premoves:true,minutes:10,increment:0,color:'random',rated:true,board:DEFAULT_BOARD,pieces:DEFAULT_PIECES,background:'standard',showCoords:true,lastMove:true,legalMoves:true,flipBoard:false,animations:true,animationStyle:'spring',sound:true,celebration:'confetti',reduceFlash:false,moveMode:'both',angled:false,angledSet:'deco',angledBoard:'wood-wood'};
function loadPrefs(){try{return {...defaultPrefs,...JSON.parse(localStorage.getItem('rook-preferences')||'{}')}}catch{return {...defaultPrefs}}}
let prefs = loadPrefs();
if(localStorage.getItem('rook-theme'))prefs.board=localStorage.getItem('rook-theme');
prefs.board=normalizeBoard(prefs.board);
prefs.pieces=normalizePieces(prefs.pieces);
if(localStorage.getItem('rook-motion')==='off')prefs.animations=false;
const savePrefs = () => {localStorage.setItem('rook-preferences',JSON.stringify(prefs));localStorage.setItem('rook-theme',prefs.board);localStorage.setItem('rook-motion',prefs.animations?'on':'off');};
const draftAppearance=()=>Object.fromEntries(['board','pieces','background','lift','glow','glow0','glow1','glow2','focusGlowTransparency','focusGlowRadius','pulseGlowTransparency','pulseGlowRadius','capture','intro'].map(k=>[k,prefs[k]]));
let appearanceDraft=draftAppearance();
const currentAppearance=()=>appearanceDraft;

const iconPaths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 play:'<path d="m5 19 4-4-3-3 6-6 6 6-3 3 4 4H5Z"/><path d="M7 22h10"/>',
 puzzle:'<path d="M8 3h8v5h3v4h-3v8H8v-8H5V8h3V3z"/><path d="M11 3v4"/>',
 learn:'<path d="M3 6 12 2l9 4-9 4-9-4Z"/><path d="M7 9v6c3 3 7 3 10 0V9"/>',
 robot:'<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M12 3v4M9 3h6"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M9 18h6"/>',
 friend:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 11h5M19.5 8.5v5"/>',
 friends:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M19 20v-2a5 5 0 0 0-3-4.6"/>',
 sort:'<path d="M4 7h12M4 12h9M4 17h6m9-12v14m-3-3 3 3 3-3"/>',
 history:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 chart:'<path d="M3 19V4M3 19h18M6 15l5-5 4 3 6-8"/>',
 profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 settings:'<path d="M10 2h4l.7 2.2 2 .9 2.1-1 2.5 3-1.3 2 .5 2.1 2 1v4l-2 1-.5 2 1.3 2-2.5 3-2.1-1-2 .9L14 26h-4l-.7-2.2-2-.9-2.1 1-2.5-3 1.3-2-.5-2.1-2-1v-4l2-1 .5-2-1.3-2 2.5-3 2.1 1 2-.9z" transform="translate(1 -2) scale(.9)"/><circle cx="12" cy="12" r="3"/>',
 arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 flip:'<path d="M4 7h15l-4-4M20 17H5l4 4"/>',
 check:'<path d="M5 13l5 5L20 7"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/>',
 medal:'<circle cx="12" cy="15" r="6"/><path d="m8 2 2 7m6-7-2 7"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10"/><path d="M10 21h4"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
 trophy:'<path d="M6 3h12v5a6 6 0 0 1-12 0V3Zm0 2H2v3a4 4 0 0 0 5 4m11-7h4v3a4 4 0 0 1-5 4M12 14v6m-5 1h10"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 shield:'<path d="M12 3 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6Z"/><path d="m8 12 3 3 5-6"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-12h-7V2Z"/>',
 sparkle:'<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z"/>',
 volume:'<path d="M5 9H2v6h3l5 4V5L5 9ZM15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
 logout:'<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m4-4 4-4-4-4m-8 4h12"/>',
 lock:'<rect x="5" y="11" width="14" height="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 game:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
 users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M17 6a3 3 0 0 1 0 6M19 20v-2a6 6 0 0 0-3-4.6"/>'
};
const ico=(name,size=18)=>`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.game}</svg>`;
const go=(page,label,extra='')=>`<button type="button" class="${extra}" data-page="${page}">${label}</button>`;
const click=(action,label,extra='')=>`<button type="button" class="${extra}" data-do="${action}">${label}</button>`;
const pill=(text,extra='')=>`<span class="pill ${extra}">${text}</span>`;
const current=()=>state?.games?.find(g=>g.id===gameId);
const getMe=()=>state?.me;

// Actionable challenge notifications live outside #app so game or settings redraws
// cannot interrupt their entrance animation, buttons or focus. Supabase is the source
// of truth: a dismissed notification remains available in the bell and challenge list.
const invitationRoot=document.createElement('div');
invitationRoot.id='rookhouse-invitation-notifications';
invitationRoot.setAttribute('aria-live','polite');
document.body.appendChild(invitationRoot);
let invitationCenterOpen=false, invitationOwner='', invitationSignature='';
let hiddenInvitationIds=new Set();
const invitationExpires=new Map();
const invitationToastDurationMs=10000;
const invitationExitDurationMs=320;
let invitationTimer=null;
let friendRequestBusy=false,friendRequestEpoch=0,drawBusy=false,drawEpoch=0;
let localDrawOffer=null;
const incomingInvitations=()=>{
  const username=getMe()?.name;
  return username?[...(state?.friendRequests||[]).filter(r=>r.to===username).map(r=>({...r,friendRequest:true})),...(state?.challenges||[]).filter(ch=>ch.to===username),...(state?.variantRooms||[]).filter(r=>r.status==='lobby'&&!r.accepted.includes(username)).map(r=>({id:r.id,from:r.host,to:username,variant:r.variant,minutes:r.minutes,increment:r.increment,rated:false,createdAt:r.createdAt,custom:true}))].filter(ch=>/^[a-f0-9]{24}$/.test(ch.id)).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)):[];
};
function refreshInvitationNotifications(){
  const username=getMe()?.name||'';
  if(username!==invitationOwner){
    invitationOwner=username;
    hiddenInvitationIds.clear();
    invitationCenterOpen=false;
    invitationSignature='';
    invitationExpires.clear();
  }
  clearTimeout(invitationTimer);
  invitationTimer=null;
  const incoming=incomingInvitations();
  const now=Date.now();
  const liveIds=new Set(incoming.map(ch=>ch.id));
  for(const id of hiddenInvitationIds)if(!liveIds.has(id))hiddenInvitationIds.delete(id);
  for(const id of invitationExpires.keys())if(!liveIds.has(id))invitationExpires.delete(id);
  for(const invite of incoming){
    if(!invitationExpires.has(invite.id))invitationExpires.set(invite.id,now+invitationToastDurationMs);
  }
  const boundaries=[...invitationExpires.values()].flatMap(expires=>[expires,expires+invitationExitDurationMs]).filter(t=>t>now+2);
  if(boundaries.length)invitationTimer=setTimeout(refreshInvitationNotifications,Math.max(16,Math.min(...boundaries)-now+6));
  const bell=app.querySelector('[data-do="toggleNotifications"]');
  if(bell){
    bell.setAttribute('aria-label',`${incoming.length} pending ${incoming.length===1?'notification':'notifications'}. Open notifications`);
    bell.setAttribute('aria-expanded',String(invitationCenterOpen));
    bell.classList.toggle('has-invites',incoming.length>0);
    const badge=bell.querySelector('.invite-badge');
    if(badge){badge.textContent=String(incoming.length>9?'9+':incoming.length);badge.hidden=incoming.length===0;}
  }
  // Never interrupt typing or a live chessboard; this root is independently updated.
  // A toast is shown for ten seconds, then slides off the screen.
  // The bell retains all outstanding challenges until accepted or declined.
  const visible=(invitationCenterOpen?incoming:incoming.filter(ch=>!hiddenInvitationIds.has(ch.id)&&now<(invitationExpires.get(ch.id)||0)+invitationExitDurationMs)).slice(0,invitationCenterOpen?12:2);
  const signature=JSON.stringify([username,invitationCenterOpen,incoming.map(ch=>[ch.id,ch.minutes,ch.increment,ch.rated,ch.from,ch.friendRequest]),friendRequestBusy,visible.map(ch=>[ch.id,!invitationCenterOpen&&now>=(invitationExpires.get(ch.id)||0)])]);
  if(signature===invitationSignature)return;
  invitationSignature=signature;
  if(!username||(!invitationCenterOpen&&!visible.length)){renderMarkup(invitationRoot,'');return;}
  const card=ch=>`<article class="invite-alert ${!invitationCenterOpen&&now>=(invitationExpires.get(ch.id)||0)?'invite-leaving':''}" data-invitation-id="${ch.id}"><div class="invite-alert-top"><div class="invite-avatar">${esc((ch.from||'?').slice(0,1).toUpperCase())}</div><div class="invite-alert-heading"><span>${ch.friendRequest?'FRIEND REQUEST':'GAME INVITATION'}</span><strong>${esc(ch.from)} ${ch.friendRequest?'sent a friend request':'challenged you!'}</strong></div><button class="invite-close" type="button" data-invite-hide="${ch.id}" aria-label="Hide invitation from ${esc(ch.from)}">${ico('close',17)}</button></div>${ch.friendRequest?'':`<div class="invite-alert-details"><span>${ico('clock',15)} ${esc(timeName(ch.minutes,ch.increment))}</span><span>${ch.custom?esc(variantName(ch.variant))+' · Casual':ch.variant==='laser'?'⚡ Laser Chess · Casual':ch.rated?'Rated game':'Casual game'}</span></div>`}<div class="invite-alert-actions"><button class="primary" ${ch.friendRequest&&friendRequestBusy?'disabled':''} data-invite-accept="${ch.id}" type="button">${ico('check',16)} Accept</button><button class="subdued-btn" ${ch.friendRequest&&friendRequestBusy?'disabled':''} data-invite-decline="${ch.id}" type="button">Decline</button></div></article>`;
  renderMarkup(invitationRoot,`<aside class="invite-stack ${invitationCenterOpen?'invite-center-open':''}" role="region" aria-label="Notifications">${invitationCenterOpen?`<div class="invite-center-header"><strong>${ico('bell',18)} Notifications <span>${incoming.length}</span></strong><button type="button" class="invite-close" data-invite-toggle="true" aria-label="Close notifications">${ico('close',17)}</button></div>`:''}${visible.length?visible.map(card).join(''):(invitationCenterOpen?`<div class="invite-empty">${ico('check',24)}<strong>All caught up</strong><small>No pending notifications.</small></div>`:'')}${!invitationCenterOpen&&incoming.length>visible.length?`<button class="invite-more" type="button" data-invite-toggle="true">View all ${incoming.length} notifications ${ico('arrow',14)}</button>`:''}</aside>`);
}
invitationRoot.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  const data=button.dataset;
  if(data.inviteToggle){invitationCenterOpen=!invitationCenterOpen;refreshInvitationNotifications();return;}
  if(data.inviteHide){hiddenInvitationIds.add(data.inviteHide);if(invitationCenterOpen)invitationCenterOpen=false;refreshInvitationNotifications();return;}
  const id=data.inviteAccept||data.inviteDecline;
  if(!id||!incomingInvitations().some(ch=>ch.id===id))return;
  // Close the notification drawer when taking an action, so it never covers the game.
  invitationCenterOpen=false;
  button.disabled=true;
  try{const invite=incomingInvitations().find(ch=>ch.id===id);if(invite?.friendRequest){await runFriendRequest(data.inviteAccept?'friend_accept':'friend_decline',{friendRequest:id});}else if(invite?.custom){if(data.inviteAccept){openCustomRoom(id);await customRequest('accept',{id});}else await customRequest('decline',{id});}else await action(data.inviteAccept?'accept':'decline',{challenge:id});}
  finally{button.disabled=false;refreshInvitationNotifications();}
});

let token=localStorage.getItem('rook-token'),state=null,gameId=null,mode='local',c=new Chess(),selected=null,flip=false,notice='',busy=false;
let localSetup=newLocalSetup(),localMatch=null;
let practice=null,pendingArchive=null,archiveMessage='',variantReview=null;
let playPane='hub',chosenVariant='standard',localVariant='standard',variantDetail='threecheck',variantFilter='',tournamentId=null,tournamentSize=2,tournamentFriends=new Set(),tournamentBusy=false,friendMode='friend';
let customChoice='960',customMode='local',customRoomId=null,customLocal=null,customBusy=false,customMinutes=10,customIncrement=0,customSelection=null,customPromotion=null,customInvites=new Set(),customCelebrated=null;
const customPreviews=new Map();
let laserChoice=false, botLaserEffect=null, laserTargeting=false;
let botLaser=null, botLaserPly=0;
const laserGame=()=>mode==='online'?current()?.variant==='laser':mode==='bot'&&botLaser!==null;
const activeVariant=()=>laserGame()?'laser':mode==='online'?normalizeVariant(current()?.variant):localVariant;
const fixedLegacyThemes={laser:{board:'rosewood',pieces:DEFAULT_PIECES},threecheck:{board:'sky',pieces:DEFAULT_PIECES},hill:{board:'nightfern',pieces:DEFAULT_PIECES}};
function fixedLegacyTheme(){const id=page==='variants'?variantDetail:page==='game'||page==='review'?activeVariant():['play','online','local','bots'].includes(page)?chosenVariant:'standard';return fixedLegacyThemes[id];}
const variantName=id=>variantById(id)?.name||'Standard chess';
function selectGameVariant(id){chosenVariant=normalizeVariant(id);laserChoice=chosenVariant==='laser';showVariants=false;}
const laserState=()=>mode==='online'?current()?.laser:botLaser;
function laserOwn(){const side=playerColor();return side&&laserGame()?laserState()?.[side]:null;}
function trackBotLaserPawn(played){
  if(!botLaser)return;
  const own=botLaser[played.color],enemy=botLaser[played.color==='w'?'b':'w'];
  const captureSquare=played.flags.includes('e')?played.to[0]+played.from[1]:played.to;
  if(played.captured&&enemy.first===captureSquare){enemy.first=null;enemy.active=false;}
  if(own.first===played.from){
    own.first=played.promotion?null:played.to;
    if(played.promotion)own.active=false;
  }else if(played.piece==='p'&&!own.seen){own.first=played.to;own.seen=true;}
}
function botLaserPosition(position,from,target,color){
  const pawn=position.get(from),victim=position.get(target);
  if(!pawn||pawn.type!=='p'||pawn.color!==color||position.turn()!==color)throw Error('Your laser pawn is unavailable.');
  const targetError=laserTargetError(victim,color);
  if(targetError)throw Error(targetError);
  const next=new Chess(position.fen());
  next.remove(target);
  if(next.isCheck())throw Error('Your king would still be in check.');
  const parts=next.fen().split(' ');
  parts[1]=color==='w'?'b':'w';parts[3]='-';parts[4]='0';
  if(color==='b')parts[5]=String(Number(parts[5])+1);
  return new Chess(parts.join(' '));
}
function fireBotLaser(target){
  if(mode!=='bot'||!laserReady()||!laserOwn()?.active)return;
  const color=playerColor(),own=laserOwn(),side=color==='w'?'white':'black';
  try{
    const victim=c.get(target),next=botLaserPosition(c,own.first,target,color);
    const now=Date.now(),elapsed=botLaserPly?now-clock.updated:0;
    if(clock[side+'Ms']<=elapsed){localResult=color==='w'?'black':'white';render();return;}
    const enemy=botLaser[color==='w'?'b':'w'];
    if(enemy.first===target){enemy.first=null;enemy.active=false;}
    clock[side+'Ms']=Math.max(0,clock[side+'Ms']-elapsed)+clock.increment*1000;
    clock.updated=now;localCaptured.push({color,captured:victim.type});c=next;if(practice?.kind==='chess')practice.moves.push('⚡'+own.first+'x'+target);botLaserPly++;selected=null;laserTargeting=false;queue=[];
    botLaserEffect={id:newWatchId(),ply:botLaserPly,kind:'fire',from:own.first,to:target,color,victim:victim.type,victimColor:victim.color};
    addBotSpeech('capture');render();scheduleBot();
  }catch(error){notice=error.message;render();}
}
function laserReady(){return page==='game'&&!result()&&!busy&&laserGame()&&playerColor()===c.turn();}
function laserPawnAt(sq){return laserGame()&&page==='game'&&['w','b'].some(side=>laserState()?.[side]?.active&&laserState()[side].first===sq);}
async function activateLaser(){
  if(page!=='game'||result()||analysis)return;
  if(!laserGame()&&mode==='bot'&&localVariant==='standard'){
    if(busy||playerColor()!==c.turn()){notice='Wait for your turn, then hold Ctrl and press comma (,).';render();return;}
    const moves=c.history({verbose:true});
    botLaser={w:{first:null,seen:false,active:false},b:{first:null,seen:false,active:false}};
    for(const move of moves)trackBotLaserPawn(move);
    const own=botLaser[playerColor()];
    if(!own.first){botLaser=null;notice=own.seen?'Your first moved pawn has already been captured or promoted.':'Move a pawn first, then hold Ctrl and press comma (,).';render();return;}
    botLaserPly=moves.length;queue=[];
    notice='Laser Chess enabled for this bot match.';
  }
  if(!laserGame()){notice='Choose Laser Chess before starting an online match.';render();return;}
  if(!laserReady()){notice='Laser Chess: wait for your turn.';render();return;}
  const own=laserOwn();
  if(!own?.first){notice=own?.seen?'Your first moved pawn has already been captured or promoted.':'Move your first pawn before activating.';render();return;}
  if(own.active){laserTargeting=!laserTargeting;selected=laserTargeting?own.first:null;render();return;}
  if(mode==='bot'){
    const pawn=c.get(own.first);
    if(!pawn||pawn.type!=='p'||pawn.color!==playerColor()){notice='Your first moved pawn is no longer available.';render();return;}
    own.active=true;selected=own.first;laserTargeting=true;botLaserEffect={id:newWatchId(),ply:botLaserPly,kind:'transform',from:own.first,color:playerColor()};render();return;
  }
  busy=true;try{await action('laser_transform',{game:gameId});}finally{busy=false;render();}
}
function laserControls(){
  if(!laserGame())return '';
  const own=laserOwn(),enabled=laserReady()&&!!own?.first;
  return `<div class="laser-controls"><div><span class="laser-mode-tag">⚡ LASER CHESS · CASUAL</span><strong>${own?.active?'Laser pawn active':own?.first?'Your first pawn is ready':own?.seen?'First pawn captured or promoted':'Move a pawn to unlock the ability'}</strong><small>${own?.active?'Select your transformed pawn, then an opposing piece. Kings and rooks are immune.':'Hold Ctrl and press the comma (,) key on your turn to transform your first moved pawn.'}</small></div>${own?`<button type="button" class="laser-power-button" data-do="activateLaser" ${enabled?'':'disabled'}>${own.active?(laserTargeting?'Cancel aim':'⚡ Aim laser'):'⚡ Transform pawn'}</button>`:''}</div>`;
}
function playLaserEffect(effect,board,flipped){
  if(!board)return;
  const reduced=!prefs.animations||prefs.reduceFlash||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const a=squareCenter(effect.from,flipped,board),b=squareCenter(effect.to,flipped,board);
  if(!a)return;
  if(effect.kind==='transform'){
    const piece=board.querySelector(`[data-piece="${effect.from}"]`);
    if(piece&&!reduced)piece.animate([{transform:'scale(.65)',filter:'brightness(1.6)'},{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:480,easing:'cubic-bezier(.2,.8,.3,1)'});
    return;
  }
  if(!b||reduced)return;
  document.querySelector('#laser-fx')?.remove();
  const rect=board.getBoundingClientRect(),layer=document.createElement('div');
  layer.id='laser-fx';layer.className='laser-fx';layer.setAttribute('aria-hidden','true');
  Object.assign(layer.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  const eyeY=a.y-9, victim=effect.victim, victimColor=effect.victimColor;
  const lines=[a.x-9,a.x+9].map(x=>`<g class="laser-ray"><path d="M${x} ${eyeY}L${b.x} ${b.y}" stroke="#ff2e4d" stroke-width="12" opacity=".38"/><path d="M${x} ${eyeY}L${b.x} ${b.y}" stroke="#ff4a54" stroke-width="5"/><path d="M${x} ${eyeY}L${b.x} ${b.y}" stroke="#fff0c9" stroke-width="2.4"/></g>`).join('');
  layer.innerHTML=`<svg viewBox="0 0 800 800" aria-hidden="true">${lines}<circle class="laser-impact" cx="${b.x}" cy="${b.y}" r="36" fill="none" stroke="#ffba62" stroke-width="5"/>${Array.from({length:12},(_,i)=>`<circle class="laser-ember" cx="${b.x}" cy="${b.y}" r="${i%3+2}" fill="${i%2?'#ff6b35':'#ffdc83'}" style="--dx:${Math.cos(i*Math.PI/6)*64}px;--dy:${Math.sin(i*Math.PI/6)*64}px"/>`).join('')}</svg>${['p','n','b','r','q'].includes(victim)&&['w','b'].includes(victimColor)?`<img class="laser-victim" src="${pieceSrc({type:victim,color:victimColor},fixedLegacyThemes.laser.pieces)}" alt="" style="left:${b.x/8}%;top:${b.y/8}%">`:''}`;
  document.body.append(layer);
  board.closest('.board-shell')?.animate([{transform:'translate(0,0)'},{transform:'translate(2px,-1px)'},{transform:'translate(-2px,1px)'},{transform:'translate(1px,1px)'},{transform:'translate(-2px,-1px)'},{transform:'translate(0,0)'}],{duration:360});
  setTimeout(()=>layer.remove(),740);
}
let page='home',renderedPage='',gameTab='new',profileTab='overview',settingsSection='board',appearanceTab='boards',timeExpanded=true,advancedTimeExpanded=false,showVariants=false;
let selectedBotId='sprout',activeBot=getBot('sprout'),botMessages=[],botOutcomeAnnounced=false,botChatId=0,botSession=null;
const openBotCategories=new Set(['New to Chess','Personalities']);
let watchSession=null,watchBusy=false,watchRoomId=null,watchFlip=false,watchDisabledKey=null,watchStatus='';
let localCaptured=[],laserCaptureCache={key:null,moves:[]};
let botSide='b',botTimer=null,analysis=null,reviewIndex=-1,authName='',authPassword='',targetDraft='',friendSearch='',promotionMoves=null;
let clock={whiteMs:600000,blackMs:600000,updated:Date.now(),increment:0},localResult=null;
// A result is handled once per game; a late async review is ignored after a reset.
let matchSerial=0,gameEndRun=0;
let sfReviewJob=null;
let gameEndUI={key:null,dismissed:false,expanded:false,progress:0,phase:'idle',summary:null,celebrationPlayed:false};
const resetGameEnd=()=>{cancelStockfishReview();localDrawOffer=null;gameEndRun++;matchSerial++;gameEndUI={key:null,dismissed:false,expanded:false,progress:0,phase:'idle',summary:null,celebrationPlayed:false};};
let puzzleIndex=0,puzzle=null,puzzleNotice='',puzzleSolved=false;
let challengeMode='practice',challengeCategory='all',challengeDifficulty='all',challengeOrder=[],challengeCursor=0;
let challengeScore=0,challengeMisses=0,challengeStreak=0,challengeEnded=false,challengeExpiresAt=0,challengeSessionId=0;
let puzzleHintUsed=false,puzzleMistake=false,challengeDailyDate='';
const challengeKey='rookhouse-challenge-progress-v1';
function loadChallengeStats(){try{const v=JSON.parse(localStorage.getItem(challengeKey)||'{}');return {solved:Array.isArray(v.solved)?v.solved:[],totalSolved:Number(v.totalSolved)||0,bestRush:Number(v.bestRush)||0,bestSurvival:Number(v.bestSurvival)||0,lastDaily:String(v.lastDaily||'')};}catch{return {solved:[],totalSolved:0,bestRush:0,bestSurvival:0,lastDaily:''};}}
let challengeStats=loadChallengeStats();
function saveChallengeStats(){try{localStorage.setItem(challengeKey,JSON.stringify(challengeStats));}catch{}}
let boardPresentations=new Map();
function unlockSound(){if(prefs.sound)unlockBoardAudio();}
app.addEventListener('pointerdown',unlockSound,{passive:true});
app.addEventListener('keydown',unlockSound);
let annotationArrows=[],annotationSquares=new Map(),annotationDrag=null;
const isBoardSquare=s=>/^[a-h][1-8]$/.test(s||'');
let drawing=false,ink='yellow',queue=[],premoveBusy=false,queueEpoch=0;
const colors={yellow:'#f7bd25',red:'#ee4545',blue:'#428bff',green:'#59ba55'};

function playerColor(){
  if(mode==='bot')return botSide==='w'?'b':'w';
  if(mode==='online'){
    const g=current(),me=currentUserName();
    return me&&g?.white===me?'w':me&&g?.black===me?'b':null;
  }
  return null;
}
function premoveAllowed(){
  const side=playerColor();
  return prefs.premoves&&page==='game'&&!laserGame()&&!result()&&!analysis&&!busy&&side!==null&&side!==c.turn();
}
function queuePreview(){
  return queue.length&&premoveAllowed()?previewQueue(c,playerColor(),queue):null;
}
function visiblePiece(s){
  const board=queuePreview();
  return board?board.get(s):c.get(s);
}
function queueMove(from,to){
  if(!premoveAllowed())return;
  if(queue.length>=MAX_PREMOVES){notice='Five premoves queued.';selected=null;render();return;}
  const next=previewQueue(c,playerColor(),[...queue,{from,to}]);
  selected=null;
  if(!next){notice='That piece can’t move there.';render();return;}
  queue=next.moves;
  updateQueue();
}
function cancelQueue(){
  selected=null;queue=[];updateQueue();
}
function updateQueue(){
  if(mode==='online'&&gameId)sendQueue(gameId,c.history().length,queue);
  render();
}

// Serialize edits so a slow reply cannot restore a canceled queue.
let queueWrites=Promise.resolve();
function sendQueue(game,ply,steps){
  const epoch=++queueEpoch,session=token;
  premoveBusy=true;
  queueWrites=queueWrites.then(async()=>{
    if(session!==token)return;
    try{
      const response=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action:'premove',token:session,game,ply,steps})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'Queue update failed.');
      if(epoch!==queueEpoch||session!==token||game!==gameId||mode!=='online')return;
      const latest=data.games.find(g=>g.id===game);
      if(!latest||latest.moves.length<(current()?.moves.length||0)||current()?.result)return;
      if(state){
        state.games=state.games.map(g=>g.id===game?latest:g);
        state.premoves=data.premoves;
      }
      premoveBusy=false;sync();render();
    }catch(error){
      if(epoch!==queueEpoch||session!==token||game!==gameId||mode!=='online')return;
      queue=[];notice=steps.length?error.message:'Cancellation unconfirmed. Check your connection.';
      premoveBusy=false;render();
      if(!busy)await action('state');
    }finally{if(epoch===queueEpoch)premoveBusy=false;}
  });
}
function syncQueue(game){
  if(mode!=='online'||!playerColor())return;
  if(game.result||!prefs.premoves){queue=[];return;}
  if(premoveBusy)return;
  const entry=state.premoves?.[game.id];
  if(queue.length&&!entry&&c.turn()===playerColor())notice='Premove canceled. Choose another move.';
  queue=entry?.ply===game.moves.length&&c.turn()!==playerColor()?entry.steps:[];
}
function playBotQueue(){
  if(mode!=='bot'||!queue.length||c.turn()!==playerColor()||result())return;
  const [step,...rest]=queue;
  if(!isLegalReply(c,step)){
    queue=[];selected=null;notice='Premove canceled. Choose another move.';render();return;
  }
  queue=rest;
  localMove(step,true);
}
function resetBoardMarkup(){annotationArrows=[];annotationSquares.clear();annotationDrag=null;}

function squareCenter(square,flipped=flip,board=app.querySelector('#main-board')){
  if(!isBoardSquare(square))return null;
  if(board?.dataset.isoBoard)return isoCenter(square,flipped,board.dataset.isoBoard);
  const file=square.charCodeAt(0)-97,rank=Number(square[1]);
  return {x:(flipped?7-file:file)*100+50,y:(flipped?rank-1:8-rank)*100+50};
}
function arrowMarkup(from,to,color){
  const a=squareCenter(from),b=squareCenter(to);
  if(!a||!b||from===to)return '';
  const elbow=knightElbow(from,to),pivot=elbow?squareCenter(elbow):a;
  const dx=b.x-pivot.x,dy=b.y-pivot.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  const k=Math.min(1,len/92),tipX=b.x-ux*7*k,tipY=b.y-uy*7*k;
  const baseX=tipX-ux*38*k,baseY=tipY-uy*38*k,px=-uy*24*k,py=ux*24*k;
  return `<g opacity=".86" fill="${color}">
    <path d="M${a.x},${a.y} ${elbow?'L'+pivot.x+','+pivot.y:''} L${baseX},${baseY}" fill="none" stroke="${color}" stroke-width="${19*k}" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${tipX},${tipY} L${baseX+px},${baseY+py} L${baseX-px},${baseY-py} Z"/>
  </g>`;
}
function renderBoardMarkup(){
  const svg=app.querySelector('#board-annotations');if(!svg)return;
  const angled=svg.closest('[data-iso-board]');
  const items=new Map();
  for(const [s,color] of annotationSquares){
    const p=squareCenter(s);
    items.set(s,angled?`<polygon points="${isoDiamond(p)}" fill="${color}" opacity=".6"/>`:
      `<rect x="${p.x-50}" y="${p.y-50}" width="100" height="100" fill="${color}" opacity=".6"/>`);
  }
  for(const {from,to,color} of annotationArrows)items.set(from+to,arrowMarkup(from,to,color));
  if(annotationDrag&&annotationDrag.to!==annotationDrag.from){
    const {from,to,color}=annotationDrag;items.set('live',arrowMarkup(from,to,color));
  }
  if(page==='review'&&reviewPhase==='guided'&&coachQuestion==='reply'){
    const san=analysis?.[reviewIndex]?.coach?.replySAN?.split(/\s+/).find(t=>t&&!/^\d+\.+$/.test(t));
    if(san){try{const move=getBoardState().move(san);if(move)items.set('coach-reply',arrowMarkup(move.from,move.to,'#efb45a'));}catch{}}
  }
  const animate=motionEnabled();
  for(const node of [...svg.children]){
    if(items.has(node.dataset.mark)||node.dataset.fading)continue;
    node.dataset.fading='1';
    if(animate&&node.dataset.mark!=='live'){
      node.animate([{opacity:1},{opacity:0}],100).finished.then(()=>node.remove(),()=>node.remove());
    }else node.remove();
  }
  for(const [key,html] of items){
    let node=svg.querySelector(`[data-mark="${key}"]:not([data-fading])`);
    if(!node){
      node=document.createElementNS('http://www.w3.org/2000/svg','g');
      node.dataset.mark=key;svg.append(node);
      if(animate&&key!=='live')node.animate([{opacity:.4},{opacity:1}],90);
    }
    if(node.markup!==html){node.innerHTML=html;node.markup=html;}
  }
}
function predictionTools(){
  const icon='<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M4 20h6V5h10m-5-4 5 4-5 5"/></svg>';
  return `<button class="predict-toggle" data-do="drawArrows" aria-label="Draw predictions" title="Draw predictions" aria-pressed="${drawing}">${icon}</button>`;
}
function predictionPalette(){
  return `<div class="prediction-palette" role="group" aria-label="Prediction arrows">
    ${Object.entries(colors).map(([name,color])=>`<button data-ink="${name}" aria-label="${name} arrow" aria-pressed="${ink===name}" style="--ink-color:${color}"></button>`).join('')}
    <button data-do="clearMarks">Clear</button><button class="primary" data-do="drawArrows">Done</button>
  </div>`;
}

function squareAtPointer(event,board){
  const r=board.getBoundingClientRect();if(!r.width||!r.height)return null;
  const x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
  if(x<0||x>=1||y<0||y>=1)return null;
  if(board.dataset.isoBoard)return isoSquareAt(x*ISO_W,y*ISO_H,flip,board.dataset.isoBoard);
  const f=Math.min(7,Math.floor(x*8)),row=Math.min(7,Math.floor(y*8));
  return String.fromCharCode(97+(flip?7-f:f))+(flip?row+1:8-row);
}

const pages={'archive-loading':'Match','variant-review':'Variant review',home:'Home',play:'Play',online:'Online chess',bots:'Play bots',local:'Play locally',variants:'Chess variants','variant-setup':'Variant setup','variant-room':'Variant match',tournaments:'Tournaments',leaderboard:'Leaderboard',game:'Game',waiting:'Game invitation',review:'Game review',analysis:'Analysis',friends:'Friends',spectate:'Spectate bot match',history:'Game history',profile:'Profile',settings:'Settings',puzzles:'Puzzles',learn:'Learn',login:'Sign in',register:'Create account','google-return':'Google sign-in'};
let activeChallengeId=null, roomLoading=false, polling=false, lastRoomError='';
const isRoomId=id=>/^[a-f0-9]{24}$/.test(id||'');
const inviteURL=id=>`${location.origin}/challenge/${id}`;
const matchURL=id=>`${location.origin}/game/${id}`;
let profileUser=null;
const profilePath=name=>'/profile/'+encodeURIComponent(name);
const profileRoute=path=>path.match(/^\/profile\/([a-z0-9_]{3,20})\/?$/i)?.[1].toLowerCase()||null;
const publicPath=page=>page==='puzzles'?'/#/learn/puzzles':`/#/${page}`;
function roomRoute(){
  const path=location.pathname;
  if(path.startsWith('/profile/'))return {page:'profile',user:profileRoute(path)||''};
  const archived=archiveRoute(path);if(archived)return {page:'archive-loading',archive:archived};
  let match=path.match(/^\/game\/([a-f0-9]{24})\/?$/);
  if(match)return {page:'game',id:match[1]};
  match=path.match(/^\/variant\/([a-f0-9]{24})\/?$/);if(match)return {page:'variant-room',id:match[1]};
  match=path.match(/^\/challenge\/([a-f0-9]{24})\/?$/);
  if(match)return {page:'waiting',id:match[1]};
  const hash=location.hash.startsWith('#/')?location.hash.slice(2):'';
  if(hash==='learn/puzzles')return {page:'puzzles',id:null};
  if(hash==='puzzles'){history.replaceState(null,'','/#/learn/puzzles');return {page:'puzzles',id:null};}
  match=hash.match(/^spectate\/([a-f0-9]{24})$/);if(match)return {page:'spectate',id:match[1]};
  match=hash.match(/^variant-room\/([a-f0-9]{24})$/);if(match)return {page:'variant-room',id:match[1]};
  match=hash.match(/^game\/([a-f0-9]{24})$/);
  if(match)return {page:'game',id:match[1]};
  match=hash.match(/^challenge\/([a-f0-9]{24})$/);
  if(match)return {page:'waiting',id:match[1]};
  return {page:pages[hash]?hash:'home',id:null};
}
function linkedGame(){
  if(!activeChallengeId||!getMe())return null;
  const name=getMe().name;
  return state?.linkedGame||(state?.games||[]).find(g=>g.challengeId===activeChallengeId&&[g.white,g.black].includes(name))?.id||null;
}
async function copyRoomLink(kind){
  const url=kind==='game'&&gameId?matchURL(gameId):activeChallengeId?inviteURL(activeChallengeId):null;
  if(!url)return;
  try{await navigator.clipboard.writeText(url);notice='Link copied! Share it with your friend.';}
  catch{window.prompt('Copy this link:',url);notice='Your link is ready to share.';}
  render();
}
function preserveRoomAfterLogin(){
  if(profileRoute(location.pathname)||archiveRoute(location.pathname)||(page==='game'&&mode==='online'&&gameId)||(page==='waiting'&&activeChallengeId)||(page==='variant-room'&&customRoomId)||(page==='spectate'&&watchRoomId))
    sessionStorage.setItem('rook-auth-return',location.pathname+location.hash);
}
function showAcceptedGame(){
  if(page==='waiting'){const id=linkedGame();if(id){openGame(id,{freshInvite:true});return true;}}
  return false;
}

async function api(action,data={}){const requestToken=token,beforeQueue=queueEpoch,epoch=friendRequestEpoch,drawVersion=drawEpoch;const r=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,style:matchStyle(prefs),...data})});const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');if(action==='state'&&requestToken!==token)return j;if(j.token){token=j.token;localStorage.setItem('rook-token',token);}if(action==='state'&&(beforeQueue!==queueEpoch||premoveBusy||epoch!==friendRequestEpoch||friendRequestBusy||drawVersion!==drawEpoch||drawBusy))return j;state=j;refreshInvitationNotifications();refreshPresence();return j;}
function resultPerspective(){
  const r=result();if(!r||r==='draw')return {kind:'draw',side:null,headline:'Game drawn'};
  let yourSide=null;
  if(mode==='bot')yourSide=botSide==='w'?'b':'w';
  else if(mode==='online'){
    const g=current(),me=currentUserName();
    if(g&&me)yourSide=g.white===me?'w':g.black===me?'b':null;
  }
  const winner=r==='white'?'w':'b';
  if(!yourSide)return {kind:'neutral',side:null,headline:`${mode==='local'&&localMatch?localMatch[winner==='w'?'white':'black']:(r==='white'?'White':'Black')} wins`};
  return {kind:winner===yourSide?'win':'loss',side:yourSide,headline:winner===yourSide?'You won!':'You lost'};
}
function gameEndKey(){
  if(!result())return null;
  const history=c.history();
  return [matchSerial,mode,gameId||'offline',result(),history.length,history[history.length-1]||'-'].join(':');
}
function cancelStockfishReview(){sfReviewJob?.controller.abort();sfReviewJob=null;}
function reviewStartupFlavor(){
 return preferredReviewFlavor({mobile:matchMedia('(max-width:720px)').matches||navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent),memory:navigator.deviceMemory,connection:navigator.connection});
}
function engineProgressText(job){
 const name=job?.engine||(reviewStartupFlavor()==='lite'?SF_LITE:SF_FULL);
 const detail=job?.detail;
 if(detail?.phase==='download')return name+' · '+(detail.percent>=100?'Initializing engine…':'Downloading engine '+detail.percent+'%');
 if(detail?.phase==='review')return name+' · Reviewing '+(job.progress||0)+'%';
 return name+' · Loading engine…';
}
function engineProgressWidth(job){return job?.detail?.phase==='download'?job.detail.percent:job?.progress||0;}
function reviewJob(moves){
 const key=JSON.stringify([matchSerial,moves]);
 if(sfReviewJob?.key===key)return sfReviewJob;
 cancelStockfishReview();
 const preferLite=reviewStartupFlavor()==='lite';
 const job={key,controller:new AbortController(),progress:0,engine:preferLite?SF_LITE:SF_FULL,detail:{phase:'loading'},result:null,error:null};
 sfReviewJob=job;
 const context=mode==='online'&&gameId&&getMe()?{owner:getMe().name,kind:'game',id:gameId}:ownPractice()&&practice.kind==='chess'?{owner:practice.owner,kind:'practice',id:practice.id}:null;
 const cached=context?readReviewCache(localStorage,context.owner,context.kind,context.id,moves):null;
 if(cached){job.result=cached;job.engine=cached.engine;job.progress=100;job.promise=Promise.resolve(cached);return job;}
 job.promise=stockfishReview(moves,{signal:job.controller.signal,preferLite,onProgress:(progress,engine,detail)=>{
  if(sfReviewJob!==job)return;
  job.progress=progress;job.engine=engine;job.detail=detail;
  if(gameEndUI.phase==='running')gameEndUI.progress=progress;
  for(const id of ['game-end-progress-bar','sf-review-progress-bar']){
   const bar=document.getElementById(id);if(bar)bar.style.width=engineProgressWidth(job)+'%';
  }
  for(const id of ['game-end-progress-text','sf-review-progress-text']){
   const caption=document.getElementById(id);if(caption)caption.textContent=engineProgressText(job);
  }
 }}).then(result=>{job.result=result;if(context&&!job.controller.signal.aborted)writeReviewCache(localStorage,context.owner,context.kind,context.id,moves,result);return result;}).catch(error=>{job.error=error;if(sfReviewJob===job)sfReviewJob=null;throw error;});
 return job;
}
async function makeEndReport(run,key,moves,side){
 const counts={brilliant:0,excellent:0,good:0,inaccuracy:0,mistake:0,blunder:0},rows=[];
 try{
  if(run!==gameEndRun||key!==gameEndUI.key)return;
  const job=reviewJob(moves),result=await job.promise;
  if(run!==gameEndRun||key!==gameEndUI.key)return;
  for(const [i,entry] of result.rows.entries()){
   if(side&&(i%2===0?'w':'b')!==side)continue;
   rows.push({number:Math.floor(i/2)+1,color:i%2===0?'white':'black',...entry});
   const kind={'Brilliant candidate':'brilliant',Best:'excellent',Good:'good',Inaccuracy:'inaccuracy',Mistake:'mistake',Blunder:'blunder'}[entry.label];
   if(kind)counts[kind]++;
  }
  gameEndUI.summary={counts,included:rows.length,scope:side?'Your moves':'Both players',rows,engine:result.engine};
  gameEndUI.phase='done';render();
 }catch(error){
  if(run!==gameEndRun||key!==gameEndUI.key)return;
  gameEndUI.phase='error';gameEndUI.message='Stockfish review was unavailable. Try the full review again.';
  render();
 }
}
function prepareGameEnd(){
  if(page!=='game'||!result()||(mode==='online'&&!playerColor()))return;
  const key=gameEndKey();if(gameEndUI.key===key)return;
  const run=++gameEndRun;
  const mate=result()===(c.turn()==='w'?'black':'white')&&c.isCheckmate();
  const previous=boardPresentations.get(`game:${mode}:${gameId||matchSerial}`);
  const revealing=mate&&motionEnabled()&&!!previous&&!previous.result;
  gameEndUI={key,mate,revealing,dismissed:false,expanded:false,progress:0,phase:'running',summary:null,celebrationPlayed:false};
  if(revealing){
    // Normally the two seals finish together. Also handle interrupted CSS animations.
    setTimeout(()=>finishMateReveal(run),2350);
    return;
  }
  startEndReport(run,key,c.history(),resultPerspective().side);
}
function finishMateReveal(run){
  if(run!==gameEndRun||!gameEndUI.revealing)return;
  gameEndUI.revealing=false;
  startEndReport(run,gameEndUI.key,c.history(),resultPerspective().side);
  if(page==='game'&&result())render();
}
app.addEventListener('animationend',event=>{
  if(event.animationName==='mate-seal-in'&&event.target.closest('.game-main .defeated')&&page==='game'){
    const run=gameEndRun;
    requestAnimationFrame(()=>finishMateReveal(run));
  }
});
function startEndReport(run,key,moves,side){
  if(activeVariant()!=='standard'){gameEndUI.phase='error';gameEndUI.message='Standard move-quality review is unavailable for '+variantName(activeVariant())+'.';return;}
  if(!moves.length){gameEndUI.phase='done';gameEndUI.summary={counts:{},included:0,scope:'Your moves',rows:[]};return;}
  setTimeout(()=>void makeEndReport(run,key,moves,side),gameEndUI.mate?400:110);
}
function gameMateOverlay(){
  if(page!=='game'||!gameEndUI.mate||!result())return '';
  const angled=prefs.angled&&!fixedLegacyTheme()&&!laserGame()?prefs.angledBoard:null;
  return mateMarkup(c,flip,angled,gameEndUI.revealing);
}
function gameEndDialog(){
  if(page!=='game'||!result()||gameEndUI.dismissed||gameEndUI.revealing||(mode==='online'&&!playerColor()))return '';
  const r=result(),p=resultPerspective(),g=current();
  if(gameEndUI.mate){
    const opponent=mode==='bot'?activeBot.name:mode==='online'?g?.[p.side==='w'?'black':'white']:null;
    if(opponent)p.headline=p.kind==='win'?`You beat ${esc(opponent)}!`:`${esc(opponent)} wins`;
  }
  const score=r==='draw'?'½ – ½':r==='white'?'1 – 0':'0 – 1';
  const delta=mode==='online'&&g?.rated&&typeof g.delta==='number'&&p.side?g.delta*(p.side==='w'?1:-1):null;
  const stats=[['brilliant','Brilliant candidates','!!'],['excellent','Excellent / best','★'],['good','Good','✓'],['inaccuracy','Inaccuracies','!?'],['mistake','Mistakes','?'],['blunder','Blunders','??']];
  let report='';
  if(gameEndUI.phase==='running')report=`<div class="end-report-loading" role="status"><div id="game-end-progress-text">${esc(engineProgressText(sfReviewJob))}</div><div class="end-progress-track"><div id="game-end-progress-bar" style="width:${engineProgressWidth(sfReviewJob)}%"></div></div></div>`;
  else if(gameEndUI.phase==='error')report=`<p class="end-report-empty">${esc(gameEndUI.message)}</p>`;
  else if(gameEndUI.summary){const {counts,included,scope}=gameEndUI.summary;
    const nonzero=stats.filter(([id])=>counts[id]>0);
    const rows=gameEndUI.summary.rows||[];
    const friendlyGrade={Best:'Excellent',Good:'Good',Inaccuracy:'Inaccuracy',Mistake:'Mistake',Blunder:'Blunder','Brilliant candidate':'Brilliant candidate'};
    const gradeClass={Best:'excellent',Good:'good',Inaccuracy:'inaccuracy',Mistake:'mistake',Blunder:'blunder','Brilliant candidate':'brilliant'};
    const movesExpanded=rows.length?`<div class="end-move-review"><button type="button" class="end-more-toggle" data-do="toggleEndMoves" aria-controls="end-all-moves" aria-expanded="${gameEndUI.expanded}"><span>${ico('history',15)} ${gameEndUI.expanded?'Hide moves':'More · Show all moves'} <small>(${rows.length})</small></span>${ico('chevron',15)}</button>${gameEndUI.expanded?`<div class="end-move-list" id="end-all-moves" data-scroll-region="game-end-moves" role="list" aria-label="Your move-by-move review">${rows.map(row=>`<div class="end-move-entry" role="listitem"><span class="end-move-san"><small>${row.number}${row.color==='white'?'.':'…'}</small>${esc(row.san)}</span><div class="end-move-grade"><strong class="grade ${gradeClass[row.label]||'good'}">${esc(friendlyGrade[row.label]||row.label)}</strong>${row.best&&row.best!==row.san?`<small>Best: ${esc(row.best)}</small>`:''}</div></div>`).join('')}</div>`:''}</div>`:'';
    report=`<div class="end-review-head"><span>Quick move review</span><small>${esc(scope)} · ${included} moves</small></div>`+
      (nonzero.length?`<div class="end-stats">${nonzero.map(([id,label,symbol])=>`<div class="end-stat ${id}"><span>${symbol}</span><strong>${counts[id]}</strong><small>${label}</small></div>`).join('')}</div>`:`<p class="end-report-empty">${included?'No standout classifications in this game.':'No moves to analyze.'}</p>`)+
      movesExpanded+`<p class="end-note">${esc(gameEndUI.summary.engine||SF_FULL)} · Brilliant candidates use Rookhouse's sacrifice criteria.</p>`;
  }
  return `<div class="board-result-screen ${p.kind}" data-render-key="result:${esc(gameEndUI.key)}" role="dialog" aria-modal="true" aria-labelledby="end-title"><section class="result-dialog ${p.kind}"><button type="button" class="result-close" data-do="dismissGameEnd" aria-label="Close game result">${ico('close',17)}</button><div class="result-symbol">${p.kind==='win'?ico('trophy',31):p.kind==='loss'?ico('game',31):ico('medal',31)}</div><p class="end-eyebrow">${gameEndUI.mate?'CHECKMATE':'MATCH FINISHED'}</p><h2 id="end-title">${p.headline}</h2><div class="result-score">${score}</div>${delta===null?'':`<p class="result-rating">${delta>=0?'+':''}${delta} Elo</p>`}${report}<div class="end-buttons"><button type="button" class="primary" data-do="review" >${ico('chart',17)} Full game review</button><button type="button" class="subdued-btn" data-do="dismissGameEnd">View board</button></div></section></div>`;
}
function sync(){const g=current();if(!g)return;
if(g.variant==='laser'){
  if(c.fen()!==g.fen){c=new Chess(g.fen);selected=null;laserTargeting=false;queue=[];analysis=null;reviewIndex=-1;resetBoardMarkup();}
  clock=g;return;
}
laserTargeting=false;
const old=c.history().join('|');if(old!==g.moves.join('|')){c=new Chess();g.moves.forEach(m=>c.move(m));selected=null;analysis=null;reviewIndex=-1;resetBoardMarkup();}clock=g;syncQueue(g);}
async function action(a,d={}){
  try{
    notice='';
    const response=await api(a,d);
    if(a==='login'||a==='register'){
      authPassword='';
      const returnTo=sessionStorage.getItem('rook-auth-return');
      sessionStorage.removeItem('rook-auth-return');
      if(returnTo&&(profileRoute(returnTo)||archiveRoute(returnTo))){history.replaceState(null,'',returnTo);route();return;}
      if(returnTo&&/^\/#\/(?:variant-room|spectate)\/[a-f0-9]{24}$/.test(returnTo)){history.replaceState(null,'',returnTo);route();return;}
      if(returnTo&&/^\/(?:game|challenge|variant)\/[a-f0-9]{24}$/.test(returnTo)){
        history.replaceState(null,'',returnTo);
        route();
        await loadRoom();
        return;
      }
      navigate('home');
    }else if(response.tournamentId){
      tournamentId=response.tournamentId;if(a==='tournament_create')tournamentFriends.clear();
      if(page!=='tournaments')navigate('tournaments');
    }else if(response.game){
      openGame(response.game,{freshInvite:a==='accept'});
    }else if(a==='challenge'&&response.challengeId){
      openChallenge(response.challengeId);
    }else if(a==='draw_decline'){
      notice='Draw declined.';
    }else if(a==='draw_cancel'){
      notice='Draw offer canceled.';
    }else if(a==='friend_request'||a==='friend'){
      notice='Friend request sent.';
    }else if(a==='friend_accept'){
      notice='Friend request accepted.';
    }else if(a==='friend_decline'){
      notice='Friend request declined.';
    }else if(a==='friend_cancel'){
      notice='Friend request canceled.';
    }else if(a==='cancel_challenge'){
      notice='Invitation closed.';
      navigate('play');
    }else if(a==='decline'){
      notice='Challenge declined.';
      if(page==='waiting'&&activeChallengeId===d.challenge)navigate('play');
    }
    if(page==='waiting'&&showAcceptedGame())return;
    sync();
    render();

  }catch(error){notice=error.message;if(pendingArchive){pendingArchive=null;archiveMessage='Could not verify your account. Sign in again to open the match.';}render();}
}
function openChallenge(id,{push=true}={}){
  if(!isRoomId(id))return navigate('play');
  activeChallengeId=id;
  mode='online';
  page='waiting';
  roomLoading=!state;
  if(push)history.pushState(null,'',`/challenge/${id}`);
  render();
  window.scrollTo({top:0,behavior:'instant'});
}
let pendingIntroGameId=null;
function openGame(id,{push=true,freshInvite=false}={}){
  if(!isRoomId(id))return navigate('play');
  const same=mode==='online'&&gameId===id&&page==='game';
  if(!same){
    pendingIntroGameId=freshInvite?id:null;
    resetGameEnd();queue=[];resetBoardMarkup();laserTargeting=false;
    cancelBot();practice=null;botLaser=null;botLaserPly=0;gameId=id;mode='online';c=new Chess();analysis=null;reviewIndex=-1;selected=null;
  }
  page='game';
  roomLoading=!state;
  lastRoomError='';
  const g=current();
  if(g){flip=g.black===getMe()?.name;sync();roomLoading=false;}
  if(push)history.pushState(null,'',`/game/${id}`);
  render();
  window.scrollTo({top:0,behavior:'instant'});
}
async function loadRoom(){
  if(!token)return;
  const loadingFor=page==='game'?`g:${gameId}`:page==='waiting'?`c:${activeChallengeId}`:'';
  if(!loadingFor)return;
  roomLoading=true;
  try{
    await api('state',page==='waiting'?{challenge:activeChallengeId}:{});
    if(loadingFor!==(page==='game'?`g:${gameId}`:page==='waiting'?`c:${activeChallengeId}`:''))return;
    roomLoading=false;lastRoomError='';
    if(showAcceptedGame())return;
    if(page==='game'){
      const g=current();if(g){flip=g.black===getMe()?.name;sync();}
    }
    render();
  }catch(error){roomLoading=false;lastRoomError=error.message;notice=error.message;render();}
}
function result(){return mode==='online'?current()?.result:localResult||modeOutcome(activeVariant(),c);}
function timeText(ms){const s=Math.max(0,Math.ceil(ms/1000));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;}
function updateClocks(){const started=mode==='bot'&&botLaser?botLaserPly>0:c.history().length>0;if(!result()&&mode!=='online'&&started){const side=c.turn()==='w'?'white':'black';if(clock[side+'Ms']-(Date.now()-clock.updated)<=0){clock[side+'Ms']=0;if(mode==='bot')cancelBot();localResult=side==='white'?'black':'white';render();}}for(const side of ['white','black']){const el=document.querySelector('#clock-'+side);if(el){let ms=clock[side+'Ms'];if(!result()&&(mode==='online'||started)&&c.turn()===(side==='white'?'w':'b'))ms-=Math.max(0,Date.now()-clock.updated);el.textContent=timeText(ms);el.classList.toggle('danger',ms<30000);}}}
function localMove(move,premoved=false){const side=c.turn()==='w'?'white':'black';const started=mode==='bot'&&botLaser?botLaserPly>0:c.history().length>0;
const now=Date.now(),elapsed=started?(premoved?PREMOVE_MS:clockElapsed(clock.updated,now)):null;
if(started){const remaining=clock[side+'Ms']-elapsed;if(remaining<=0){clock[side+'Ms']=0;if(mode==='bot')cancelBot();localResult=side==='white'?'black':'white';render();return;}clock[side+'Ms']=remaining;}
const m=c.move(move);if(practice?.kind==='chess'){if(mode==='local')recordMoveTime(practice,practice.moves.length,elapsed);practice.moves.push(m.san);}if(localDrawOffer&&localDrawOffer.from!==side)localDrawOffer=null;if(m.captured)localCaptured.push({color:m.color,captured:m.captured});if(mode==='bot')addBotSpeech(m.captured?'capture':'move',m);if(mode==='bot'&&botLaser){trackBotLaserPawn(m);botLaserPly++;laserTargeting=false;}clock[side+'Ms']+=clock.increment*1000;clock.updated=Date.now();selected=null;render();scheduleBot();if(mode==='bot'&&queue.length)playBotQueue();}
function addBotSpeech(event,move){
  if(mode!=='bot')return;
  const advantage=(event==='move'||event==='capture')?(botSide==='w'?1:-1)*evaluate(c):0;
  if(activeBot.id==='mythic'&&move){
    const tookRook=move.color===botSide&&move.captured==='r';
    const offeredRook=move.color!==botSide&&move.piece==='r'&&
      c.moves({verbose:true}).some(reply=>reply.to===move.to&&reply.captured==='r');
    if(tookRook||offeredRook)event='rook';
    else if(move.color===botSide&&botMessages.at(-1)?.event==='rook')return;
  }
  botMessages.push({id:++botChatId,event,text:botLine(activeBot,event,move,advantage)});
  botMessages=botMessages.slice(-3);
}
let botWorker=null;
function cancelBot(){
  clearTimeout(botTimer);
  botWorker?.terminate();
  botWorker=null;
  if(botSession)botSession.plan=null;
}

function botClockLeft(){
  const side=botSide==='w'?'white':'black';
  const started=botLaser?botLaserPly>0:c.history().length>0;
  return Math.max(0,clock[side+'Ms']-(started&&c.turn()===botSide?Math.max(0,Date.now()-clock.updated):0));
}

function startPonder(){
  // Special variants have different winning conditions; do not apply
  // standard-chess predictions to them.
  if(activeVariant()!=='standard'||!botSession)return;
  if(!botSession.bookClosed&&c.history().length<openingProfile(activeBot).limit)return;
  const advantage=(botSide==='w'?1:-1)*evaluate(c);
  const remaining=botClockLeft();
  const decision=ponderDecision({bot:activeBot,remaining,advantage});
  if(!decision)return;
  const fen=c.fen(),serial=matchSerial,session=botSession;
  try{
    const worker=new Worker(new URL('./bot-worker.js',import.meta.url),{type:'module'});
    botWorker=worker;
    worker.onmessage=({data})=>{
      if(worker!==botWorker)return;
      worker.terminate();botWorker=null;
      if(data&&serial===matchSerial&&mode==='bot'&&c.fen()===fen&&!result()&&botSession===session)
        session.plan={...decision,...data};
    };
    worker.onerror=event=>{
      event.preventDefault();
      if(worker===botWorker)cancelBot();
    };
    worker.postMessage({ponder:true,fen,bot:activeBot,counts:c._positionCount,ms:remaining<12000?240:550,lastTo:c.history({verbose:true}).at(-1)?.to});
  }catch{cancelBot();}
}

function scheduleBot(){
  const plan=botSession?.plan;
  cancelBot();
  if(page!=='game'||mode!=='bot'||result())return;
  if(c.turn()!==botSide){startPonder();return;}
  const serial=matchSerial,bot=activeBot,fen=c.fen(),variant=activeVariant();
  const ply=botLaser?botLaserPly:c.history().length;
  const currentTurn=()=>page==='game'&&mode==='bot'&&serial===matchSerial&&c.turn()===botSide&&c.fen()===fen&&!result();
  const remaining=botClockLeft(),startedAt=performance.now();
  const legal=c.moves({verbose:true}),history=c.history({verbose:true});
  const prepared=variant==='standard'?usePlan(plan,fen,legal):null;
  const book=openingMove(bot,c,botSession,Math.random,variant,ply);
  const advantage=(botSide==='w'?1:-1)*evaluate(c);
  const timing=thinkTime({bot,remaining,increment:clock.increment,ply,advantage,book:!!book,checked:c.isCheck(),captures:legal.filter(m=>m.captured).length,legalCount:legal.length,unexpected:!!plan&&!prepared});
  function play(move,wait=timing.waitMs){
    botTimer=setTimeout(()=>{
      if(!currentTurn())return;
      const valid=c.moves({verbose:true}).find(m=>m.from===move?.from&&m.to===move.to&&m.promotion===move.promotion);
      if(valid)localMove(valid);
      else if(legal.length)localMove(legal[0]);
    },Math.max(0,startedAt+wait-performance.now()));
  }
  if(book)return play(book);
  // A genuinely prepared response can be nearly instant. Do not grant a
  // free clock move; localMove deducts the real elapsed time.
  if(prepared)return play(prepared.move,135+Math.random()*140);
  const request={
    fen,bot,variant,ms:timing.searchMs,effort:timing.effort,
    checks:variant==='threecheck'?checkCount(c):undefined,
    counts:c._positionCount,lastTo:history.at(-1)?.to
  };
  function finish({choices,profile}){
    cancelBot();
    if(!currentTurn())return;
    const move=selectCandidate(choices,bot,profile,Math.random,ply,botSession);
    const last=history.at(-1);
    const recapture=last?.captured&&move?.to===last.to&&legal.some(m=>m.from===move.from&&m.to===move.to&&m.captured);
    const quick=recapture&&bot.elo>=750&&advantage>=-150&&move.score>=-150&&!c.isCheck();
    play(move,quick?Math.max(280,timing.waitMs*.53):timing.waitMs);
  }
  function fallback(){
    cancelBot();
    if(!currentTurn())return;
    try{finish(analyzeBot({...request,ms:45}));}
    catch(error){console.warn('Bot search unavailable',error);play(ranked(c,1)[0]);}
  }
  try{
    const worker=new Worker(new URL('./bot-worker.js',import.meta.url),{type:'module'});
    botWorker=worker;
    worker.onmessage=({data})=>{if(worker===botWorker)finish(data);};
    worker.onerror=event=>{event.preventDefault();if(worker===botWorker)fallback();};
    botTimer=setTimeout(fallback,timing.waitMs+300);
    worker.postMessage(request);
  }catch{fallback();}
}
function settingsFromUI(){return {variant:chosenVariant,minutes:Math.max(1,Number(document.querySelector('#minutes')?.value??prefs.minutes)),increment:Math.max(0,Number(document.querySelector('#increment')?.value??prefs.increment)),color:document.querySelector('#color')?.value??prefs.color,rated:chosenVariant!=='standard'?false:(document.querySelector('#rated')?.checked??prefs.rated)};}
function practiceOwner(){return getMe()?.name||null;}
function beginPractice(kind){
 practice={version:1,id:newWatchId(),owner:practiceOwner(),kind,createdAt:Date.now(),result:null,moves:[]};
}
function ownPractice(){return practice&&practice.owner===practiceOwner()&&(!token||!!getMe());}
function matchPath(){
 return mode==='online'&&gameId?matchReviewPath('game',gameId):practice?.kind==='chess'?privatePath(practice.id,true):publicPath('review');
}
function savePractice(){
 if(!ownPractice())return;
 if(page==='game'&&mode!=='online'&&practice.kind==='chess'){
  const r=result(),bot=mode==='bot';
  Object.assign(practice,{mode,variant:activeVariant(),fen:c.fen(),clock:{...clock},localMatch,localResult:r||null,result:r||null,flip,botId:bot?activeBot.id:null,botSide,botLaser,botLaserPly,localCaptured,botMessages,botSession,botOutcomeAnnounced,localDrawOffer,
   white:bot?(botSide==='w'?activeBot.name:practice.owner||'You'):localMatch?.white||'White',
   black:bot?(botSide==='b'?activeBot.name:practice.owner||'You'):localMatch?.black||'Black',
   increment:clock.increment});
 }else if(page==='variant-room'&&!customRoomId&&customLocal&&practice.kind==='variant'){
  const room=customLocal,r=room.position.result;
  Object.assign(practice,{room:{...room,rookReactions:[...(room.rookReactions||[])]},variant:room.variant,white:room.players.filter((_,i)=>roomTeam(room,i)===0).join(' / '),black:room.players.filter((_,i)=>roomTeam(room,i)===1).join(' / '),increment:room.increment,result:room.status==='finished'?(r?.draw?'draw':r?.winner===0?'white':'black'):null});
 }else return;
 if(!writePractice(localStorage,practice)){notice='This match could not be saved. Check your browser storage.';return;}
 if(practice.result){
  const url=privatePath(practice.id,true);
  if(location.pathname!==url)history.replaceState(null,'',url);
 }
}
function archiveUnavailable(message='This match is unavailable on this device or account.'){
 pendingArchive=null;practice=null;archiveMessage=message;page='archive-loading';render();
}
function archiveGate(){
 return `<section class="dash-panel"><h2>${pendingArchive?'Opening match…':'Match unavailable'}</h2><p class="muted">${esc(pendingArchive?'Checking access to your saved match.':archiveMessage)} </p>${!getMe()?go('login','Sign in','primary'):''} ${go('history','Game history','subdued-btn')}</section>`;
}
function dispatchArchive(target,{push=true}={}){
 stopReviewPlayback();
 if(push){
  const url=target.kind==='practice'?privatePath(target.id,target.review):matchReviewPath(target.kind,target.id);
  if(location.pathname!==url)history.pushState(null,'',url);
 }
 cancelBot();resetGameEnd();queue=[];selected=null;promotionMoves=null;analysis=null;reviewIndex=-1;reviewRun++;reviewPending=false;pendingArchive=target;archiveMessage='';page='archive-loading';render();
}
function openPendingArchive(){
 const target=pendingArchive;pendingArchive=null;
 if(target.kind==='practice'){
  const record=readPractice(localStorage,target.id,practiceOwner());
  if(!record)return archiveUnavailable();
  if(target.review&&!record.result)return archiveUnavailable('This match is still in progress. Open it from game history.');
  practice=record;customRoomId=null;gameId=null;mode='local';
  if(record.kind==='variant'){
   customLocal=record.room;customLocal.rookReactions=new Set(customLocal.rookReactions||[]);
   customSelection=null;customPromotion=null;customCelebrated=null;
   if(record.result){history.replaceState(null,'',privatePath(record.id,true));return openVariantReview(customLocal);}
   page='variant-room';watchDisabledKey=watchKey();render();return;
  }
  try{
   const restored=replayChess(record.moves);
   if(restored.board.fen()!==record.fen)throw Error('Position mismatch');
   c=restored.board;
  }catch{return archiveUnavailable('The saved position could not be restored.');}
  gameId=null;mode=record.mode;localVariant=record.variant;localMatch=record.localMatch;clock={...record.clock};localResult=record.localResult;flip=!!record.flip;botSide=record.botSide||'b';activeBot=getBot(record.botId||selectedBotId);botLaser=record.botLaser||null;botLaserPly=record.botLaserPly||0;localCaptured=record.localCaptured||[];botMessages=record.botMessages||[];botChatId=Math.max(0,...botMessages.map(m=>m.id||0));botSession=record.botSession||createBotSession();botSession.plan=null;botOutcomeAnnounced=!!record.botOutcomeAnnounced;localDrawOffer=record.localDrawOffer;botLaserEffect=null;laserTargeting=false;
  if(record.result){history.replaceState(null,'',privatePath(record.id,true));page='review';return analyze();}
  page='game';watchDisabledKey=watchKey();render();scheduleBot();return;
 }
 practice=null;
 if(!getMe())return archiveUnavailable('Sign in to access this match.');
 if(target.kind==='game'){
  const game=state?.games?.find(g=>g.id===target.id);
  if(!game||!game.result)return archiveUnavailable('This completed match is unavailable.');
  mode='online';gameId=game.id;c=new Chess();flip=game.black===getMe().name;sync();page='review';return analyze();
 }
 const room=(state?.variantRooms||[]).find(r=>r.id===target.id&&r.status==='finished');
 if(!room)return archiveUnavailable('This completed variant match is unavailable.');
 customRoomId=room.id;return openVariantReview(room);
}
function openVariantReview(room){
 const frames=variantReplay(room);
 variantReview={room,frames,index:frames?frames.length-1:0};
 customSelection=null;customPromotion=null;page='variant-review';render();
}
function openHistoryItem(kind,id,finished){
 if(kind==='practice')return dispatchArchive({kind,id,review:finished});
 if(kind==='variant'&&!finished)return openCustomRoom(id);
 if(kind==='game'&&!finished)return openGame(id);
 return dispatchArchive({kind,id,review:true});
}
function historyGames(online){
 const variants=(state?.variantRooms||[]).filter(r=>['running','finished'].includes(r.status)).map(r=>({id:r.id,archiveKind:'variant',white:r.players.filter((_,i)=>roomTeam(r,i)===0).join(' / '),black:r.players.filter((_,i)=>roomTeam(r,i)===1).join(' / '),variant:r.variant,createdAt:r.createdAt,updated:Math.max(r.createdAt,...(r.updated||[])),increment:r.increment,result:r.status==='finished'?(r.position.result?.draw?'draw':r.position.result?.winner===0?'white':'black'):null}));
 const saved=token&&!getMe()?[]:practiceRecords(localStorage,practiceOwner()).map(r=>({id:r.id,archiveKind:'practice',white:r.white,black:r.black,variant:r.variant,mode:r.mode|| (r.room?.botMode?'bot':'local'),createdAt:r.createdAt,increment:r.increment,result:r.result}));
 return [...online,...variants,...saved];
}
function variantReviewView(){
 const {room,frames,index}=variantReview;
 const pos=frames?frames[index]:room.position,log=room.position.log||[],timing=humanMoveTimes(room,log.length,!room.botMode&&!room.botIds?.some(Boolean));
 const description=m=>{const b=room.position.boards[m.board],square=j=>String.fromCharCode(97+j%b.n)+(b.n-Math.floor(j/b.n));return (room.variant==='bughouse'?(m.board?'B · ':'A · '):'')+(m.castle?'Castle':m.drop?m.drop.toUpperCase()+'@'+square(m.to):square(m.from)+(m.capture?' × ':' – ')+square(m.to)+(m.promotion?'='+m.promotion.toUpperCase():''));};
 return `<div class="custom-match-layout ${room.variant==='bughouse'?'custom-match-dual':''}"><div class="custom-match-board"><div class="custom-fixed-label">${esc(variantName(room.variant))} · Game review</div><div class="custom-boards ${room.variant==='bughouse'?'dual':''}">${pos.boards.map((_,i)=>customBoard(pos,i,room,true)).join('')}</div></div><section class="playpanel custom-match-panel"><div class="panel-name">Variant review</div><div class="panel-inset"><h3>${esc(room.players.join(' · '))}</h3><p class="muted">${room.position.result?.draw?'Draw':'Team '+((room.position.result?.winner??0)+1)+' wins'} · ${frames?index+' / '+log.length+' moves':'Final position'}</p><p class="minor-hint">${frames?'Replay each move under the original variant rules. Stockfish move grades are only available for standard chess.':'The original starting position was not stored for this older match; only its final position is available.'}</p><div class="reviewbuttons"><button data-variant-review="${index-1}" ${!frames||index<=0?'disabled':''}>Previous</button><button data-variant-review="${index+1}" ${!frames||index>=log.length?'disabled':''}>Next</button></div><div class="custom-move-list" data-scroll-region="variant-review-moves">${timing?'<div class="variant-time-heading">Move time</div>':''}${log.map((m,i)=>`<button type="button" class="review-move ${index===i+1?'chosen':''}" data-variant-review="${i+1}" ${!frames?'disabled':''}><span class="review-notation">${i+1}. ${esc(customSeatLabel(room.variant,boardSeat(room,m.board,m.seat))+' · '+description(m))}</span>${timing?moveTimeMarkup(timing.times[i],timing.max,boardSeat(room,m.board,m.seat)===0?'white':'black'):''}</button>`).join('')||'<p>No moves played.</p>'}</div>${go('history','Game history','primary full')}</div></section></div>`;
}
function start(m){if(token&&!getMe()){notice='Please wait for your account to load.';return render();}beginPractice('chess');resetGameEnd();queue=[];resetBoardMarkup();promotionMoves=null;const local=m==='local';localMatch=local?localMatchSettings(localSetup,currentUserName()):null;if(!local){prefs={...prefs,...settingsFromUI()};savePrefs();}cancelBot();localCaptured=[];mode=m;gameId=null;localVariant=local?localMatch.variant:chosenVariant;botLaser=m==='bot'&&laserChoice?{w:{first:null,seen:false,active:false},b:{first:null,seen:false,active:false}}:null;botLaserPly=0;laserTargeting=false;botLaserEffect=null;c=new Chess();selected=null;analysis=null;reviewIndex=-1;localResult=null;const time=local?localMatch:prefs;clock={whiteMs:time.minutes*60000,blackMs:time.minutes*60000,increment:time.increment,updated:Date.now()};if(m==='bot'){activeBot=getBot(selectedBotId);botMessages=[];botSession=createBotSession();botOutcomeAnnounced=false;addBotSpeech('intro');}botSide=prefs.color==='black'?'w':prefs.color==='white'?'b':Math.random()<.5?'w':'b';flip=m==='bot'&&botSide==='w';watchDisabledKey='standard:'+practice.id;navigate('game');scheduleBot();}
function navigate(p,user=null){
  if(page==='game'&&p!=='game')cancelBot();
  pendingArchive=null;
  if(!pages[p])p='home';
  if(p==='friends'&&page!=='friends')friendSearch='';
  if(p==='settings'&&page!=='settings')appearanceDraft=draftAppearance();
  if(p==='review'&&!analysis&&c.history().length)return analyze();
  if(p!=='review'){reviewRun++;reviewPending=false;analysis=null;reviewIndex=-1;}
  if(p==='spectate'){promotionMoves=null;queue=[];}
  if(p.startsWith('variant-')){promotionMoves=null;queue=[];cancelBot();}
  if(p==='profile'){profileUser=user||getMe()?.name||null;profileTab='overview';}
  page=p;
  const url=p==='profile'&&profileUser?profilePath(profileUser):p==='spectate'&&watchRoomId?'/#/spectate/'+watchRoomId:p==='variant-room'&&customRoomId?'/variant/'+customRoomId:p==='game'&&mode==='online'&&gameId?`/game/${gameId}`:p==='waiting'&&activeChallengeId?`/challenge/${activeChallengeId}`:(p==='game'&&practice?.kind==='chess'||p==='variant-room'&&!customRoomId&&practice?.kind==='variant')?privatePath(practice.id,!!practice.result):publicPath(p);
  if(location.pathname+location.hash!==url)history.pushState(null,'',url);
  render();
  window.scrollTo({top:0,behavior:'instant'});
}
function route(){
  const target=roomRoute();
  if(target.archive)return dispatchArchive(target.archive,{push:false});
  if(page==='game'&&target.page!=='game')cancelBot();
  pendingArchive=null;
  if(target.page==='spectate'){watchRoomId=target.id;watchFlip=watchMatch()?.botSide==='w';promotionMoves=null;queue=[];page='spectate';render();return;}
  if(target.page==='variant-room'){promotionMoves=null;queue=[];cancelBot();practice=null;gameId=null;mode='local';customRoomId=target.id||null;customSelection=null;customPromotion=null;page='variant-room';render();return;}
  if(target.page==='game'){
    if(!target.id)return navigate('play');
    if(gameId!==target.id||mode!=='online')openGame(target.id,{push:false});
    else if(page!=='game'){page='game';analysis=null;reviewIndex=-1;render();}
    return;
  }
  if(target.page==='waiting'){
    if(activeChallengeId!==target.id||page!=='waiting')openChallenge(target.id,{push:false});
    return;
  }
  const next=target.page;
  if(next==='review')return navigate('history');
  if(next==='profile'){profileUser=target.user??null;profileTab='overview';page=next;render();window.scrollTo({top:0,behavior:'instant'});return;}
  if(next===page&&renderedPage===page)return;
  if(next==='friends'&&page!=='friends')friendSearch='';
  if(next==='settings'&&page!=='settings')appearanceDraft=draftAppearance();
  if(next!=='review'){reviewRun++;reviewPending=false;analysis=null;reviewIndex=-1;}
  page=next;render();
}
window.addEventListener('popstate',()=>{route();if(['waiting','game'].includes(page)&&mode==='online')void loadRoom();});
window.addEventListener('hashchange',route);

const currentUserName=()=>getMe()?.name;
function rating(name){return state?.players?.find(p=>p.name===name)?.rating??'—';}
function playerPresence(name){
  if(!getMe())return null;
  const player=name===getMe().name?getMe():state?.players?.find(p=>p.name===name);
  return typeof player?.online==='boolean'?player.online:null;
}
function presenceText(name){
  const online=playerPresence(name);
  return `<span class="presence-text ${online?'is-online':''}" data-presence-name="${esc(name)}" data-presence-kind="text" ${online===null?'hidden':''}>${online?'Online':'Offline'}</span>`;
}
function refreshPresence(){
  app.querySelectorAll('[data-presence-name]').forEach(el=>{
    const online=playerPresence(el.dataset.presenceName);
    const label=online?'Online':'Offline';
    el.hidden=online===null;
    el.classList.toggle('is-online',online===true);
    if(el.dataset.presenceKind==='text'){if(el.textContent!==label)el.textContent=label;}
    else{el.title=label;el.setAttribute('aria-label',label);}
  });
}
function stateWithoutPresence(value){
  return JSON.stringify(value,(key,item)=>key==='online'?undefined:item);
}
function userAvatar(name,large=false){
  const online=playerPresence(name);
  return `<span class="useravatar ${large?'large':''}">${esc(String(name||'R').slice(0,1).toUpperCase())}<span class="presence-dot ${online?'is-online':''}" data-presence-name="${esc(String(name||''))}" data-presence-kind="dot" role="img" aria-label="${online?'Online':'Offline'}" title="${online?'Online':'Offline'}" ${online===null?'hidden':''}></span></span>`;
}
function profileAvatarLink(name,large=false){
  return `<a class="profile-avatar-link" href="${profilePath(name)}" data-player-profile="${esc(name)}" title="View ${esc(name)}'s profile" aria-label="View ${esc(name)}'s profile">${userAvatar(name,large)}</a>`;
}
// Material counts use the actual displayed position, not engine evaluation.
const materialValues={p:1,n:3,b:3,r:5,q:9,k:0};
const capturedOrder=['p','n','b','r','q'];
function materialBalance(position){
  let balance=0;
  for(const row of position.board())for(const p of row)if(p)balance+=(p.color==='w'?1:-1)*(materialValues[p.type]||0);
  return balance;
}
function capturedCounts(moves,color){
  const counts={p:0,n:0,b:0,r:0,q:0};
  for(const move of moves)if(move.color===color&&capturedOrder.includes(move.captured))counts[move.captured]++;
  return counts;
}
function laserCaptureHistory(game){
  const key=game.id+':'+game.moves.join('|');
  if(laserCaptureCache.key===key)return laserCaptureCache.moves;
  const moves=[];let position=new Chess();
  try{
    for(const san of game.moves){
      const laser=/^⚡([a-h][1-8])x([a-h][1-8])$/.exec(san);
      if(laser){
        const color=position.turn(),victim=position.get(laser[2]);
        position=botLaserPosition(position,laser[1],laser[2],color);
        moves.push({color,captured:victim.type});
      }else{
        const played=position.move(san);
        if(!played)throw Error('Invalid move');
        if(played.captured)moves.push({color:played.color,captured:played.captured});
      }
    }
  }catch{return [];}
  laserCaptureCache={key,moves};return moves;
}
function playerCaptureHistory(){
  if(mode==='online'&&current()?.variant==='laser')return laserCaptureHistory(current());
  if(mode==='bot'&&botLaser)return localCaptured;
  const moves=c.history({verbose:true});
  return page==='review'&&analysis?moves.slice(0,Math.max(0,reviewIndex+1)):moves;
}
function materialDisplay(color,position,moves,set){
  const opponent=color==='w'?'b':'w',counts=capturedCounts(moves,color);
  const advantage=Math.max(0,(color==='w'?1:-1)*materialBalance(position));
  const groups=capturedOrder.filter(type=>counts[type]>0);
  if(!groups.length&&!advantage)return '<span class="material-empty" aria-label="No captured pieces; no material advantage">0</span>';
  const label=groups.map(type=>counts[type]+' '+pieceLabels[type]+(counts[type]===1?'':'s')).join(', ');
  const description=(label?'Captured '+label:'No captures')+(advantage?'; material advantage +'+advantage:'');
  return `<span class="material-display" role="img" aria-label="${esc(description)}" title="${esc(description)}">${groups.map(type=>`<span class="captured-group"><img src="${pieceSrc({color:opponent,type},set||fixedLegacyTheme()?.pieces)}" alt="" draggable="false">${counts[type]>1?`<span class="captured-count">${counts[type]}</span>`:''}</span>`).join('')}${advantage?`<span class="material-advantage">+${advantage}</span>`:''}</span>`;
}
function player(side){
const color=side==='white'?'w':'b',g=current(),isBot=mode==='bot'&&botSide===color;
const name=g?.[side]||(mode==='local'&&localMatch?localMatch[side]:mode==='bot'?(isBot?activeBot.name:currentUserName()||'You'):side==='white'?'White':'Black');
const material=materialDisplay(color,getBoardState(),playerCaptureHistory());
const identity=isBot&&page==='game'?`<span class="bot-avatar-anchor">${botAvatar(activeBot,'small')}</span><div class="bot-player-copy"><div class="bot-player-heading"><strong>${esc(name)}</strong><small>${activeBot.elo} Elo</small></div>${material}${botSpeechBubble()}</div>`:`${isBot?botAvatar(activeBot,'small'):userAvatar(name)}<div class="match-player-copy"><div class="match-player-heading"><strong>${esc(name)}</strong><small>${g?`${rating(name)} Elo · ${presenceText(name)}`:isBot?`${activeBot.elo} Elo`:mode==='bot'?(getMe()?getMe().rating+' Elo':'Unrated'):`Unrated · ${side==='white'?'White':'Black'}`}</small></div>${material}</div>`;
return `<div class="player match-player-row ${isBot&&page==='game'?'bot-player-row':''}"><div class="playeridentity">${identity}</div><div class="clock ${c.turn()===color?'active':''}" id="clock-${side}">10:00</div></div>`;}


let historyOrder=normalizeHistoryOrder(localStorage.getItem('rook-history-order'));
let historySortOpen=false;
function historyPanel(games,title=''){
  games=historyGames(games);
  const count=`${games.length} ${games.length===1?'game':'games'}`;
  return `<section class="dash-panel game-history-panel">
    <div class="history-heading">
      <div><h2>${title||count}</h2>${title?`<p class="muted">${count}</p>`:''}</div>
      <div class="history-sort">
        <button type="button" class="history-sort-button" id="history-sort-button" data-history-toggle aria-expanded="${historySortOpen}" aria-controls="history-sort-options" aria-label="Sort game history, ${historyOrders[historyOrder]}">
          ${ico('sort',19)}<span>${historyOrders[historyOrder]}</span>${ico('chevron',15)}
        </button>
        <div id="history-sort-options" class="history-sort-options" role="group" aria-label="Sort game history" ${historySortOpen?'':'hidden'}>
          ${Object.entries(historyOrders).map(([order,label])=>`<button type="button" data-history-order="${order}" aria-pressed="${historyOrder===order}"><span>${label}</span>${historyOrder===order?ico('check',16):''}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="history-list">${gameList(games,Infinity,historyOrder,true)}</div>
  </section>`;
}
function closeHistorySort(restoreFocus=false){
  if(!historySortOpen)return;
  historySortOpen=false;render();
  if(restoreFocus)app.querySelector('#history-sort-button')?.focus({preventScroll:true});
}
function gameList(games,limit=100,order='newest',showDates=false){if(!games.length)return '<div class="list-empty">No matches here yet. Play a game to get started.</div>';return sortHistory(games,order,currentUserName()).slice(0,limit).map(g=>{const mine=[g.white,g.black].includes(currentUserName());const outcome=g.result?g.result==='draw'?'Draw':`${g.result==='white'?esc(g.white):esc(g.black)} won`:'Live now';return `<div class="matchrow" data-render-key="match:${esc(g.id)}"><div class="status-symbol ${!g.result?'live':''}">${g.result?ico('trophy',18):ico('bolt',18)}</div><div class="matchplayers"><strong>${esc(g.white)}</strong> <span>vs.</span> <strong>${esc(g.black)}</strong><small>${g.increment??0}s increment · ${g.mode==='bot'?'Bot':g.mode==='local'?'Local':g.rated?'Rated':'Casual'} · ${g.variant&&g.variant!=='standard'?esc(variantName(g.variant))+' · ':''}${esc(outcome)}</small>${showDates&&gameDate(g)!=null?`<small class="history-date"><time datetime="${new Date(gameDate(g)).toISOString()}" title="${esc(new Date(gameDate(g)).toLocaleString())}">${esc(new Date(gameDate(g)).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}))}</time></small>`:''}</div><span class="matchscore">${g.result==='white'?'1 – 0':g.result==='black'?'0 – 1':g.result==='draw'?'½ – ½':'• Live'}</span><button class="smallbtn" ${g.archiveKind||showDates?`data-match-kind="${g.archiveKind||'game'}" data-match-id="${esc(g.id)}" data-match-finished="${!!g.result}"`:`data-game="${esc(g.id)}"`}>${g.result?'Review':g.archiveKind||mine?'Resume':'Spectate'} ${ico('arrow',14)}</button></div>`;}).join('');}
function challengeList(){const items=state?.challenges||[];if(!items.length)return '<div class="list-empty">No pending challenges.</div>';return items.map(ch=>`<div class="matchrow"><div class="status-symbol">${ico('friend',18)}</div><div class="matchplayers"><strong>${esc(ch.from)}</strong><small>Invited ${esc(ch.to)} · ${ch.minutes}+${ch.increment} · ${ch.variant==='laser'?'⚡ Laser Chess · Casual':ch.rated?'Rated':'Casual'}</small></div>${ch.to===currentUserName()?`<button class="smallbtn primary" data-accept="${esc(ch.id)}">Accept</button><button class="smallbtn" data-decline="${esc(ch.id)}">Decline</button>`:`<button class="smallbtn" data-challenge-room="${esc(ch.id)}">${ico('eye',14)} View invitation</button>`}</div>`).join('');}
function boardPieces(fen,startIndex=0){const b=new Chess(fen),arr=b.board().flat();return arr.map((p,i)=>{const color=(Math.floor(i/8)+i%8)%2?'dark':'light';return `<div class="tiny-square ${color}">${p?pieceHTML(p):''}</div>`;}).join('');}
const initialFen=new Chess().fen();
function miniBoard(fen=initialFen,cls=''){return `<div class="board miniature textured-board ${cls}" ${boardAttr()} aria-hidden="true">${boardPieces(fen)}</div>`;}
function getBoardState(){if(!analysis)return c;try{return new Chess(reviewIndex<0?initialFen:analysis[reviewIndex].fen)}catch{return c}}
function boardView(interactive=true,preview=false){const fixed=fixedLegacyTheme();const boardGame=interactive?getBoardState():new Chess();
const projected=interactive?queuePreview():null;const display=projected||boardGame;const reviewMode=page==='review';const lastMove=reviewMode&&analysis?reviewMoveAt(analysis,reviewIndex,initialFen):!preview&&!analysis?c.history({verbose:true}).at(-1):null;const reviewGrade=reviewMode&&analysis&&reviewPhase==='guided'?gradeInfo(analysis[reviewIndex]?.label):null;const canMove=interactive&&!result()&&!analysis&&page!=='review'&&(mode!=='online'||!!playerColor());const dest=canMove&&selected&&prefs.legalMoves&&!premoveAllowed()?c.moves({square:selected,verbose:true}).map(m=>m.to):[];const checks=boardGame.isCheck()?boardGame.board().flat().find(p=>p&&p.type==='k'&&p.color===boardGame.turn())?.square:null;
if(prefs.angled&&!fixed&&(!interactive||!laserGame()))return angledMarkup(display,{board:prefs.angledBoard,set:prefs.angledSet,flip,selected,dest,last:prefs.lastMove?lastMove:null,check:checks,queued:projected?.tiles,coords:prefs.showCoords,interactive:canMove,animate:prefs.animations&&!prefs.reduceFlash,id:'main-board',annotations:true,reviewBadge:reviewGrade&&lastMove?{square:lastMove.to,markup:reviewGradeBadge(reviewGrade,'review-board-badge')}:null});
const html=Array.from({length:64},(_,i)=>{const j=flip?63-i:i,fi=j%8,row=Math.floor(j/8),rank=8-row,sq='abcdefgh'[fi]+rank,p=display.get(sq),dark=(fi+row)%2===1,coordColor=dark?'on-dark':'on-light';return `<button type="button" class="square ${dark?'dark':'light'} ${selected===sq?'selected':''} ${projected?.tiles.has(sq)?'premove-square':''} ${prefs.lastMove&&lastMove&&(lastMove.from===sq||lastMove.to===sq)?'last':''} ${checks===sq?'check-square':''} ${laserTargeting&&laserReady()&&!laserTargetError(p,playerColor())?'laser-target':''} ${dest.includes(sq)&&p?'capture-dest':''}" data-square="${sq}" aria-label="${sq}${p?' '+p.color+p.type:''}" ${!canMove?'tabindex="-1"':''}>${prefs.showCoords&&i%8===0?`<span class="rank ${coordColor}">${rank}</span>`:''}${prefs.showCoords&&i>=56?`<span class="file ${coordColor}">${sq[0]}</span>`:''}${p?(interactive&&laserPawnAt(sq)?`<img class="piece laser-pawn ${p.color}" data-piece="${sq}" src="/pieces/laser-pawn.svg" alt="Transformed pawn" draggable="false">`:pieceHTML(p,{square:sq,draggable:canMove,set:fixed?.pieces})):''} ${dest.includes(sq)?'<span class="dot"></span>':''}${reviewGrade&&lastMove?.to===sq?reviewGradeBadge(reviewGrade,'review-board-badge'):''}</button>`;}).join('');return `<div class="board board-main textured-board ${boardGame.isCheck()?'board-check-alert':''}" ${boardAttr(fixed?.board)} id="main-board">${html}<svg id="board-annotations" class="board-annotations" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true"></svg></div>`;}
async function clickSquare(s){
  if(puzzle&&page==='puzzles')return clickPuzzle(s);
  if(result()||analysis||busy||page==='review'||page!=='game')return;
  const p=c.get(s);
  if(laserGame()&&playerColor()!==c.turn())return;
  if(laserGame()&&laserReady()){
    const own=laserOwn();
    if(own?.active&&own.first===s){laserTargeting=selected!==s;selected=laserTargeting?s:null;render();return;}
    if(own?.active&&selected===own.first&&p&&p.color!==playerColor()){
      const targetError=laserTargetError(p,playerColor());
      if(targetError){notice=targetError;render();return;}
      if(mode==='bot')return fireBotLaser(s);
      busy=true;laserTargeting=false;selected=null;
      try{await action('laser_fire',{game:gameId,target:s});}finally{busy=false;render();}
      return;
    }
    if(p?.color===playerColor())laserTargeting=false;
  }
  if(premoveAllowed()){
    const side=playerColor(),piece=visiblePiece(s);
    if(!selected&&queue.length&&queuePreview()?.tiles.has(s)&&piece?.color!==side)return cancelQueue();
    if(piece?.color===side){
      if(selected===s&&queue.some(m=>m.to===s))return cancelQueue();
      selected=selected===s?null:s;render();return;
    }
    if(selected&&visiblePiece(selected)?.color===side)queueMove(selected,s);
    return;
  }
  if(mode==='online'){
    const g=current();if(!g||g[c.turn()==='w'?'white':'black']!==currentUserName())return;
  }
  if(mode==='bot'&&c.turn()===botSide)return;
  if(p?.color===c.turn()){selected=selected===s?null:s;render();return;}
  if(!selected)return;
  const moves=c.moves({square:selected,verbose:true}).filter(m=>m.to===s);
  if(!moves.length){selected=null;render();return;}
  if(moves.length>1){promotionMoves=moves;render();return;}
  await playChosenMove(moves[0]);
}
async function playChosenMove(m){const {from,to,promotion}=m;promotionMoves=null;if(mode==='online'){busy=true;await action('move',{game:gameId,move:{from,to,promotion}});busy=false;selected=null;render();}else localMove({from,to,promotion});}
let reviewRun=0,reviewError='',reviewPending=false,reviewPhase='summary',reviewPlaying=false,reviewPlayTimer=null;
function reviewScore(){
 if(!analysis)return null;
 return reviewIndex<0?sfReviewJob?.result?.initial:analysis[reviewIndex]?.score;
}
let analysisLastScore=null;
function evaluationMarkup(score,flipped,previous=null){
 const display=evaluationBar(score||previous,flipped),pending=!score;
 const text=pending?'…':display.text;
 return `<div class="position-evaluation ${flipped?'black-bottom':'white-bottom'} ${pending?'eval-pending':''}" data-render-key="position-evaluation" role="img" aria-label="${esc(pending?'Analyzing position':display.description)}" title="${esc(pending?'Analyzing position':display.description)}"><div class="eval-bottom" style="height:${display.bottom.toFixed(2)}%" data-render-key="eval-fill"></div><span class="eval-center" aria-hidden="true"></span><span class="eval-value ${display.labelBottom?'eval-label-bottom':'eval-label-top'} ${display.whiteFavored?'eval-on-white':'eval-on-black'} ${text.length>5?'eval-compact':''}" data-render-key="eval-value">${text}</span></div>`;
}
async function analyze(){
 stopReviewPlayback();reviewPhase='summary';
 if(mode==='online'&&!result()){notice='Game review opens after the online match finishes.';return render();}
 const moves=mode==='online'?(current()?.moves||[]):practice?.kind==='chess'?practice.moves:c.history();
 if(!result()){notice='Finish the match before opening its review.';return render();}
 const url=matchPath();if(location.pathname+location.hash!==url)history.pushState(null,'',url);
 if(activeVariant()!=='standard'||!moves.length){
  try{analysis=replayChess(moves).rows;reviewPhase='guided';reviewIndex=analysis.length?analysis.length-1:-1;page='review';reviewPending=false;gameEndUI.dismissed=true;return render();}
  catch{return archiveUnavailable('The recorded moves could not be replayed.');}
 }
 const run=++reviewRun,serial=matchSerial;
 analysis=null;reviewPending=true;reviewError='';notice='';
 page='review';gameEndUI.dismissed=true;
 const job=reviewJob(moves);render();
 try{
  const out=await job.promise;
  if(run!==reviewRun||serial!==matchSerial||page!=='review')return;
  analysis=out.rows;reviewIndex=-1;reviewPhase='summary';coachQuestion='why';
 }catch(error){
  if(run!==reviewRun||serial!==matchSerial||page!=='review')return;
  reviewError='Stockfish could not finish this review. Check your connection and retry.';
 }finally{if(run===reviewRun&&serial===matchSerial&&page==='review'){reviewPending=false;render();}}
}
let analysisPosition=new Chess(),analysisRevision=0,analysisSelected=null,analysisFlip=false,analysisPromote=null,liveAnalysis=null;
function stopLiteAnalysis(){
 liveAnalysis?.controller.abort();if(liveAnalysis?.timer)clearTimeout(liveAnalysis.timer);liveAnalysis=null;
}
function currentAnalysisPosition(){
 return page==='analysis'?analysisPosition:null;
}
function scheduleLiteAnalysis(){
 const position=currentAnalysisPosition();
 if(!position){stopLiteAnalysis();analysisLastScore=null;return;}
 const fen=position.fen(),key=page+':'+fen+':'+position.history().join(' ');
 if(liveAnalysis?.key===key)return;
 stopLiteAnalysis();
 const next={key,fen,controller:new AbortController(),loading:true,result:null,error:false};
 liveAnalysis=next;
 next.timer=setTimeout(async()=>{
  try{
   const moves=position.history({verbose:true}),snapshot=new Chess(moves[0]?.before||position.fen());
   for(const move of moves)snapshot.move(move.san);
   next.result=await stockfishPosition(snapshot,{signal:next.controller.signal,onDownload:detail=>{
    if(liveAnalysis!==next||next.controller.signal.aborted)return;
    next.download=detail.percent;
    const caption=app.querySelector('[data-sf-loading]');if(caption)caption.textContent=detail.percent>=100?'Initializing engine…':'Downloading engine '+detail.percent+'%';
   },onFallback:()=>{
    if(liveAnalysis!==next||next.controller.signal.aborted)return;
    next.download=null;
    const caption=app.querySelector('[data-sf-loading]');if(caption)caption.textContent='Retrying engine…';
   }});
   if(liveAnalysis===next&&!next.controller.signal.aborted)analysisLastScore=next.result.score;
  }catch(e){if(!next.controller.signal.aborted)next.error=true;}
  finally{
   if(liveAnalysis===next&&!next.controller.signal.aborted){next.loading=false;render();}
  }
 },120);
}
function liteAnalysisPanel(position){
 const reviewing=page==='review'&&analysis, state=liveAnalysis?.fen===position.fen()?liveAnalysis:null,score=reviewing?reviewScore():state?.result?.score;
 const pv=score?sanLine(position.fen(),score.pv||[]).join(' '):'';
 const engine=reviewing?(sfReviewJob?.result?.engine||SF_FULL):SF_LITE;
 return `<section class="sf-live-panel" aria-live="polite"><div class="sf-title"><strong>${esc(engine)}</strong>${score?`<span class="sf-depth">Depth ${score.depth}</span>`:''}</div>
 ${!reviewing&&state?.error?'<p>Stockfish could not start. Check your connection or reload the page. <button type="button" class="quiet" data-sf-action="retry">Retry</button></p>':score?`<div class="sf-score"><strong>${evaluationBar(score).text}</strong><small>${score.terminal==='mate'?'Checkmate · ':''}White's perspective</small></div><div class="sf-line">${esc(pv||'Game over')}</div>`:`<p class="muted" data-sf-loading>${state?.download!=null&&state.download<100?'Downloading engine '+state.download+'%':'Analyzing position…'}</p>`}
 <small class="sf-license"><a href="/stockfish/SOURCE.txt" target="_blank" rel="noopener">Engine source and license</a> · <a href="/stockfish/COPYING.txt" target="_blank" rel="noopener">GPLv3</a></small></section>`;
}
function analysisLayout(){
 const board=analysisPosition,dest=analysisSelected?board.moves({square:analysisSelected,verbose:true}).map(m=>m.to):[];
 const squares=Array.from({length:64},(_,i)=>{
  const j=analysisFlip?63-i:i,file=j%8,rank=8-Math.floor(j/8),sq='abcdefgh'[file]+rank,p=board.get(sq),dark=(file+Math.floor(j/8))%2===1;
  return `<button type="button" class="square ${dark?'dark':'light'} ${analysisSelected===sq?'selected':''} ${dest.includes(sq)&&p?'capture-dest':''}" data-sf-square="${sq}" data-square="${sq}" aria-label="${sq}${p?' '+p.color+p.type:''}">${prefs.showCoords&&i%8===0?`<span class="rank ${dark?'on-dark':'on-light'}">${rank}</span>`:''}${prefs.showCoords&&i>=56?`<span class="file ${dark?'on-dark':'on-light'}">${sq[0]}</span>`:''}${p?pieceHTML(p,{square:sq}):''}${dest.includes(sq)?'<span class="dot"></span>':''}</button>`;
 }).join('');
 return `<div class="play-grid sf-analysis-grid"><div class="game-main"><div class="board-topline"><div class="board-crumb">${ico('chart',16)} ANALYSIS BOARD</div>${pill(board.turn()==='w'?'White to move':'Black to move')}</div><div class="evaluation-board">${evaluationMarkup(liveAnalysis?.fen===board.fen()?liveAnalysis.result?.score:null,analysisFlip,analysisLastScore)}<div class="board board-main textured-board sf-analysis-board" ${boardAttr()}>${squares}</div></div>
 ${analysisPromote?`<div class="sf-promotion">Promote to ${['q','r','b','n'].map(type=>`<button data-sf-promote="${type}" aria-label="${pieceLabels[type]}">${pieceHTML({color:board.turn(),type})}</button>`).join('')}</div>`:''}</div>
 <section class="playpanel sf-analysis-controls"><div class="panel-name">Position analysis</div><div class="panel-inset">${liteAnalysisPanel(board)}<div class="sf-actions"><button data-sf-action="undo" ${!board.history().length?'disabled':''}>Undo</button><button data-sf-action="flip">Flip board</button><button data-sf-action="reset">Reset</button></div><label class="sf-fen-label">Load a position (FEN)<input id="sf-fen" placeholder="Paste FEN" autocomplete="off"></label><button class="subdued-btn full" data-sf-action="load">Load position</button><h3>Moves</h3><div class="sf-history">${esc(board.history().join(' ')||'No moves yet')}</div></div></section></div>`;
}
function analysisSquare(sq){
 const board=analysisPosition,p=board.get(sq);
 analysisPromote=null;
 if(analysisSelected){
  const moves=board.moves({square:analysisSelected,verbose:true}).filter(m=>m.to===sq);
  if(moves.length){
   if(moves.some(m=>m.promotion)){analysisPromote={from:analysisSelected,to:sq};return render();}
   board.move(moves[0]);analysisSelected=null;return render();
  }
 }
 analysisSelected=p?.color===board.turn()&&analysisSelected!==sq?sq:null;render();
}
function handleSfAction(action){
 if(action==='retry'){stopLiteAnalysis();return render();}
 if(action==='from-review'&&page==='review'&&analysis){analysisPosition=new Chess(getBoardState().fen());analysisRevision++;analysisSelected=null;analysisPromote=null;analysisFlip=flip;return navigate('analysis');}
 if(page!=='analysis')return;
 if(action==='flip'){analysisFlip=!analysisFlip;return render();}
 if(action==='reset'){analysisPosition=new Chess();analysisRevision++;}
 if(action==='undo')analysisPosition.undo();
 if(action==='load'){
  try{analysisPosition=new Chess(document.querySelector('#sf-fen').value.trim());analysisRevision++;notice='';}
  catch{notice='Enter a valid chess FEN.';return render();}
 }
 analysisSelected=null;analysisPromote=null;render();
}
// Tactical challenge modes are local to this browser and never alter online Elo.
const challengeShuffle=items=>items.slice().sort(()=>Math.random()-.5);
const challengeToday=()=>new Date().toISOString().slice(0,10);
const dailyPuzzleIndex=()=>Math.floor(Date.parse(challengeToday()+'T00:00:00Z')/86400000)%puzzles.length;
function challengePool(category=challengeCategory,difficulty=challengeDifficulty){
  return puzzles.map((_,i)=>i).filter(i=>
    (category==='all'||puzzles[i].category===category)&&
    (difficulty==='all'||puzzles[i].difficulty===difficulty));
}
function initializePuzzle(){
  const item=puzzles[puzzleIndex];if(!item)return;
  puzzle=new Chess(item.fen);puzzleSolved=false;puzzleNotice='';puzzleHintUsed=false;puzzleMistake=false;selected=null;
}
function startChallenges(mode='practice'){
  challengeSessionId++;
  challengeMode=mode;challengeScore=0;challengeMisses=0;challengeStreak=0;challengeEnded=false;
  challengeDailyDate=challengeToday();challengeExpiresAt=mode==='rush'?Date.now()+180000:0;
  if(mode==='daily'){
    challengeOrder=[dailyPuzzleIndex()];
  }else if(mode==='path')challengeOrder=checkpointIndices(learningCheckpoint);
  else if(mode==='practice')challengeOrder=challengePool();
  else challengeOrder=challengeShuffle(puzzles.map((_,i)=>i));
  challengeCursor=0;puzzleIndex=challengeOrder[0]??0;
  initializePuzzle();
}
function selectChallengePuzzle(i){
  if(challengeMode!=='practice')return;
  const at=challengeOrder.indexOf(i);if(at<0)return;
  challengeSessionId++;challengeCursor=at;challengeEnded=false;puzzleIndex=i;initializePuzzle();
}
function finishChallenges(){
  if(challengeEnded)return;
  challengeEnded=true;challengeSessionId++;
  if(challengeMode==='rush')challengeStats.bestRush=Math.max(challengeScore,challengeStats.bestRush);
  if(challengeMode==='survival')challengeStats.bestSurvival=Math.max(challengeScore,challengeStats.bestSurvival);
  saveChallengeStats();
}
function nextChallenge(){
  if(challengeEnded)return;
  challengeSessionId++;
  if(challengeMode==='daily'){finishChallenges();return;}
  challengeCursor++;
  if(challengeCursor>=challengeOrder.length){
    if(challengeMode==='rush'){
      challengeOrder=challengeShuffle(puzzles.map((_,i)=>i));challengeCursor=0;
    }else{finishChallenges();return;}
  }
  puzzleIndex=challengeOrder[challengeCursor];initializePuzzle();
}
function recordChallengeSolved(){
  const item=puzzles[puzzleIndex];
  if(!challengeStats.solved.includes(item.id))challengeStats.solved.push(item.id);
  challengeStats.totalSolved++;
  if(challengeMode==='daily')challengeStats.lastDaily=challengeDailyDate;
  challengeScore++;challengeStreak++;saveChallengeStats();
  if(challengeMode==='path'&&learningCheckpoint&&challengeCursor===challengeOrder.length-1&&challengeScore===challengeOrder.length){
    saveCheckpoint(learningCheckpoint);challengeEnded=true;
  }
}
function handleWrongChallenge(){
  puzzleMistake=true;challengeStreak=0;
  if(challengeMode==='rush'||challengeMode==='survival'){
    challengeMisses++;
    if(challengeMisses>=3){puzzleNotice='Three misses — challenge finished.';finishChallenges();return;}
    puzzleNotice=`Not that move. ${3-challengeMisses} chances left.`;
  }else puzzleNotice='That is not the answer. Try a different move.';
}
function clickPuzzle(s){
  if(!puzzle||challengeEnded||puzzleSolved)return;
  if(challengeMode==='rush'&&challengeExpiresAt<=Date.now()){finishChallenges();render();return;}
  const piece=puzzle.get(s);
  if(piece?.color===puzzle.turn()){selected=selected===s?null:s;return render();}
  if(!selected)return;
  const choices=puzzle.moves({square:selected,verbose:true}).filter(m=>m.to===s);
  if(!choices.length){selected=null;puzzleNotice='Choose a legal destination.';return render();}
  const item=puzzles[puzzleIndex];
  const exact=choices.find(m=>m.from+m.to+(m.promotion||'')===item.solution);
  const move=exact||choices.find(m=>m.promotion==='q')||choices[0];
  const made=puzzle.move({from:move.from,to:move.to,promotion:move.promotion});
  // In mate challenges, any legal checkmating move is accepted as a solution.
  const solved=(made.from+made.to+(made.promotion||''))===item.solution||
    (item.category==='mate'&&puzzle.isCheckmate());
  if(solved){
    puzzleSolved=true;puzzleNotice=item.explanation;recordChallengeSolved();
    if(challengeMode==='rush'||challengeMode==='survival'){
      const session=challengeSessionId;
      setTimeout(()=>{
        if(challengeSessionId!==session||page!=='puzzles'||challengeEnded)return;
        nextChallenge();render();
      },700);
    }
  }else{puzzle.undo();handleWrongChallenge();}
  selected=null;render();
}
function updateChallengeTimer(){
  if(page!=='puzzles'||challengeMode!=='rush'||challengeEnded)return;
  const remaining=Math.max(0,challengeExpiresAt-Date.now());
  const el=document.querySelector('#challenge-countdown');if(el)el.textContent=timeText(remaining);
  if(remaining<=0){finishChallenges();render();}
}
function challengeModeSummary(){
  if(challengeMode==='rush')return 'Solve as many positions as you can in 3 minutes. Three wrong moves end the run.';
  if(challengeMode==='survival')return 'How far can you go with just three chances?';
  if(challengeMode==='daily')return 'A new position every day at midnight UTC.';
  return 'Find the best move at your own pace.';
}
function challengeSelector(){
  const modes=[['practice','Practice','puzzle'],['rush','Puzzle Rush','bolt'],['survival','Survival','trophy'],['daily','Daily','clock']];
  return `<div class="challenge-tabs" role="group" aria-label="Challenge modes">${modes.map(([id,name,ic])=>`<button class="challenge-tab ${challengeMode===id?'active':''}" data-challenge-mode="${id}" aria-pressed="${challengeMode===id}">${ico(ic,17)} ${name}</button>`).join('')}</div>`;
}
function challengeHeader(){
  return `<section class="challenge-hero"><div><h2>Puzzle stats</h2><p>${challengeModeSummary()}</p></div><div class="challenge-hero-stats"><span>${ico('sparkle',17)} <strong>${challengeStats.solved.length}/${puzzles.length}</strong><small>Solved</small></span><span>${ico('trophy',17)} <strong>${challengeStats.bestRush}</strong><small>Rush best</small></span><span>${ico('bolt',17)} <strong>${challengeStats.bestSurvival}</strong><small>Survival best</small></span></div></section>`;
}
let puzzleBrowserOpen=false;
function challengeFilters(){
  const filters=Object.entries(challengeCategories).map(([id,name])=>`<button class="challenge-filter ${challengeCategory===id?'chosen':''}" data-challenge-category="${id}" aria-pressed="${challengeCategory===id}" ${challengePool(id,challengeDifficulty).length?'':'disabled title="No puzzles at this level"'}>${name}</button>`).join('');
  const levels=Object.entries(challengeDifficulties).map(([id,name])=>`<button class="challenge-filter ${challengeDifficulty===id?'chosen':''}" data-challenge-difficulty="${id}" aria-pressed="${challengeDifficulty===id}" ${challengePool(challengeCategory,id).length?'':'disabled title="No puzzles for this tactic"'}>${name}</button>`).join('');
  const filtered=challengeOrder;
  return `<div class="challenge-library">
  <button type="button" class="puzzle-picker" data-toggle-puzzles aria-controls="puzzle-options" aria-expanded="${puzzleBrowserOpen}"><strong>${esc(puzzles[puzzleIndex].title)}</strong><span>Browse puzzles ${ico('chevron',16)}</span></button>
  <div id="puzzle-options" ${puzzleBrowserOpen?'':'hidden'}><div class="challenge-filter-row">${filters}</div><div class="challenge-filter-row">${levels}</div><div data-scroll-region="challenge-library" class="challenge-card-grid" aria-label="Choose a tactical challenge">${filtered.map((idx,i)=>{
    const q=puzzles[idx],done=challengeStats.solved.includes(q.id);
    return `<button class="challenge-card ${idx===puzzleIndex?'active':''} ${done?'solved':''}" data-challenge-puzzle="${idx}" aria-label="${esc(q.title)}, ${esc(challengeDifficulties[q.difficulty])}, ${done?'completed':'not completed'}"><span class="challenge-card-number">${String(i+1).padStart(2,'0')}</span><span class="challenge-card-mark">${done?ico('check',17):ico(q.category==='mate'?'trophy':q.category==='fork'?'bolt':'game',17)}</span><span class="challenge-card-title">${esc(q.title)}</span><small>${esc(challengeDifficulties[q.difficulty])}</small></button>`;
  }).join('')}</div></div></div>`;
}
// Shared chess clock presets used by both the home page and match settings.
const times=[
  {group:'Bullet',ico:'bolt',items:[[1,0],[1,1],[2,1]]},
  {group:'Blitz',ico:'bolt',items:[[3,0],[3,2],[5,0],[5,3]]},
  {group:'Rapid',ico:'clock',items:[[10,0],[10,5],[15,10],[20,0],[30,0],[60,0]]}
];
function timeName(m,i){return i?`${m} + ${i}`:`${m} min`;}
const quickTimes=[[1,0],[3,0],[5,0],[10,0],[15,0],[30,0]];
function timePicker(){
 const quickSelected=quickTimes.some(([m,i])=>prefs.minutes===m&&prefs.increment===i);
 const advancedLabel=quickSelected?'Advanced time controls':`Advanced · ${timeName(prefs.minutes,prefs.increment)}`;
 return `<div class="time-picker"><div class="time-grid time-quick-grid" role="group" aria-label="Common game times">${quickTimes.map(([m,i])=>`<button aria-pressed="${prefs.minutes===m&&prefs.increment===i}" class="time-chip ${prefs.minutes===m&&prefs.increment===i?'selected':''}" data-minutes="${m}" data-increment="${i}">${timeName(m,i)}</button>`).join('')}</div><button type="button" class="time-advanced-toggle" data-do="toggleAdvancedTime" aria-expanded="${advancedTimeExpanded}" aria-controls="advanced-time-options"><span>${ico('clock',15)} ${advancedTimeExpanded?'Hide advanced options':advancedLabel}</span>${ico('chevron',15)}</button>${advancedTimeExpanded?`<div class="time-advanced-panel" id="advanced-time-options">${times.map(t=>`<div class="time-group"><p>${ico(t.ico,14)} ${t.group}</p><div class="time-grid">${t.items.map(([m,i])=>`<button aria-pressed="${prefs.minutes===m&&prefs.increment===i}" class="time-chip ${prefs.minutes===m&&prefs.increment===i?'selected':''}" data-minutes="${m}" data-increment="${i}">${timeName(m,i)}</button>`).join('')}</div></div>`).join('')}<div class="time-custom"><p>Custom time</p><div class="twoinputs"><label>Minutes<input type="number" id="minutes" min="1" max="60" value="${prefs.minutes}"></label><label>Increment (sec)<input type="number" id="increment" min="0" max="30" value="${prefs.increment}"></label></div></div></div>`:''}</div>`;}
function variantIcon(v){return `<span class="mode-art" style="--art-bg:${v.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${v.icon}</svg></span>`;}
function variantStatus(){const variant=activeVariant();if(variant==='threecheck'){const checks=checkCount(c);return `<div class="variant-status"><strong>Checks delivered</strong><div>${['w','b'].map(side=>`<span>${side==='w'?'White':'Black'} <b>${checks[side]}/3</b> <i>${'●'.repeat(Math.min(3,checks[side]))}${'○'.repeat(Math.max(0,3-checks[side]))}</i></span>`).join('')}</div></div>`;}return variant==='hill'?'<div class="variant-status">Reach d4, e4, d5 or e5 with your king to win.</div>':'';}
function gameTypePicker(){return `<div class="game-dropdown"><button type="button" class="menu-select" data-do="toggleVariants" aria-expanded="${showVariants}">${ico('game',16)} ${esc(variantName(chosenVariant))} ${ico('chevron',16)}</button>${showVariants?`<div class="variant-options"><button class="variant-item ${chosenVariant==='standard'?'selected':''}" data-game-variant="standard">${ico('game',16)} Standard chess</button>${VARIANTS.filter(v=>(v.ready||(['bots','local'].includes(page)&&customModes.includes(v.id)))&&(page!=='local'||v.id!=='laser')).map(v=>`<button class="variant-item ${chosenVariant===v.id?'selected':''}" data-game-variant="${v.id}">${variantIcon(v)} ${esc(v.name)} <span>Casual</span></button>`).join('')}</div>`:''}</div>`;}
function matchTabs(){return `<div class="tabbar game-tabs"><button class="${gameTab==='new'?'active':''}" data-game-tab="new">${ico('game',17)}<span>New game</span></button><button class="${gameTab==='games'?'active':''}" data-game-tab="games">${ico('history',17)}<span>Games</span></button><button class="${gameTab==='players'?'active':''}" data-game-tab="players">${ico('users',17)}<span>Players</span></button></div>`;}
function playMenuCard(target,title,description,icon,color){
 return `<button type="button" class="play-menu-card" ${target.startsWith('pane:')?'data-play-pane="'+target.slice(5)+'"':'data-page="'+target+'"'}><span class="menu-emblem" style="--emblem-color:${color}">${ico(icon,30)}</span><span><strong>${title}</strong><small>${description}</small></span><span class="menu-next">${ico('arrow',15)}</span></button>`;
}
function playHub(){const invites=(state?.tournaments||[]).filter(t=>t.status==='lobby'&&!t.accepted.includes(getMe()?.name)).length;const variantInvites=(state?.variantRooms||[]).filter(r=>r.status==='lobby'&&!r.accepted.includes(getMe()?.name)).length;return `<div class="panel-inset play-hub-list">
 ${playMenuCard('bots','Play a bot','Choose a rating and style','robot','#92b3cf')}
 ${playMenuCard('pane:friend','Play a friend','Send a private challenge','friends','#d8b68c')}
 ${playMenuCard('local','Play in person','Two players on one device','game','#b0c7a0')}
 ${playMenuCard('analysis','Analysis board','Explore positions with Stockfish','chart','#94b7c5')}
 ${playMenuCard('tournaments','Tournaments',invites?`${invites} pending tournament ${invites===1?'invitation':'invitations'}`:'Compete in a private knockout','trophy','#d4b365')}
 ${playMenuCard('variants','Chess variants',variantInvites?`${variantInvites} pending variant ${variantInvites===1?'invitation':'invitations'}`:'Explore different rules','game','#a8c98e')}
 <div class="play-hub-links">${go('history',ico('history',16)+' Game history','quiet')}${go('leaderboard',ico('trophy',16)+' Leaderboard','quiet')}${go('friends',ico('eye',16)+' Spectate friends','quiet')}</div>
 </div>`;}
function playBack(to,title){return `<div class="play-subhead"><button class="quiet" data-play-pane="${to}" aria-label="Go back">${ico('back',20)}</button><strong>${title}</strong><span></span></div>`;}
function friendOptions(){
 const me=getMe(),friends=me?.friends||[],needle=slug(targetDraft);
 const matches=(friendMode==='friend'?friends:(state?.players||[]).map(p=>p.name).filter(n=>n!==me?.name));
 return `${playBack('options','Play a Friend')}<div class="panel-inset friend-play-pane">${!me?`<p class="minor-hint">Sign in to invite your friends.</p>${go('login','Sign in','primary full')}`: `<label class="panel-caption" for="play-friend-type">OPPONENT</label><select id="play-friend-type"><option value="friend" ${friendMode==='friend'?'selected':''}>Friend</option><option value="username" ${friendMode==='username'?'selected':''}>Search username</option></select><label class="player-search">${ico('search',17)}<input id="play-friend-search" value="${esc(targetDraft)}" placeholder="Search by username" autocomplete="off"></label><div class="friend-picker-label">${friendMode==='friend'?'Friends':'Players'} <span>${matches.length}</span></div><div class="friend-picker-list" data-scroll-region="friend-picker">${matches.map(n=>`<button class="friend-select-row" data-pick-friend="${esc(n)}" ${needle&&!n.includes(needle)?'hidden':''}>${userAvatar(n)}<span><strong>${esc(n)}</strong><small>${rating(n)} Elo · ${presenceText(n)}</small></span>${ico('arrow',15)}</button>`).join('')||'<p class="muted">No friends yet.</p>'}</div>${go('friends','Manage friends','quiet full')}`}</div>`;
}
function friendChallengePanel(){
 const me=getMe(),name=slug(targetDraft);
 if(!me||!name||name===me.name)return friendOptions();
 const color=['white','random','black'].includes(prefs.color)?prefs.color:'random';
 const minutes=prefs.minutes,increment=prefs.increment;
 const speed=minutes*60+increment*40,kind=speed<180?'Bullet':speed<600?'Blitz':speed<3600?'Rapid':'Classical';
 const colorIcon=side=>side==='random'?'<span class="challenge-random-mark">?</span>':pieceHTML({color:side==='white'?'w':'b',type:'k'},{set:DEFAULT_PIECES});
 return `${playBack('friend','Play vs')}<div class="panel-inset friend-challenge-pane">
 <div class="challenge-opponent">${userAvatar(name,true)}<strong>${esc(name)} <span>(${rating(name)})</span></strong><small>${presenceText(name)}</small></div>
 <div class="challenge-game-type"><label class="challenge-field-label">Game Type</label>${gameTypePicker()}</div>
 <div class="challenge-time"><button class="menu-select" data-do="toggleTime" aria-expanded="${timeExpanded}">${ico('clock',20)} <span>${timeName(minutes,increment)} (${kind})</span> ${ico('chevron',16)}</button>${timeExpanded?timePicker():''}</div>
 <label class="switchline challenge-rated"><strong>Rated</strong><input id="rated" type="checkbox" class="switch" ${chosenVariant==='standard'&&prefs.rated?'checked':''} ${chosenVariant!=='standard'?'disabled':''}><span class="switch-track"></span></label>
 ${chosenVariant!=='standard'?'<p class="minor-hint">Variant games are casual.</p>':''}
 <div class="challenge-color-line"><span>I play as</span><div class="challenge-color-options" role="group" aria-label="Play as">${['white','random','black'].map(side=>`<button type="button" class="challenge-color ${side} ${side===color?'selected':''}" data-challenge-color="${side}" aria-label="${side[0].toUpperCase()+side.slice(1)}" aria-pressed="${side===color}" title="${side[0].toUpperCase()+side.slice(1)}">${colorIcon(side)}</button>`).join('')}</div></div>
 <button class="primary full big-start challenge-send" data-do="challenge">Send Challenge</button>
 <button class="subdued-btn full challenge-link" data-do="challengeLink"><svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2"/></svg> Challenge Link</button>
 </div>`;
}
function newGamePanel(){const me=getMe(),selected=state?.players?.some(p=>p.name===slug(targetDraft)&&p.name!==me?.name);
 if(playPane==='hub')return playHub();
 if(playPane==='friend')return friendOptions();
 if(playPane==='friend-challenge')return friendChallengePanel();
 return `${playBack('hub','New game')}<div class="panel-inset play-game-options">
 <button class="menu-select" data-do="toggleTime" aria-expanded="${timeExpanded}">${ico('clock',19)} ${timeName(prefs.minutes,prefs.increment)} ${ico('chevron',16)}</button>${timeExpanded?timePicker():''}
 <button class="primary full big-start" data-do="${selected?'challenge':'chooseFriend'}">${selected?'Challenge '+esc(slug(targetDraft)):'Start Game'}</button>
 <button class="subdued-btn full" data-play-pane="friend">${ico('friends',19)} Play a Friend</button>
 <button class="subdued-btn full" data-do="toggleCustomChallenge">${ico('game',18)} Custom Challenge ${ico('chevron',14)}</button>
 ${showCustomChallenge?`<div class="custom-challenge-options"><label class="panel-caption">GAME TYPE</label>${gameTypePicker()}<label>Play as<select id="color">${['random','white','black'].map(color=>`<option value="${color}" ${prefs.color===color?'selected':''}>${color[0].toUpperCase()+color.slice(1)}</option>`).join('')}</select></label><label class="switchline"><strong>Rated match</strong><input id="rated" type="checkbox" class="switch" ${chosenVariant==='standard'&&prefs.rated?'checked':''} ${chosenVariant!=='standard'?'disabled':''}><span class="switch-track"></span></label>${chosenVariant!=='standard'?'<p class="minor-hint">Variant games are casual.</p>':''}${me?'<button class="subdued-btn full" data-do="challengeLink">Create invitation link</button>':go('login','Sign in','quiet full')}</div>`:''}
 ${go('tournaments',ico('trophy',18)+' Tournaments','subdued-btn full')}
 </div>`;
}
let showCustomChallenge=false;
function variantLibrary(){
 const selected=variantById(variantDetail)||VARIANTS[0];
 return `<div class="playpanel variant-library"><div class="panel-name"><button class="quiet" data-page="play" aria-label="Back to Play">${ico('back',19)}</button>Chess variants</div><div class="panel-inset" data-scroll-region="variant-library"><label class="player-search">${ico('search',17)}<input id="variant-search" placeholder="Search variants" value="${esc(variantFilter)}"></label><div class="variant-catalog">${VARIANTS.map(v=>`<button aria-pressed="${v.id===selected.id}" class="variant-catalog-row ${v.id===selected.id?'selected':''}" data-variant-detail="${v.id}" ${variantFilter&&!v.name.toLowerCase().includes(variantFilter.toLowerCase())?'hidden':''}>${variantIcon(v)}<span><strong>${esc(v.name)}</strong><small>${esc(v.summary)}</small></span><small class="variant-availability">${v.ready||customModes.includes(v.id)?'Play':'Rules'}</small></button>`).join('')}</div><div class="variant-detail"><h3>${esc(selected.name)}</h3><p>${esc(selected.rules)}</p>${selected.ready||customModes.includes(selected.id)?`<div class="variant-actions"><button class="primary full" data-variant-start="${selected.id}:friend">Play a friend</button><button class="subdued-btn full" data-variant-start="${selected.id}:bots">Play bots</button>${selected.id!=='laser'?'<button class="quiet full" data-variant-start="'+selected.id+':local">Local chess</button>':''}</div>`:'<p class="minor-hint">Rules preview · playable engine not yet implemented.</p>'}${selected.source?`<a href="${esc(selected.source)}" target="_blank" rel="noopener noreferrer">Full rules ↗</a>`:''}</div><div class="variant-watch-section"><h3>${ico('eye',16)} Watch ${esc(selected.name)}</h3>${variantWatchList(selected.id,true)}<h3 class="sectiontitle">All live variants</h3>${variantWatchList(null,true)}</div>${customRoomLinks()}</div></div>`;
}

// Fixed-design custom games. The regular board and piece preference keys are deliberately unused.
const customPalettes={
 '960':['#e5dfce','#8b8876','#d8b96e',DEFAULT_PIECES],
 crazyhouse:['#dce8da','#628377','#e4c878',DEFAULT_PIECES],
 atomic:['#ead8c9','#a16e63','#f3ae6c',DEFAULT_PIECES],
 horde:['#e5dcc3','#9b8966','#e8c57b',DEFAULT_PIECES],
 racing:['#d9e5eb','#66879d','#d2df91',DEFAULT_PIECES],
 antichess:['#e4dced','#8b759e','#f1c58b',DEFAULT_PIECES],
 fourplayer:['#dddcd5','#8d938f','#e6d27e',DEFAULT_PIECES],
 bughouse:['#dce4d1','#71906b','#f0d07e',DEFAULT_PIECES]
};
const customSeatColor=['#e36c68','#79a9e4','#e7c568','#83bd86'];
function customSeatLabel(variant,seat){return variant==='fourplayer'?['Red','Blue','Yellow','Green'][seat]:variant==='bughouse'?['A · White','A · Black','B · White','B · Black'][seat]:seat===0?'White':'Black';}
function customSeatBadge(variant,seat){return variant==='fourplayer'?customSeatColor[seat]:seat%2===0?'#f0ebd9':'#8b9293';}
function customPreview(id){if(!customPreviews.has(id))customPreviews.set(id,newCustomGame(id));return customPreviews.get(id);}
function getCustomRoom(){return customRoomId?(state?.variantRooms||[]).find(r=>r.id===customRoomId):customLocal;}
function customCanPlay(room,index){
 if(page!=='variant-room'||!room||room.status!=='running'||customBusy)return false;
 const seat=boardSeat(room,index,room.position.boards[index].turn);
 return customRoomId?room.players[seat]===getMe()?.name:room.botMode?seat===0:true;
}
function customPiece(piece,variant){const fixedSet=customPalettes[variant][3],color=variant==='fourplayer'?'w':piece.s===0?'w':'b';return '<img draggable="false" class="custom-piece '+color+(variant==='fourplayer'?' seat-'+piece.s:'')+'" alt="" src="'+pieceSrc({color,type:piece.r},fixedSet)+'">';}
function customBoard(position,index,room=null,preview=false){
 const b=position.boards[index],variant=position.id,[light,dark,accent]=customPalettes[variant];
 const canMove=!preview&&customCanPlay(room,index),chosen=customSelection?.board===index&&canMove?customSelection:null;
 const legal=chosen?customLegal(b).filter(m=>chosen.drop?m.drop===chosen.drop:m.from===chosen.from):[];
 const turnSeat=boardSeat(room||{variant},index,b.turn),isFour=b.n===14;
 const ownSeat=!preview&&customRoomId&&room?room.players.indexOf(getMe()?.name):-1;
 const rotate=!isFour&&variant!=='racing'&&ownSeat>=0&&(variant==='bughouse'?ownSeat%2:ownSeat)===1&&(variant!=='bughouse'||Math.floor(ownSeat/2)===index);
 const cells=Array.from({length:b.n*b.n},(_,i)=>{
  const j=rotate?b.n*b.n-1-i:i,x=j%b.n,y=Math.floor(j/b.n),p=b.cells[j],voidSquare=isFour&&(x<3||x>10)&&(y<3||y>10);
  if(voidSquare)return '<span class="custom-void"></span>';
  const target=legal.some(m=>m.to===j),last=b.last&&(b.last.from===j||b.last.to===j),selected=chosen?.from===j;
  const finish=variant==='racing'&&y===0,check=p?.r==='k'&&p.s===b.turn&&customChecked(b,b.turn);
  const side=isFour?(y>=11?0:x<=2?1:y<=2?2:x>=11?3:null):null;
  const squareName=String.fromCharCode(97+x)+(b.n-y);
  const inner=(p?customPiece(p,variant):'')+(target?'<i class="custom-target'+(p?' occupied':'')+'"></i>':'')+(!isFour&&i%b.n===0?'<small class="custom-rank">'+(b.n-y)+'</small>':'')+(!isFour&&i>=b.n*(b.n-1)?'<small class="custom-file">'+String.fromCharCode(97+x)+'</small>':'');
  const classes='custom-square '+((x+y)%2?'custom-dark':'custom-light')+(last?' custom-last':'')+(selected?' custom-selected':'')+(finish?' custom-finish':'')+(check?' custom-check':'')+(side!==null?' custom-arm-'+side:'');
  return preview?'<span class="'+classes+'" data-custom-square="'+j+'">'+inner+'</span>':'<button type="button" class="'+classes+'" data-custom-board="'+index+'" data-custom-square="'+j+'" aria-label="'+squareName+(p?' '+customSeatLabel(variant,boardSeat(room,index,p.s))+' '+pieceLabels[p.r]:'')+'" '+(!canMove?'disabled':'')+'>'+inner+'</button>';
 }).join('');
 const pockets=['crazyhouse','bughouse'].includes(variant)?[1,0].map(side=>{
  const seat=boardSeat(room||{variant},index,side);
  return '<div class="custom-pocket"><span>'+esc(room?.players[seat]||customSeatLabel(variant,seat))+' reserve</span><div>'+['p','n','b','r','q'].map(role=>{const count=b.pockets[side][role],on=chosen?.drop===role&&side===b.turn;return '<button type="button" class="custom-reserve'+(on?' selected':'')+'" data-custom-board="'+index+'" data-custom-drop="'+role+'" aria-label="Drop '+pieceLabels[role]+'" '+(!canMove||!count||side!==b.turn?'disabled':'')+'>'+customPiece({s:side,r:role},variant)+'<b>'+count+'</b></button>';}).join('')+'</div></div>';
 }):[];
 return '<section class="custom-board-block"><div class="custom-board-top"><strong>'+(variant==='bughouse'?'Board '+(index===0?'A':'B'):esc(variantName(variant)))+'</strong><span>'+(preview&&!room?(variant==='960'?'Example starting position':'Starting position'):esc(customSeatLabel(variant,turnSeat))+' to move')+'</span></div>'+(pockets[0]||'')+'<div class="custom-board '+(isFour?'custom-cross':'')+'" data-feedback-board="'+index+'" data-board-orientation="'+(rotate?'flipped':'normal')+'" style="--custom-n:'+b.n+';--custom-light:'+light+';--custom-dark:'+dark+';--custom-accent:'+accent+'">'+cells+'</div>'+(pockets[1]||'')+'</section>';
}
function customPreviewBoards(id){const p=customPreview(id);return '<div class="custom-preview"><div class="custom-fixed-label">'+ico('lock',15)+' Fixed variant board</div><div class="custom-boards '+(id==='bughouse'?'dual':'')+'">'+p.boards.map((_,i)=>customBoard(p,i,null,true)).join('')+'</div></div>';}
function customLibraryLayout(){return '<div class="play-grid custom-library-layout mobile-play-preview"><div class="game-main">'+customPreviewBoards(variantDetail)+'</div>'+variantLibrary()+'</div>';}
function customRoomLinks(){
 const rooms=state?.variantRooms||[];if(!rooms.length)return '';
 return '<div class="custom-room-list"><h3>Your variant rooms</h3>'+[...rooms].reverse().slice(0,20).map(r=>'<button class="tournament-list-row" data-custom-room="'+esc(r.id)+'">'+variantIcon(variantById(r.variant))+'<span><strong>'+esc(variantName(r.variant))+'</strong><small>'+esc(r.status==='lobby'&&!r.accepted.includes(getMe()?.name)?'Invitation from '+r.host:r.status)+' · '+r.players.length+' players</small></span>'+ico('arrow',16)+'</button>').join('')+'</div>';
}
const variantBotSelections={};
function variantBotPicker(count){return '<div class="variant-bot-picks">'+Array.from({length:count-1},(_,i)=>{const seat=i+1,bot=getBot(variantBotSelections[seat]||selectedBotId);return '<label>'+esc(customSeatLabel(customChoice,seat))+' bot<select id="variant-bot-'+seat+'">'+BOTS.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===bot.id?'selected':'')+'>'+esc(b.name)+' · '+b.elo+' Elo</option>').join('')+'</select></label>';}).join('')+'<p class="minor-hint">Each bot uses its own skill level and variant strategy.</p></div>';}
function customSetupView(){
 const v=variantById(customChoice),count=seatCount(customChoice),me=getMe(),friends=[...new Set(me?.friends||[])].filter(n=>n!==me.name);
 const options=[['local','Local chess'],['bots','Play bots'],['friend','Play friends']];
 return '<div class="play-grid custom-library-layout mobile-play-preview"><div class="game-main">'+customPreviewBoards(customChoice)+'</div><section class="playpanel custom-setup"><div class="panel-name">'+variantIcon(v)+' '+esc(v.name)+'</div><div class="panel-inset"><button class="quiet" data-page="variants">'+ico('back',16)+' Variants</button><p class="muted">'+esc(v.rules)+'</p>'+(customChoice==='960'?'<p class="minor-hint">To castle, select your king and then its rook.</p>':'')+(customChoice==='fourplayer'?'<p class="minor-hint">Teams mode: Red + Yellow versus Blue + Green. Free-for-all is not included.</p>':'')+'<div class="custom-mode-tabs">'+options.map(([id,label])=>'<button class="'+(customMode===id?'selected':'')+'" data-custom-action="mode" data-custom-mode="'+id+'">'+label+'</button>').join('')+'</div>'+ (customMode==='bots'?variantBotPicker(count):'')+'<label>Time per player<select id="custom-minutes">'+[1,3,5,10,15,30,60].map(m=>'<option value="'+m+'" '+(m===customMinutes?'selected':'')+'>'+m+' min</option>').join('')+'</select></label><label>Increment<select id="custom-increment">'+[0,1,2,3,5,10,15,30].map(m=>'<option value="'+m+'" '+(m===customIncrement?'selected':'')+'>'+m+' seconds</option>').join('')+'</select></label>'+
 (customMode==='friend'?(!me?go('login','Sign in to invite friends','primary full'):'<h3>Invite '+(count-1)+' friend'+(count===4?'s':'')+'</h3><div class="tournament-friend-list" data-scroll-region="variant-friends">'+friends.map(n=>'<label class="tournament-invite-row">'+userAvatar(n)+'<span><strong>'+esc(n)+'</strong><small>'+presenceText(n)+'</small></span><input type="checkbox" data-custom-invite="'+esc(n)+'" '+(customInvites.has(n)?'checked':customInvites.size>=count-1?'disabled':'')+'></label>').join('')+'</div><button class="primary full big-start" data-custom-action="start" '+(customBusy||customInvites.size!==count-1?'disabled':'')+'>Send invitations</button>'):'<button class="primary full big-start" data-custom-action="start">Start '+esc(v.name)+'</button>')+
 '<p class="minor-hint">Fixed board and pieces · Unrated · Variant rules are independent of standard chess.</p>'+customRoomLinks()+'</div></section></div>';
}
function customBotIdentity(room,i){if(!room.botMode||!room.botIds?.[i])return '';const bot=getBot(room.botIds[i]);return botAvatar(bot,'tiny');}
function customRoomView(){
 const room=getCustomRoom();
 if(!room)return '<section class="dash-panel"><h2>Variant match</h2><p class="muted">'+(customRoomId?'Sign in to the invited account to access this room, or refresh after signing in.':'Start a variant from the library.')+'</p>'+(customRoomId&&!getMe()?go('login','Sign in','primary'):'')+go('variants','Chess variants','subdued-btn')+customRoomLinks()+'</section>';
 const v=variantById(room.variant),pos=room.position,me=getMe()?.name,seat=customRoomId?room.players.indexOf(me):room.botMode?0:-1;
 const lobby=room.status==='lobby',ended=room.status==='finished',cancelled=room.status==='cancelled';
 const players=room.players.map((n,i)=>'<div class="custom-player '+(room.status==='running'&&pos.boards.some((b,j)=>boardSeat(room,j,b.turn)===i)?'turn':'')+'"><span class="custom-seat-dot" style="--seat-color:'+customSeatBadge(room.variant,i)+'"></span>'+customBotIdentity(room,i)+'<span><strong>'+esc(n)+(room.botIds?.[i]?' <small>'+getBot(room.botIds[i]).elo+' Elo</small>':'')+'</strong><small>'+customSeatLabel(room.variant,i)+(room.variant==='fourplayer'||room.variant==='bughouse'?' · Team '+(roomTeam(room,i)+1):'')+'</small>'+(room.botSpeech?.[i]?'<small class="variant-bot-speech">'+esc(room.botSpeech[i])+'</small>':'')+'</span>'+(lobby?'<small>'+(room.accepted.includes(n)?'Accepted':'Invited')+'</small>':'<b data-custom-clock="'+i+'">'+timeText(variantRemaining(room,i))+'</b>')+'</div>').join('');
 const result=pos.result,winLabel=result?.draw?'Game drawn':result&&seat>=0?(roomTeam(room,seat)===result.winner?'You won!':'You lost'):result?(room.variant==='fourplayer'||room.variant==='bughouse'?'Team '+(result.winner+1)+' wins':customSeatLabel(room.variant,result.winner)+' wins'):'';
 const choose=customPromotion&&room.status==='running'?'<div class="custom-promotion"><strong>Promote pawn</strong><div>'+customPromotion.moves.map((m,i)=>'<button data-custom-promotion="'+i+'">'+customPiece({s:pos.boards[customPromotion.board].turn,r:m.promotion},room.variant)+'<span>'+pieceLabels[m.promotion]+'</span></button>').join('')+'</div><button class="quiet" data-custom-action="cancelPromotion">Cancel</button></div>':'';
 return '<div class="custom-match-layout '+(room.variant==='bughouse'?'custom-match-dual':'')+'"><div class="custom-match-board"><div class="custom-fixed-label">'+ico('lock',15)+' Fixed variant board</div>'+(ended?'<div class="custom-result '+(result?.draw?'draw':'')+'">'+ico(result?.draw?'game':'trophy',26)+'<div><strong>'+esc(winLabel)+'</strong><small>'+esc(result?.reason||'Variant objective reached')+'</small></div></div>':'')+'<div class="custom-boards '+(room.variant==='bughouse'?'dual':'')+'">'+pos.boards.map((_,i)=>customBoard(pos,i,room,lobby||cancelled)).join('')+'</div>'+choose+'</div><section class="playpanel custom-match-panel"><div class="panel-name">'+variantIcon(v)+' '+esc(v.name)+'</div><div class="panel-inset"><div class="custom-player-list">'+players+'</div>'+(!customRoomId&&room.botMode?watchShareControl():'')+(lobby?'<h3>Waiting for invitations</h3><p class="muted">The match begins when all players accept.</p>'+(!room.accepted.includes(me)?'<button class="primary full" data-custom-action="accept">Accept &amp; play</button>':'')+'<button class="subdued-btn full" data-custom-action="decline">'+(me===room.host?'Cancel room':'Decline invitation')+'</button>':cancelled?'<p>Invitation closed.</p>':ended?'<button class="primary full" data-do="reviewVariant">Full game review</button>':'<button class="subdued-btn full" data-custom-action="resign">Resign</button>')+'<button class="quiet full" data-page="variants">'+ico('back',16)+' Variant library</button><p class="minor-hint">'+esc(v.rules)+'</p><h3>Moves <small>'+pos.log.length+'</small></h3><div class="custom-move-list" data-scroll-region="custom-move-list">'+pos.log.slice(-100).map((m,i)=>{const b=pos.boards[m.board],square=j=>String.fromCharCode(97+j%b.n)+(b.n-Math.floor(j/b.n));return '<div><small>'+(pos.log.length-Math.min(100,pos.log.length)+i+1)+'. '+(room.variant==='bughouse'?(m.board?'B':'A')+' · ':'')+customSeatLabel(room.variant,boardSeat(room,m.board,m.seat))+'</small><strong>'+(m.castle?'Castle':m.drop?m.drop.toUpperCase()+'@'+square(m.to):square(m.from)+(m.capture?' × ':' – ')+square(m.to)+(m.promotion?'='+m.promotion.toUpperCase():''))+'</strong></div>';}).join('')+'</div></div></section></div>';
}
function openCustomRoom(id){practice=null;gameId=null;mode='local';customRoomId=id;customSelection=null;customPromotion=null;customCelebrated=null;return navigate('variant-room');}
function customLocalStart(){
 if(token&&!getMe()){notice='Please wait for your account to load.';return render();}
 beginPractice('variant');gameId=null;mode='local';
 const botMode=customMode==='bots',bot=getBot(selectedBotId),count=seatCount(customChoice);
 const roster=Array.from({length:count},(_,i)=>i===0?null:getBot(document.querySelector('#variant-bot-'+i)?.value||bot.id));
 const names=Array.from({length:count},(_,i)=>botMode?(i===0?practice.owner||'You':roster[i].name):customSeatLabel(customChoice,i));
 cancelBot();promotionMoves=null;queue=[];
 customLocal=newVariantRoom(customChoice,names,customMinutes,customIncrement,practice.id);customLocal.botMode=botMode;customLocal.botIds=botMode?roster.map(b=>b?.id||null):null;customLocal.botSessions=botMode?roster.map(b=>b?createBotSession():null):null;customLocal.botSpeech=botMode?roster.map(b=>b?botLine(b,'intro'):null):null;customLocal.botTurns={};customLocal.botBoardCursor=0;customLocal.accepted=[...names];startVariantRoom(customLocal);customRoomId=null;customSelection=null;customPromotion=null;customCelebrated=null;watchDisabledKey='custom:'+practice.id;navigate('variant-room');
}
async function customRequest(actionName,input={}){
 if(customBusy)return;
 customBusy=true;notice='';
 try{const r=await api('variant_'+actionName,{variantRoom:input});if(r.variantRoomId&&actionName==='create')openCustomRoom(r.variantRoomId);}
 catch(e){notice=e.message;}
 finally{customBusy=false;render();customCelebrateIfWon();}
}
function handleCustomAction(d){
 if(!['variant-setup','variant-room'].includes(page))return;
 const actionName=d.customAction,room=getCustomRoom();
 if(actionName==='mode'){customMode=d.customMode;customInvites.clear();return render();}
 if(actionName==='start'){if(customMode==='friend')return customRequest('create',{variant:customChoice,players:[...customInvites],minutes:customMinutes,increment:customIncrement});return customLocalStart();}
 if(actionName==='cancelPromotion'){customPromotion=null;return render();}
 if(['accept','decline'].includes(actionName)&&customRoomId)return customRequest(actionName,{id:customRoomId});
 if(actionName==='resign'&&room?.status==='running'){
  if(!window.confirm('Resign this variant match?'))return;
  if(customRoomId)return customRequest('resign',{id:customRoomId});
  const seat=room.botMode?0:boardSeat(room,0,room.position.boards[0].turn);roomResign(room,seat);customSelection=null;customPromotion=null;return render();
 }
}
function customSquare(index,to){
 const room=getCustomRoom();if(!customCanPlay(room,index))return;
 const b=room.position.boards[index],sel=customSelection?.board===index?customSelection:null;
 if(sel){const moves=customLegal(b).filter(m=>m.to===to&&(sel.drop?m.drop===sel.drop:m.from===sel.from));if(moves.length){if(moves.length>1&&moves.every(m=>m.promotion)){customPromotion={board:index,moves};return render();}return executeCustomMove(index,moves[0]);}}
 customPromotion=null;customSelection=b.cells[to]?.s===b.turn&&sel?.from!==to?{board:index,from:to}:null;render();
}
function customDrop(index,role){const room=getCustomRoom();if(!customCanPlay(room,index)||!room.position.boards[index].pockets[room.position.boards[index].turn][role])return;customSelection=customSelection?.drop===role&&customSelection.board===index?null:{board:index,drop:role};customPromotion=null;render();}
function chooseCustomPromotion(i){const p=customPromotion;if(p?.moves[i])return executeCustomMove(p.board,p.moves[i]);}
function executeCustomMove(index,move){
 const room=getCustomRoom();if(!customCanPlay(room,index))return;
 customSelection=null;customPromotion=null;
 if(customRoomId)return customRequest('move',{id:customRoomId,board:index,move});
 try{
  const board=room.position.boards[index];
  const seat=boardSeat(room,index,board.turn);
  const movedRook=(move.drop||board.cells[move.from]?.r)==='r';
  roomMove(room,index,move,seat);
  const nextBoard=room.position.boards[index],nextSeat=boardSeat(room,index,nextBoard.turn);
  if(room.status==='running'&&room.botSpeech&&movedRook&&roomTeam(room,seat)!==roomTeam(room,nextSeat)){
   const bot=getBot(room.botIds?.[nextSeat]);
   if(bot.id==='mythic'&&customLegal(nextBoard).some(reply=>reply.capture&&reply.to===move.to)){
    room.botSpeech[nextSeat]=botLine(bot,'rook');
    room.rookReactions??=new Set();
    room.rookReactions.add(nextSeat);
   }
  }
 }catch(e){notice=e.message;}
 render();customCelebrateIfWon();
}
function customCelebrateIfWon(){const room=getCustomRoom();if(!room||room.status!=='finished'||room.position.result?.draw)return;const seat=customRoomId?room.players.indexOf(getMe()?.name):room.botMode?0:-1,key=room.id+':'+room.createdAt+':'+room.position.result.winner;if(seat>=0&&roomTeam(room,seat)===room.position.result.winner&&customCelebrated!==key){customCelebrated=key;celebrate();}}
function updateCustomClocks(){const room=getCustomRoom();if(!room||room.status!=='running')return;if(!customRoomId&&tickVariantRoom(room)){customSelection=null;customPromotion=null;render();customCelebrateIfWon();return;}for(const el of app.querySelectorAll('[data-custom-clock]'))el.textContent=timeText(variantRemaining(room,Number(el.dataset.customClock)));}
function runCustomBots(){
 const room=getCustomRoom();if(customRoomId||!room?.botMode||room.status!=='running')return;
 for(let offset=0;offset<room.position.boards.length;offset++){
  const i=((room.botBoardCursor||0)+offset)%room.position.boards.length;
  const board=room.position.boards[i],seat=boardSeat(room,i,board.turn);
  if(seat===0||customPromotion?.board===i)continue;
  const bot=getBot(room.botIds?.[seat]||selectedBotId),session=room.botSessions?.[seat];
  const token=room.updated[i]+':'+seat+':'+room.position.log.filter(x=>x.board===i).length;
  room.botTurns??={};
  let pending=room.botTurns[i];
  if(!pending||pending.token!==token){
   const timing=thinkTime({bot,remaining:variantRemaining(room,seat),increment:room.increment,advantage:variantBotScore(room.position,i,board.turn),legalCount:customLegal(board).length,checked:customChecked(board,board.turn)});
   pending=room.botTurns[i]={token,at:Date.now()+timing.waitMs,effort:timing.effort};
  }
  if(Date.now()<pending.at)continue;
  delete room.botTurns[i];
  const move=customBotMove(room.position,i,Math.random,bot,session,pending.effort);
  if(!move)continue;
  try{
   const role=move.drop||board.cells[move.from]?.r;
   const tookRook=move.capture&&board.cells[move.to]?.r==='r';
   const event=bot.id==='mythic'&&tookRook?'rook':move.capture?'capture':'move';
   roomMove(room,i,move,seat);
   const keepRookReaction=room.rookReactions?.delete(seat);
   if(room.botSpeech&&(!keepRookReaction||event==='rook')){
    room.botSpeech[seat]=botLine(bot,event,{piece:role},variantBotScore(room.position,i,room.variant==='bughouse'?seat%2:seat));
   }
   }catch(e){notice=e.message;}
  room.botBoardCursor=(i+1)%room.position.boards.length;
  render();customCelebrateIfWon();return;
 }
}

/* Read-only bot watches; sharing does not turn practice games into rated games. */
function newWatchId(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');}
function watchKey(){
 if(page==='game'&&mode==='bot')return 'standard:'+(practice?.id||matchSerial);
 if(page==='variant-room'&&!customRoomId&&customLocal?.botMode)return 'custom:'+(practice?.id||customLocal.createdAt);
 return null;
}
function watchShareControl(){
 if(!getMe()||!watchKey())return '';
 const disabled=watchDisabledKey===watchKey();
 return `<div class="watch-share"><span>${ico('eye',16)} <span>${disabled?'Private practice':'Friends can spectate'}<small>${disabled?'Live sharing is off':watchStatus==='error'?'Reconnecting live sharing…':'Mutually added friends only'}</small></span></span><button class="quiet" data-watch-share>${disabled?'Share':'Stop sharing'}</button></div>`;
}
function toggleWatchShare(){
 const key=watchKey();if(!key||!getMe())return;
 watchDisabledKey=watchDisabledKey===key?null:key;watchStatus='';
 render();void publishWatchTick();
}
function snapshotWatch(){
 const key=watchKey();if(!key||watchDisabledKey===key||!getMe())return null;
 if(key.startsWith('custom:')){
  const room=customLocal,pos=room.position,r=pos.result;
  return {key,variant:room.variant,botIds:room.botIds,position:{boards:pos.boards.map(({n,count,turn,cells,pockets,last})=>({n,count,turn,cells,pockets,last}))},clocks:room.clocks.map((_,i)=>variantRemaining(room,i)),started:true,result:r?r.draw?'draw':roomTeam(room,0)===r.winner?'win':'loss':null};
 }
 const r=result(),started=botLaser?botLaserPly>0:c.history().length>0,now=Date.now(),last=c.history({verbose:true}).at(-1);
 const clocks=['w','b'].map(side=>Math.max(0,clock[side==='w'?'whiteMs':'blackMs']-((!r||localResult)&&started&&c.turn()===side?Math.max(0,now-clock.updated):0)));
 return {key,variant:activeVariant(),botId:activeBot.id,botSide,fen:c.fen(),ply:botLaser?botLaserPly:c.history().length,last:moveDetails(last),laser:botLaser,laserEffect:botLaserEffect,clocks,started,result:r?r==='draw'?'draw':r===(botSide==='w'?'white':'black')?'loss':'win':null,captures:localCaptured,dialogue:botMessages.at(-1)?.text||''};
}
async function sendWatch(payload,auth=token,keepalive=false){
 if(!auth)return;
 const response=await fetch('/api/club',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'bot_watch_publish',token:auth,botWatch:payload}),keepalive});
 if(!response.ok)throw Error('Live sharing unavailable');
}
async function publishWatchTick(){
 if(watchBusy||!token)return;
 const data=snapshotWatch(),key=data?.key,now=Date.now();watchBusy=true;
 try{
  if(watchSession&&(!data||watchSession.key!==key)){
   const old=watchSession;
   if(!old.finished||watchDisabledKey===old.key)await sendWatch({id:old.id,close:true});
   watchSession=null;
  }
  if(!data)return;
  if(!watchSession)watchSession={id:newWatchId(),key,signature:null,sentAt:0,finished:false};
  const session=watchSession;if(session.finished)return;
  const {key:unused,clocks,...rest}=data,signature=JSON.stringify(rest);
  if(signature===session.signature&&now-session.sentAt<10000)return;
  await sendWatch({id:session.id,...rest,clocks});
  session.signature=signature;session.sentAt=now;session.finished=!!data.result;
  const recovered=watchStatus==='error';watchStatus='live';if(recovered&&watchKey()===key)render();
 }catch{if(watchStatus!=='error'){watchStatus='error';if(watchKey())render();}}
 finally{watchBusy=false;}
}
function closeWatchOnLogout(){
 const old=watchSession,auth=token;watchSession=null;watchDisabledKey=null;watchStatus='';
 if(old)void sendWatch({id:old.id,close:true},auth,true).catch(()=>{});
}
function friendWatch(name){return (state?.botWatches||[]).find(w=>w.owner===name&&!w.result);}
function onlineVariantWatch(room){
 const result=room.position.result,finished=room.status==='finished';
 return {...room,custom:true,source:'online-variant',owner:room.players[0],botName:room.players.slice(1).join(' · '),started:true,
  result:finished?(result?.draw?'draw':'decided'):null};
}
function watchMatch(){
 const online=(state?.variantSpectators||[]).find(r=>r.id===watchRoomId);
 return online?onlineVariantWatch(online):(state?.botWatches||[]).find(w=>w.id===watchRoomId);
}
function variantWatchList(only=null,includeBots=false){
 const me=getMe();if(!me)return '<div class="list-empty watch-empty">Sign in to watch friends playing variants.</div>';
 const match=id=>!only||id===only;
 const rooms=(state?.variantSpectators||[]).filter(r=>r.status==='running'&&match(r.variant));
 const legacy=(state?.games||[]).filter(g=>!g.result&&!g.tournamentId&&g.variant&&g.variant!=='standard'&&match(g.variant)&&![g.white,g.black].includes(me.name)&&[g.white,g.black].some(n=>me.friends.includes(n)));
 const bots=includeBots?(state?.botWatches||[]).filter(w=>!w.result&&w.variant!=='standard'&&match(w.variant)):[];
 const rows=[...rooms.map(r=>({id:r.id,variant:r.variant,names:r.players.join(' · '),detail:r.players.length+' players · Online',attr:'data-watch-room'})),...legacy.map(g=>({id:g.id,variant:g.variant,names:g.white+' vs. '+g.black,detail:'2 players · Online',attr:'data-game'})),...bots.map(w=>({id:w.id,variant:w.variant,names:w.owner+' vs. '+w.botName,detail:'Bot match',attr:'data-watch-room'}))];
 if(!rows.length)return '<div class="list-empty watch-empty">No friends are playing '+(only?esc(variantName(only)):'variants')+' right now.</div>';
 return rows.map(r=>`<div class="bot-watch-list-row variant-watch-row">${variantIcon(variantById(r.variant))}<div><strong>${esc(r.names)}</strong><small><i class="watch-live-dot"></i> ${esc(variantName(r.variant))} · ${esc(r.detail)}</small></div><button class="smallbtn" ${r.attr}="${esc(r.id)}">${ico('eye',16)} Watch</button></div>`).join('');
}
function watchList(){
 const me=getMe(),matches=(state?.botWatches||[]).filter(w=>w.owner!==me?.name&&!w.result);
 if(!matches.length)return '<div class="list-empty watch-empty">No friends are playing bots right now.</div>';
 return matches.map(w=>`<div class="bot-watch-list-row">${w.custom?variantIcon(variantById(w.variant)):botAvatar(getBot(w.botId),'small')}<div><strong>${esc(w.owner)} <span>vs.</span> ${esc(w.botName)}</strong><small><i class="watch-live-dot"></i> Playing · ${esc(variantName(w.variant))}</small></div><button class="smallbtn" data-watch-room="${esc(w.id)}">${ico('eye',16)} Watch</button></div>`).join('');
}
function openWatch(id){
 if(!isRoomId(id))return;
 watchRoomId=id;watchFlip=watchMatch()?.botSide==='w';navigate('spectate');
}
function watchClockValue(w,i){
 if(w.source==='online-variant')return variantRemaining(w,i);
 let value=w.clocks[i];if(w.result||!w.started)return value;
 const active=w.custom?boardSeat(w,w.variant==='bughouse'?Math.floor(i/2):0,w.position.boards[w.variant==='bughouse'?Math.floor(i/2):0].turn)===i:(w.turn==='w'?0:1)===i;
 return Math.max(0,value-(active?Math.max(0,Date.now()-w.updatedAt):0));
}
function updateWatchClocks(){
 const w=watchMatch();if(!w)return;
 for(const el of app.querySelectorAll('[data-watch-clock]')){const value=watchClockValue(w,Number(el.dataset.watchClock));el.textContent=timeText(value);el.classList.toggle('danger',value<30000);}
}
function watchPlayer(w,position,color){
 const isBot=w.botSide===color,side=color==='w'?0:1,bot=getBot(w.botId),name=isBot?w.botName:w.owner;
 return `<div class="player match-player-row ${isBot?'bot-player-row':''}"><div class="playeridentity">${isBot?botAvatar(bot,'small'):userAvatar(name)}<div class="match-player-copy"><div class="match-player-heading"><strong>${esc(name)}</strong><small>${isBot?w.botElo:rating(name)} Elo</small></div>${materialDisplay(color,position,w.captures||[],fixedLegacyThemes[w.variant]?.pieces)}${isBot&&w.dialogue?`<div class="bot-avatar-bubble bot-bubble-enter" data-bot-message="${esc(w.dialogue)}"><span>${esc(w.dialogue)}</span></div>`:''}</div></div><div class="clock ${w.turn===color&&!w.result?'active':''}" data-watch-clock="${side}">${timeText(watchClockValue(w,side))}</div></div>`;
}
function watchBoard(w,position){
 const fixed=fixedLegacyThemes[w.variant];
 const check=position.isCheck()?position.board().flat().find(p=>p?.type==='k'&&p.color===position.turn())?.square:null;
 const cells=Array.from({length:64},(_,i)=>{
  const j=watchFlip?63-i:i,x=j%8,y=Math.floor(j/8),sq='abcdefgh'[x]+(8-y),p=position.get(sq),dark=(x+y)%2===1;
  return `<div class="square ${dark?'dark':'light'} ${w.last&&(sq===w.last.from||sq===w.last.to)?'last':''} ${check===sq?'check-square':''}" data-watch-square="${sq}">${i%8===0?`<span class="rank ${dark?'on-dark':'on-light'}">${8-y}</span>`:''}${i>=56?`<span class="file ${dark?'on-dark':'on-light'}">${sq[0]}</span>`:''}${p?(w.laser?.some(l=>l.square===sq&&l.color===p.color)?`<img class="piece laser-pawn ${p.color}" data-piece="${sq}" draggable="false" src="/pieces/laser-pawn.svg" alt="Transformed pawn">`:pieceHTML(p,{square:sq,set:fixed?.pieces})):''}</div>`;
 }).join('');
 return `<div class="board-shell watch-board-shell"><div class="board board-main textured-board ${check?'board-check-alert':''}" id="watch-board" ${boardAttr(fixed?.board)} aria-label="Read-only live chessboard">${cells}</div>${w.result&&w.result!=='draw'&&position.isCheckmate()?mateMarkup(position,watchFlip,null,motionEnabled()):''}</div>`;
}
function watchView(){
 if(!getMe())return gate('Watch a friend','Sign in to spectate games shared by friends.');
 const w=watchMatch();
 if(!w)return `<section class="dash-panel watch-unavailable"><h2>Match unavailable</h2><p class="muted">This friend stopped sharing, left the match, or the live session expired.</p>${go('friends','Back to friends','primary')}</section>`;
 const online=w.source==='online-variant';
 const winner=w.position?.result?.winner;
 const status=w.result?w.result==='draw'?'Draw':online?(w.players.filter((_,seat)=>roomTeam(w,seat)===winner).join(' + ')||'Winning side')+' won':w.result==='win'?w.owner+' won':w.botName+' won':'Live now';
 const panel=`<section class="playpanel watch-panel"><div class="panel-name">${ico('eye',20)} Spectating</div><div class="panel-inset"><div class="watch-live-label">${w.result?'Finished':'<i class="watch-live-dot"></i> Live'}</div><h2>${online?esc(w.players.join(' · ')):esc(w.owner)+' vs. '+esc(w.botName)}</h2><p class="muted">${esc(variantName(w.variant))} · ${online?'Online variant match':'Casual bot match'}</p><div class="watch-status">${esc(status)}</div><p class="minor-hint">Read-only view. Follow moves and clocks without interfering in the match.</p>${!w.custom?'<button class="subdued-btn full" data-watch-flip>Flip board</button>':''}${go('friends','Back to friends','primary full')}</div></section>`;
 if(w.custom){
  const room={variant:w.variant,players:online?w.players:(w.players||w.clocks.map((_,i)=>i===0?w.owner:'Rook bot '+i))};
  const players=room.players.map((name,i)=>`<div class="custom-player ${!w.result&&w.position.boards.some((b,j)=>boardSeat(room,j,b.turn)===i)?'turn':''}"><span class="custom-seat-dot" style="--seat-color:${customSeatBadge(w.variant,i)}"></span><span><strong>${esc(name)}</strong><small>${customSeatLabel(w.variant,i)}${['fourplayer','bughouse'].includes(w.variant)?' · Team '+(roomTeam(room,i)+1):''}</small></span><b data-watch-clock="${i}">${timeText(watchClockValue(w,i))}</b></div>`).join('');
  return `<div class="custom-match-layout ${w.variant==='bughouse'?'custom-match-dual':''}"><div class="custom-match-board"><div class="custom-fixed-label">${ico('eye',16)} Watching · Fixed variant board</div><div class="custom-boards ${w.variant==='bughouse'?'dual':''}">${w.position.boards.map((_,i)=>customBoard(w.position,i,room,true)).join('')}</div><div class="custom-player-list watch-custom-players">${players}</div></div><div class="variant-watch-side">${panel}${online?`<section class="dash-panel variant-watch-moves"><h3>Moves <small>${w.position.log.length}</small></h3><div class="custom-move-list" data-scroll-region="watch-variant-moves">${w.position.log.slice(-100).map((m,i)=>{const b=w.position.boards[m.board],square=j=>String.fromCharCode(97+j%b.n)+(b.n-Math.floor(j/b.n));return `<div><small>${w.position.log.length-Math.min(100,w.position.log.length)+i+1}. ${w.variant==='bughouse'?(m.board?'B · ':'A · '):''}${esc(customSeatLabel(w.variant,boardSeat(room,m.board,m.seat)))}</small><strong>${m.castle?'Castle':m.drop?esc(m.drop.toUpperCase()+'@'+square(m.to)):esc(square(m.from)+(m.capture?' × ':' – ')+square(m.to)+(m.promotion?'='+m.promotion.toUpperCase():''))}</strong></div>`;}).join('')||'<p class="muted">Waiting for the first move.</p>'}</div></section>`:''}</div></div>`;
 }
 const position=new Chess(w.position);
 return `<div class="play-grid watch-layout"><div class="game-main"><div class="board-topline"><div class="board-crumb">${ico('eye',15)} LIVE SPECTATOR</div>${pill(w.result?'Finished':w.turn==='w'?'White to move':'Black to move')}</div>${watchPlayer(w,position,watchFlip?'w':'b')}${watchBoard(w,position)}${watchPlayer(w,position,watchFlip?'b':'w')}</div>${panel}</div>`;
}

// Draw both halves from the same branch so the wreath stays symmetrical at phone sizes.
const laurelBranch=`<path d="M65 95C25 87 7 51 26 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M22 27Q23 14 36 8Q34 17 22 27
    M18 38Q11 29 16 17Q21 25 18 38
    M18 41Q20 30 32 26Q30 35 18 41
    M17 53Q7 48 6 34Q15 40 17 53
    M18 55Q16 44 26 36Q28 46 18 55
    M23 68Q10 64 7 52Q18 55 23 68
    M24 69Q18 57 25 49Q31 58 24 69
    M33 80Q18 79 13 68Q24 68 33 80
    M34 79Q25 70 29 61Q37 67 34 79
    M46 89Q34 92 23 83Q34 80 46 89
    M47 88Q36 83 36 72Q46 75 47 88
    M57 93Q47 99 36 94Q44 89 57 93"/>`;
function podiumEmblem(rank){
  return `<span class="podium-emblem">
    ${rank===1?`<svg class="podium-crown" viewBox="0 0 72 32" fill="currentColor" aria-hidden="true">
      <path d="m19 9 10 6 7-12 7 12 10-6-4 15H23zM24 26h24v3H24z"/>
      <path d="m8 16 1.6 4.4L14 22l-4.4 1.6L8 28l-1.6-4.4L2 22l4.4-1.6zM63 6l1.5 4.5L69 12l-4.5 1.5L63 18l-1.5-4.5L57 12l4.5-1.5z"/>
    </svg>`:''}
    <svg viewBox="0 0 120 102" class="podium-wreath" fill="currentColor" aria-hidden="true">
      <g>${laurelBranch}</g><g transform="translate(120 0) scale(-1 1)">${laurelBranch}</g>
    </svg>
    <span class="podium-number" aria-label="Rank ${rank}">${rank}</span>
  </span>`;
}
function leaderboardRow(player,me){
  const mine=player.name===me.name;
  const medal=['gold','silver','bronze'][player.rank-1];
  const identity=`<span class="leader-avatar">${userAvatar(player.name)}</span>
    <span class="leader-name"><strong>${esc(player.name)}</strong>${mine?'<small class="leader-you">You</small>':''}</span>
    <span class="leader-rating"><strong>${player.rating.toLocaleString()}</strong><small>Elo</small></span>`;
  return `<li class="leaderboard-row ${medal?'leader-medal leader-'+medal:'leader-regular'} ${mine?'leader-self':''}" value="${player.rank}" data-rank="${player.rank}" data-render-key="leader:${esc(player.name)}">
    ${medal?`${podiumEmblem(player.rank)}<div class="podium-step">${identity}</div>`:
      `<span class="leader-rank" aria-label="Rank ${player.rank}">${player.rank}</span>${identity}`}
  </li>`;
}
function leaderboardView(){
  const me=getMe();
  if(!me)return gate('Club leaderboard','Sign in to see the top players and your ranking.');
  const {leaders,personal,total}=leaderboardEntries(state?.players,me);
  return `<section class="dash-panel leaderboard-panel">
    <div class="leaderboard-heading"><h2>Standard chess Elo</h2><span>${total} ${total===1?'player':'players'}</span></div>
    <ol class="leaderboard-list" data-podium-size="${Math.min(leaders.length,3)}" role="list">
      ${leaders.map(p=>leaderboardRow(p,me)).join('')}
      ${personal?`<li class="leaderboard-gap" aria-label="Your position below the top five"><span aria-hidden="true">···</span></li>${leaderboardRow(personal,me)}`:''}
    </ol>
  </section>`;
}
function tournamentView(){
 const me=getMe();if(!me)return gate('Friend tournaments','Sign in to invite friends and compete in private tournaments.');
 const all=state?.tournaments||[],active=all.find(t=>t.id===tournamentId);
 if(active)return tournamentRoom(active,me);
 const friends=[...new Set(me.friends||[])].filter(n=>n!==me.name&&state?.players?.some(p=>p.name===n));
 const sizes=tournamentSizes.filter(n=>n-1<=friends.length);if(!sizes.includes(tournamentSize))tournamentSize=sizes[0]||2;
 for(const n of tournamentFriends)if(!friends.includes(n))tournamentFriends.delete(n);
 return `<div class="tournament-home"><section class="dash-panel tournament-panel"><div class="tourney-title"><span class="menu-emblem" style="--emblem-color:#d4b365">${ico('trophy',30)}</span><div><h2>New tournament</h2><p>Private · Single elimination</p></div></div><p class="minor-hint">Invite friends, play separate chess games and advance to the final.</p>${sizes.length?`<label>Players, including you<select id="tournament-size">${sizes.map(n=>`<option value="${n}" ${n===tournamentSize?'selected':''}>${n} players</option>`).join('')}</select></label><label class="panel-caption">TIME CONTROL</label>${timePicker()}<h3>Invite friends <small>${tournamentFriends.size}/${tournamentSize-1}</small></h3><div class="tournament-friend-list">${friends.map(n=>`<label class="tournament-invite-row">${userAvatar(n)}<span><strong>${esc(n)}</strong><small>${rating(n)} Elo · ${presenceText(n)}</small></span><input type="checkbox" data-tournament-friend="${esc(n)}" ${tournamentFriends.has(n)?'checked':tournamentFriends.size>=tournamentSize-1?'disabled':''}></label>`).join('')}</div><button class="primary full big-start" data-tournament-action="create" ${tournamentFriends.size!==tournamentSize-1||tournamentBusy?'disabled':''}>Create tournament</button>`:`<p>Add at least one friend to create a tournament.</p>${go('friends','Manage friends','primary full')}`}</section><section class="dash-panel tournament-panel"><h2>Your tournaments</h2>${all.length?[...all].reverse().map(t=>`<button class="tournament-list-row" data-tournament-open="${esc(t.id)}"><span class="menu-emblem" style="--emblem-color:#d4b365">${ico('trophy',21)}</span><span><strong>${esc(t.host)}'s tournament</strong><small>${t.size} players · ${esc(t.status)}${t.status==='lobby'&&!t.accepted.includes(me.name)?' · Invitation':''}</small></span>${ico('arrow',16)}</button>`).join(''):'<p class="muted">No tournaments yet.</p>'}</section></div>`;
}
function tournamentRoom(t,me){
 const games=Object.fromEntries((state?.games||[]).map(g=>[g.id,g]));
 const bracketSize=tournamentBracketSize(t.size),roundCount=Math.log2(bracketSize);
 const roundName=i=>roundCount-i===1?'Final':roundCount-i===2?'Semifinals':roundCount-i===3?'Quarterfinals':'First round';
 const standings=tournamentStandings(t,games);
 const currentPair=t.status==='running'?t.rounds.at(-1)?.find(p=>p.players.includes(me.name)&&!p.winner):null;
 const canStart=t.host===me.name&&t.status==='lobby'&&t.accepted.length===t.size;
 const card=(pair,i,j)=>{const g=games[pair?.game],bye=pair?.players.length===1;return `<div class="bracket-match ${pair?.winner?'decided':''}" style="--match-index:${j};--stride:${Math.pow(2,i)}"><span class="bracket-connector" aria-hidden="true"></span><div class="bracket-match-caption">Match ${j+1}${bye?' · Bye':g&&!g.result?' · Live':''}</div>${[0,1].map(k=>`<div class="bracket-player ${pair?.winner&&pair.players[k]===pair.winner?'winner':''}"><span>${pair?.players[k]?esc(pair.players[k]):bye?'Bye':'TBD'}</span>${pair?.winner===pair?.players[k]&&pair?.winner?ico('check',13):''}</div>`).join('')}${g?`<button class="quiet bracket-watch" data-game="${esc(g.id)}">${g.result?'View match':pair.players.includes(me.name)?'Open game':'Spectate'} ${ico('arrow',13)}</button>`:''}</div>`;};
 const bracket=Array.from({length:roundCount},(_,i)=>`<div class="bracket-round" style="--round:${i};--matches:${bracketSize/Math.pow(2,i+1)}"><h3>${roundName(i)}</h3><div class="bracket-column">${Array.from({length:bracketSize/Math.pow(2,i+1)},(_,j)=>card(t.rounds[i]?.[j],i,j)).join('')}</div></div>`).join('');
 return `<section class="dash-panel tournament-panel tournament-room" data-render-key="tournament:${esc(t.id)}"><button class="quiet" data-tournament-back>${ico('back',17)} Your tournaments</button><div class="tourney-title"><span class="menu-emblem" style="--emblem-color:#d4b365">${ico('trophy',32)}</span><div><h2>${esc(t.host)}'s tournament</h2><p>${t.size} players · ${timeName(t.minutes,t.increment)} · Unrated</p></div><span class="tourney-status">${esc(t.status)}</span></div>
 ${t.status==='lobby'?`<div class="tourney-lobby"><h3>Waiting for players · ${t.accepted.length}/${t.size}</h3><div class="lobby-players">${t.players.map(n=>`<div>${userAvatar(n)} <strong>${esc(n)}</strong><small>${t.accepted.includes(n)?'Accepted':'Invited'}</small></div>`).join('')}</div>${!t.accepted.includes(me.name)?`<div class="tourney-buttons"><button class="primary" data-tournament-action="accept">Accept invitation</button><button class="subdued-btn" data-tournament-action="decline">Decline</button></div>`:t.host===me.name?`<div class="tourney-buttons"><button class="primary" data-tournament-action="start" ${canStart?'':'disabled'}>Start tournament</button><button class="subdued-btn" data-tournament-action="cancel">Cancel</button></div>`:'<p class="muted">The host will start when everyone has accepted.</p>'}<p class="minor-hint">Clocks begin when a round starts. Draws are replayed with reversed colors.</p></div>`:''}
 ${currentPair?`<button class="primary full tournament-next" data-game="${esc(currentPair.game)}">Play your next match ${ico('arrow',18)}</button>`:''}
 ${t.champion?`<div class="tournament-champion">${ico('trophy',32)} <span><small>CHAMPION</small><strong>${esc(t.champion)}</strong></span></div>`:''}
 <h3>Knockout bracket</h3><div class="bracket-scroll" data-scroll-region="tournament-bracket"><div class="bracket-grid" style="--first-matches:${bracketSize/2}">${bracket}</div></div>
 <h3>Standings</h3><div class="tournament-standings"><div class="standing-header"><span>#</span><span>Player</span><span>W</span><span>L</span><span>D</span></div>${standings.map((row,i)=>`<div class="standing-row" data-render-key="standing:${esc(row.name)}"><span>${i+1}</span><span>${userAvatar(row.name)} <strong>${esc(row.name)}</strong></span><b>${row.wins}</b><span>${row.losses}</span><span>${row.draws}</span></div>`).join('')}</div></section>`;
}
async function sendTournament(actionName){
 if(tournamentBusy)return;tournamentBusy=true;
 try{await action('tournament_'+actionName,{tournament:actionName==='create'?{size:tournamentSize,minutes:prefs.minutes,increment:prefs.increment,friends:[...tournamentFriends]}:{id:tournamentId}});}finally{tournamentBusy=false;render();}
}
function gamesPanel(){const me=getMe();const games=state?.games||[];if(!me)return `<div class="signin-panel">${ico('lock',25)}<p>Sign in to see online games.</p>${go('login','Sign in','primary full')}</div>`;return `<div class="tab-content padded"><h3>Friends playing bots</h3>${watchList()}<h3 class="sectiontitle">Live chess variants</h3>${variantWatchList()}<h3 class="sectiontitle">Live & recent matches</h3>${gameList(games.filter(g=>[g.white,g.black].includes(me.name)||me.friends.some(f=>[g.white,g.black].includes(f))),10)}<h3 class="sectiontitle">Challenges</h3>${challengeList()}</div>`;}
function playersPanel(){const me=getMe();if(!me)return `<div class="signin-panel">${ico('users',25)}<p>Sign in to find other players.</p>${go('login','Sign in','primary full')}</div>`;return `<div class="tab-content padded"><label>Find a player<input id="friend-search" placeholder="Search players…" value="${esc(friendSearch)}"></label>${(state?.players||[]).filter(p=>p.name!==me.name&&p.name.includes(slug(friendSearch))).slice(0,24).map(p=>`<div class="player-result">${userAvatar(p.name)}<div><strong>${esc(p.name)}</strong><small>${p.rating} Elo · ${presenceText(p.name)}</small></div><button data-target="${esc(p.name)}">${ico('arrow',17)}</button></div>`).join('')||'<div class="list-empty">No players found.</div>'}</div>`;}
function sidebarGamePanel(preview=false){if(page==='variants')return variantLibrary();return `<div class="playpanel play-hub-panel">${playPane==='hub'&&gameTab==='new'?'':matchTabs()}${gameTab==='new'?newGamePanel():gameTab==='games'?gamesPanel():playersPanel()}</div>`;}
let coachQuestion='why',coachDrill=null;
const coachStorageKey=()=>coachChoiceKey(getMe()?.name);
const coachChoices=new Map();
function selectedCoach(){
 const key=coachStorageKey();let stored=coachChoices.get(key);
 if(!stored){try{stored=localStorage.getItem(key);}catch{}}
 return coachProfile(stored);
}
function selectCoach(id){
 if(!coachProfiles.some(p=>p.id===id))return;
 const key=coachStorageKey();coachChoices.set(key,id);
 try{localStorage.setItem(key,id);}catch{}
 if(lessonRun)lessonRun.teacher=getBot(id);
 render();
}
function coachSelectMarkup(){
 const profile=selectedCoach();
 return `<label class="coach-select-label"><span>Coach</span><select data-coach-select aria-label="Choose your coach">${coachProfiles.map(p=>`<option value="${p.id}" ${p.id===profile.id?'selected':''}>${esc(getBot(p.id).name)} · ${esc(p.style)}</option>`).join('')}</select></label>`;
}
function coachReviewPanel(){
 const row=analysis?.[reviewIndex],q=row?.coach,bot=getBot(selectedCoach().id);
 const info=q?(coachQuestion==='better'?q.idea:coachQuestion==='reply'?q.opponent:q.why):'Select a move to see the reasoning and suggested continuation.';
 const line=q?(coachQuestion==='reply'?q.replySAN:q.bestSAN):'';
 return `<section class="review-coach" data-render-key="coach-review">${coachSelectMarkup()}<div class="review-coach-body">${botAvatar(bot,'small')}<div class="review-coach-message"><div class="review-coach-meta"><strong>${esc(bot.name)}</strong>${row?`<span class="review-coach-grade">${reviewGradeBadge(gradeInfo(row.label))} ${esc(row.san)} · ${esc(row.label)}</span>`:''}${row?.score?`<span class="review-coach-score">${esc(evaluationBar(row.score).text)}</span>`:''}</div><p class="coach-explanation" role="status">${esc(coachVoice(bot.id,info,{context:coachQuestion,grade:row?.label}))}</p>${line&&coachQuestion!=='why'?`<p class="mobile-coach-line"><strong>${coachQuestion==='reply'?'Response':'Alternative'}:</strong> ${esc(line)}</p>`:''}</div></div>${q?`<details class="review-coach-options" data-render-key="coach-options"><summary>Coach options</summary><div class="coach-questions" role="group" aria-label="Choose coaching question">${[['why','Why this move?'],['better','Better idea'],['reply','Opponent response']].map(([id,title])=>`<button type="button" data-coach-question="${id}" aria-pressed="${coachQuestion===id}">${title}</button>`).join('')}</div>${line?`<div class="coach-line"><small>${coachQuestion==='reply'?'After the played move':'Suggested line from before the move'}</small><strong>${esc(line)}</strong></div>`:''}${q.bestMove?`<button class="subdued-btn full" data-coach-retry>Retry position ${ico('arrow',16)}</button>`:''}</details>`:''}</section>`;
}
function openCoachDrill(item){
 if(!item?.bestMove)return;
 try{
  const board=new Chess(item.fen);
  const line=legalLine(item.fen,item.bestLine?.length?item.bestLine:[item.bestMove]);
  if(!line.length||line[0].lan!==item.bestMove)return;
  coachDrill={item,board,line,selected:null,promotion:null,hint:false,solved:false,revealed:false,step:0,message:'Find the engine’s preferred move.',owner:coachStorageKey()};
  stopLessonTimer();lessonRun=null;learnSection='coach';navigate('learn');
 }catch{notice='This practice position could not be loaded.';render();}
}
function coachPracticeBoard(){
 const d=coachDrill,board=d.board,flipped=d.item.color==='b',moves=d.selected&&!d.solved&&!d.revealed?board.moves({square:d.selected,verbose:true}):[];
 const squares=Array.from({length:64},(_,i)=>{
  const j=flipped?63-i:i,fi=j%8,row=Math.floor(j/8),rank=8-row,sq='abcdefgh'[fi]+rank,p=board.get(sq),dark=(fi+row)%2===1;
  const dest=moves.some(m=>m.to===sq),last=d.step?d.line[d.step-1]:null;
  return `<button type="button" class="square ${dark?'dark':'light'} ${d.selected===sq?'selected':''} ${dest&&p?'capture-dest':''} ${last&&(last.from===sq||last.to===sq)?'last':''}" data-coach-square="${sq}" aria-label="${sq}${p?' '+(p.color==='w'?'White ':'Black ')+pieceLabels[p.type]:''}" ${d.solved||d.revealed?'disabled':''}>${prefs.showCoords&&i%8===0?`<span class="rank ${dark?'on-dark':'on-light'}">${rank}</span>`:''}${prefs.showCoords&&i>=56?`<span class="file ${dark?'on-dark':'on-light'}">${sq[0]}</span>`:''}${p?pieceHTML(p,{square:sq,draggable:false}):''}${dest?'<span class="dot"></span>':''}</button>`;
 }).join('');
 const next=d.hint&&!d.solved&&!d.revealed?d.line[0]:d.revealed&&d.step<d.line.length?d.line[d.step]:null;
 const points=next?predictionPoints(next,flipped):null;
 const arrow=points?`<svg class="coach-arrow" viewBox="0 0 800 800" aria-hidden="true"><defs><marker id="coach-arrow-head" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L12 6L0 12L3 6Z" fill="#efaa58"/></marker></defs><path d="${points.map((xy,i)=>(i?'L':'M')+xy.join(' ')).join(' ')}" fill="none" stroke="#efaa58" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#coach-arrow-head)"/></svg>`:'';
 return `<div class="board board-main textured-board coach-board" ${boardAttr()}>${squares}${arrow}</div>`;
}
function coachSquare(sq){
 const d=coachDrill;if(!d||d.solved||d.revealed||d.owner!==coachStorageKey())return;
 const piece=d.board.get(sq);
 if(d.selected){
  const legal=d.board.moves({square:d.selected,verbose:true}).filter(m=>m.to===sq);
  if(legal.length>1){d.promotion=legal;return render();}
  if(legal.length)return submitCoachMove(legal[0]);
 }
 d.promotion=null;d.selected=piece?.color===d.board.turn()&&sq!==d.selected?sq:null;render();
}
function submitCoachMove(move){
 const d=coachDrill;if(!d||d.solved||d.revealed||d.owner!==coachStorageKey())return;
 d.selected=null;d.promotion=null;
 const correct=coachPracticeMove(d.item,move);
 if(correct){d.board.move({from:move.from,to:move.to,promotion:move.promotion});d.solved=true;d.step=1;d.message='You found '+move.san+'! '+d.item.idea;playBoardCue('move');}
 else d.message=move.san+' is legal, but it is not the saved engine recommendation. Try another move or reveal the line.';
 render();
}
function coachDrillAction(action){
 const d=coachDrill;if(!d)return;
 if(action==='back'){coachDrill=null;return render();}
 if(action==='hint'){d.hint=true;d.message='Try the square marked by the orange arrow.';}
 if(action==='reveal'||action==='next'){
  if(!d.revealed){d.revealed=true;d.promotion=null;d.selected=null;if(!d.solved)d.step=0;}
  if(d.step<d.line.length){const move=d.line[d.step++];d.board.move({from:move.from,to:move.to,promotion:move.promotion});playBoardCue('move');}
  d.message=d.step===d.line.length?'End of the stored engine line. '+d.item.idea:'Engine continuation: '+d.line.slice(0,d.step).map(m=>m.san).join(' ');
 }
 if(action==='restart')return openCoachDrill(d.item);
 render();
}
function coachLearnView(){
 if(coachDrill?.owner!==coachStorageKey())coachDrill=null;
 if(coachDrill){
  const d=coachDrill,q=d.item;
  return `${learningTabs('coach')}<div class="coach-session"><section class="coach-board-column"><button class="quiet coach-back" data-coach-action="back">${ico('back',16)} Back to coaches</button><div class="lesson-board-top"><strong>${esc(q.color==='w'?'White':'Black')} played ${esc(q.played)}</strong><span>${esc(d.board.turn()==='w'?'White':'Black')} to move</span></div>${coachPracticeBoard()}${d.promotion?`<div class="sf-promotion">Promote to ${d.promotion.map(m=>`<button data-coach-promote="${m.promotion}" aria-label="${pieceLabels[m.promotion]}">${pieceHTML({color:m.color,type:m.promotion})}</button>`).join('')}</div>`:''}</section><section class="coach-card coach-drill-panel"><div class="coach-title">${botAvatar(getBot(selectedCoach().id),'small')}<div><strong>${esc(getBot(selectedCoach().id).name)} · Retry position</strong><small>${esc(coachTopics[q.topic])}</small></div></div><h2>${d.solved?'Good work!':d.revealed?'Engine continuation':'Find a stronger move'}</h2><p class="coach-explanation" role="status">${esc(coachVoice(selectedCoach().id,d.message,{context:'retry'}))}</p><div class="coach-drill-actions">${!d.solved&&!d.revealed?`<button class="subdued-btn" data-coach-action="hint">Hint</button><button class="subdued-btn" data-coach-action="reveal">Reveal move</button>`:`<button class="primary" data-coach-action="next" ${d.step>=d.line.length?'disabled':''}>Show next move ${ico('arrow',16)}</button>`}<button class="quiet" data-coach-action="restart">Try again</button></div>${d.revealed||d.solved?`<div class="coach-line"><small>Suggested move</small><strong>${esc(q.bestSAN||q.best)}</strong></div>`:''}<p class="minor-hint">This drill uses the saved engine line. Other good moves may exist.</p></section></div>`;
 }
 const selected=selectedCoach(),bot=getBot(selected.id);
 return `${learningTabs('coach')}<section class="coach-dashboard coach-picker"><div class="coach-dashboard-head"><div><h2>Choose your coach</h2><p class="muted">Choose how you want to learn. Your coach joins your lessons and game reviews.</p></div></div><div class="coach-selected-card">${botAvatar(bot,'featured')}<div class="coach-selected-copy"><small>YOUR COACH</small><h3>${esc(bot.name)} <span>${esc(selected.style)}</span></h3><p>“${esc(selected.sample)}”</p></div>${ico('check',22)}</div><div class="coach-choice-grid" role="group" aria-label="Choose your coach">${coachProfiles.map(p=>{const b=getBot(p.id),active=p.id===selected.id;return `<button type="button" class="coach-choice ${active?'chosen':''}" data-coach-pick="${p.id}" data-render-key="coach-choice:${p.id}" aria-pressed="${active}">${botAvatar(b,'small')}<span class="coach-choice-copy"><strong>${esc(b.name)}</strong><span class="coach-style">${esc(p.style)}</span><small>${esc(p.description)}</small></span><span class="coach-choice-check">${active?ico('check',16):''}</span></button>`;}).join('')}</div><div class="coach-picker-actions">${go('history','Review a game','primary')}<button class="subdued-btn" data-learn-section="path">Continue learning ${ico('arrow',16)}</button></div></section>`;

}

function reviewGradeBadge(grade,extra=''){
 return grade?`<span class="review-grade-mark review-grade-${grade.id} ${extra}" title="${esc(grade.name)}" aria-hidden="true">${grade.symbol}</span>`:'';
}
function reviewPlayerInfo(side){
 const g=current(),color=side==='white'?'w':'b',isBot=mode==='bot'&&botSide===color;
 const name=g?.[side]||(mode==='local'?localMatch?.[side]:isBot?activeBot.name:practice?.owner||currentUserName()||'You')||(color==='w'?'White':'Black');
 return {name,avatar:isBot?botAvatar(activeBot,'small'):userAvatar(name)};
}
function reviewTrendMarkup(interactive=false){
 const points=reviewTrend(analysis,sfReviewJob?.result?.initial);
 if(!points.length)return '';
 const x=p=>(3+p.x*2.94).toFixed(2),y=p=>(4+p.y*.64).toFixed(2);
 const line=points.map((p,i)=>(i?'L':'M')+x(p)+' '+y(p)).join(' ');
 const area=line+' L297 68 L3 68 Z';
 const active=points[reviewIndex+1];
 return `<div class="review-trend"><div class="review-trend-head"><span>Position trend</span><small>White advantage ↑</small></div><div class="review-trend-plot"><svg viewBox="0 0 300 72" preserveAspectRatio="none" aria-hidden="true"><path d="M3 36H297" stroke="#ffffff26" stroke-width="1" stroke-dasharray="3 3"/><path d="${area}" fill="#9fbb8733"/><path d="${line}" fill="none" stroke="#bfd5a6" stroke-width="1.35" vector-effect="non-scaling-stroke"/>${points.slice(1).map(p=>p.grade?`<circle cx="${x(p)}" cy="${y(p)}" r="2.3" fill="${p.grade.color}"/>`:'').join('')}${interactive&&active?`<path d="M${x(active)} 0V72" stroke="#e9efe1" opacity=".65" stroke-width="1"/><circle cx="${x(active)}" cy="${y(active)}" r="3.5" fill="#e9efe1" stroke="#20251f" stroke-width="1"/>`:''}</svg>${interactive?`<input class="review-scrubber" type="range" min="-1" max="${analysis.length-1}" value="${reviewIndex}" step="1" data-review-scrub aria-label="Select review position" aria-valuetext="${reviewIndex<0?'Starting position':'Move '+(reviewIndex+1)+' of '+analysis.length}">`:''}</div></div>`;
}
function reviewOverview(){
 const stats=reviewSummary(analysis),white=reviewPlayerInfo('white'),black=reviewPlayerInfo('black'),bot=getBot(selectedCoach().id);
 const accuracy=s=>s.accuracy===null?'—':s.accuracy.toFixed(1)+'%';
 const important=analysis.filter(m=>['Mistake','Blunder'].includes(m.label)).length;
 const text=important?`There ${important===1?'was one mistake or blunder':`were ${important} mistakes and blunders`} across both sides. Let’s look at the decisions that changed the game.`:'Both players’ moves are analyzed. Let’s walk through the positions and see what worked.';
 return `<section class="review-overview">${coachSelectMarkup()}<div class="review-coach-body">${botAvatar(bot,'small')}<div class="review-coach-message"><div class="review-coach-meta"><strong>${esc(bot.name)}</strong></div><p class="coach-explanation">${esc(coachVoice(bot.id,text,{context:'summary'}))}</p></div></div>${reviewTrendMarkup()}<table class="review-summary-table" aria-label="Both players' move review"><thead><tr><th scope="col">Move quality</th><th scope="col"><div class="review-summary-person">${white.avatar}<strong title="${esc(white.name)}">${esc(white.name)}</strong><small>White</small></div></th><th scope="col"><div class="review-summary-person">${black.avatar}<strong title="${esc(black.name)}">${esc(black.name)}</strong><small>Black</small></div></th></tr></thead><tbody><tr class="review-summary-accuracy"><th scope="row">Est. accuracy</th><td>${accuracy(stats.white)}</td><td>${accuracy(stats.black)}</td></tr>${reviewGrades.map(g=>`<tr class="review-summary-grade review-grade-${g.id} ${!stats.white.counts[g.id]&&!stats.black.counts[g.id]?'review-grade-zero':''}"><th scope="row">${reviewGradeBadge(g)}<span>${esc(g.name)}</span></th><td>${stats.white.counts[g.id]}</td><td>${stats.black.counts[g.id]}</td></tr>`).join('')}<tr class="review-summary-total"><th scope="row">Moves played</th><td>${stats.white.moves}</td><td>${stats.black.moves}</td></tr></tbody></table><details class="review-estimate-details"><summary>How accuracy is estimated</summary><p>Rookhouse averages 100 × exp(−engine loss / 200) for each side. This is an estimate from the saved engine search, not an Elo rating or a third-party accuracy score. Brilliant candidates are engine-checked sacrifice candidates.</p></details><div class="review-summary-actions"><button type="button" class="primary full review-start" data-do="startReview">Start review ${ico('arrow',17)}</button><button type="button" class="quiet full" data-do="closeReview">Game history</button></div></section>`;
}
function stopReviewPlayback(){
 clearTimeout(reviewPlayTimer);reviewPlayTimer=null;reviewPlaying=false;
}
function startGuidedReview(){
 if(page!=='review'||!analysis?.length)return;
 stopReviewPlayback();reviewPhase='guided';reviewIndex=0;coachQuestion='why';render();window.scrollTo({top:0,behavior:'instant'});
}
function showReviewOverview(){
 if(page!=='review'||!analysis||activeVariant()!=='standard')return;
 stopReviewPlayback();reviewPhase='summary';reviewIndex=-1;coachQuestion='why';render();window.scrollTo({top:0,behavior:'instant'});
}
function advanceReviewPlayback(){
 if(!reviewPlaying||page!=='review'||reviewPhase!=='guided'||!analysis){stopReviewPlayback();return;}
 if(reviewIndex>=analysis.length-1){stopReviewPlayback();render();return;}
 selectReviewMove(reviewIndex+1,true);
 if(reviewIndex>=analysis.length-1){stopReviewPlayback();render();return;}
 reviewPlayTimer=setTimeout(advanceReviewPlayback,1250);
}
function toggleReviewPlayback(){
 if(page!=='review'||reviewPhase!=='guided'||!analysis?.length)return;
 if(reviewPlaying){stopReviewPlayback();return render();}
 if(reviewIndex===analysis.length-1)reviewIndex=-1;
 reviewPlaying=true;advanceReviewPlayback();
}
function guidedReviewControls(){
 const button=(action,label,content,disabled=false)=>`<button type="button" data-do="${action}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${content}</button>`;
 return `<div class="review-footer">${reviewTrendMarkup(true)}<div class="review-position-counter"><span>${reviewIndex<0?'Starting position':`Move ${reviewIndex+1} of ${analysis.length}`}</span><span>${reviewIndex<0?'':esc(analysis[reviewIndex]?.san||'')}</span></div><div class="review-playback">${button('reviewFirst','First position','<span aria-hidden="true">|‹</span>',reviewIndex<0)}${button('reviewBack','Previous move',ico('back',18),reviewIndex<0)}${button('reviewPlay',reviewPlaying?'Pause replay':'Play moves',reviewPlaying?'Ⅱ':'▶︎',!analysis.length)}${button('reviewNext','Next move',ico('arrow',18),reviewIndex>=analysis.length-1)}${button('reviewLast','Last position','<span aria-hidden="true">›|</span>',reviewIndex>=analysis.length-1)}</div><div class="review-secondary">${activeVariant()==='standard'&&analysis.length?`<button type="button" class="quiet" data-sf-action="from-review">Explore position</button><button type="button" class="quiet" data-do="reviewOverview">Summary</button>`:''}<button type="button" class="quiet" data-do="closeReview">Game history</button></div>${activeVariant()==='standard'&&analysis.length?`<details class="review-engine-details" data-render-key="review-engine-details"><summary>Engine details</summary>${liteAnalysisPanel(getBoardState())}</details>`:''}</div>`;
}
function moveTimeMarkup(ms,max,side){
 const label=formatMoveTime(ms);
 const title=ms===null?'Time not recorded':label+' used on the clock';
 return `<span class="review-move-time ${side}-time" title="${esc(title)}" aria-label="${esc(title)}"><span class="move-time-track" aria-hidden="true"><i style="--time-width:${moveTimeWidth(ms,max).toFixed(2)}%"></i></span><span class="move-time-label">${esc(label)}</span></span>`;
}
function reviewMoveButton(move,strip=false){
  if(!move)return '';
  const {piece,text}=reviewNotation(move.san);
  const icon=piece?`<svg class="review-piece-icon ${move.color==='White'?'solid':'outline'}" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="${reviewPiecePaths[piece]}"/></svg>`:'';
  const grade=gradeInfo(analysis[move.index]?.label);
  return `<button type="button" class="review-move ${grade?'review-grade-'+grade.id:''} ${reviewIndex===move.index?'chosen':''}" data-review="${move.index}" data-render-key="${strip?'strip':'review'}-move:${move.index}" aria-label="${esc('Move '+move.number+', '+move.color+': '+move.san+(grade?' · '+grade.name:''))}" ${reviewIndex===move.index?'aria-current="true"':''}><span class="review-notation">${reviewGradeBadge(grade)}${icon}<span>${esc(text)}</span></span></button>`;
}
function reviewMoveList(){
 const timing=humanMoveTimes(mode==='online'?current():practice,analysis.length,mode==='online'||mode==='local');
 const cell=move=>reviewMoveButton(move);
 return `<div class="review-moves-scroll" data-scroll-region="review-moves"><table class="review-moves-table ${timing?'has-move-times':''}" aria-label="Game moves"><thead><tr><th scope="col">#</th><th scope="col">White</th><th scope="col">Black</th>${timing?'<th scope="col" class="move-time-heading" title="Time used on the chess clock">Time</th>':''}</tr></thead><tbody>${reviewMovePairs(analysis).map(pair=>`<tr data-render-key="review-pair:${pair.number}"><th scope="row">${pair.number}.</th><td>${cell(pair.white)}</td><td>${cell(pair.black)}</td>${timing?`<td class="review-time-cell">${pair.white?moveTimeMarkup(timing.times[pair.white.index],timing.max,'white'):''}${pair.black?moveTimeMarkup(timing.times[pair.black.index],timing.max,'black'):''}</td>`:''}</tr>`).join('')||'<tr><td colspan="3" class="list-empty">No moves played.</td></tr>'}</tbody></table></div>`;
}
function mobileReviewHeader(){
 const summary=reviewPhase==='summary'&&activeVariant()==='standard';
 const canReturn=!summary&&activeVariant()==='standard'&&analysis?.length;
 return `<div class="mobile-review-header"><button type="button" class="quiet" data-do="${canReturn?'reviewOverview':'closeReview'}" aria-label="${canReturn?'Back to summary':'Back to game history'}">${ico('back',23)}</button><div><strong>Game review</strong><small>${summary?'Match summary':analysis?.length?'Move '+Math.max(0,reviewIndex+1)+' of '+analysis.length:'Move replay'}</small></div>${summary?'<span class="mobile-review-header-end"></span>':`<button type="button" class="quiet" data-do="flip" aria-label="Flip board" title="Flip board">${ico('flip',21)}</button>`}</div>`;
}
function mobileReviewControls(){
 const row=analysis[reviewIndex],q=row?.coach,last=reviewIndex>=analysis.length-1,standard=activeVariant()==='standard';
 return `<div class="mobile-review-navigation"><div class="mobile-review-rail"><button type="button" class="quiet" data-do="reviewBack" aria-label="Previous move" ${reviewIndex<0?'disabled':''}>${ico('back',22)}</button><div class="mobile-review-strip" data-scroll-region="mobile-review-strip" aria-label="Game moves">${reviewMovePairs(analysis).map(pair=>`<div class="mobile-review-pair" data-render-key="strip-pair:${pair.number}"><span class="mobile-review-number">${pair.number}.</span>${reviewMoveButton(pair.white,true)}${reviewMoveButton(pair.black,true)}</div>`).join('')}</div><button type="button" class="quiet" data-do="reviewNext" aria-label="Next move" ${last?'disabled':''}>${ico('arrow',22)}</button></div><div class="mobile-review-actions">${standard&&q?`<div class="mobile-review-questions" role="group" aria-label="Coach questions">${[['why','Explain','learn'],['better','Better','sparkle'],['reply','Reply','eye']].map(([id,label,icon])=>`<button type="button" data-coach-question="${id}" aria-pressed="${coachQuestion===id}">${ico(icon,18)}<span>${label}</span></button>`).join('')}</div>`:''}<button type="button" class="primary mobile-review-next" data-do="${last&&standard?'reviewOverview':'reviewNext'}" ${last&&!standard?'disabled':''}>${last&&standard?'Finish':'Next move'} ${ico('arrow',18)}</button></div></div><details class="mobile-review-more" data-render-key="mobile-review-more"><summary>Move list &amp; review tools</summary></details>`;
}
let centeredMobileReview='';
function centerMobileReviewMove(){
 const strip=app.querySelector('.mobile-review-strip');
 if(!strip||page!=='review'||!strip.clientWidth){centeredMobileReview='';return;}
 const key=matchSerial+':'+reviewIndex;
 if(key===centeredMobileReview)return;
 centeredMobileReview=key;
 const message=app.querySelector('.review-coach-message');if(message)message.scrollTop=0;
 const chosen=strip.querySelector('[aria-current="true"]');
 if(chosen){const item=chosen.getBoundingClientRect(),rail=strip.getBoundingClientRect();strip.scrollLeft+=item.left-rail.left-(rail.width-item.width)/2;}
 else strip.scrollLeft=0;
}
function selectReviewMove(index,autoplay=false){
 if(page!=='review'||!analysis||!Number.isInteger(index))return;
 if(!autoplay)stopReviewPlayback();reviewPhase='guided';reviewIndex=reviewMoveIndex(index,analysis.length);coachQuestion='why';render();
 const list=app.querySelector('.review-moves-scroll'),chosen=list?.querySelector('[aria-current="true"]');
 if(chosen){
  const bounds=list.getBoundingClientRect(),header=list.querySelector('thead').getBoundingClientRect(),item=chosen.getBoundingClientRect();
  if(item.top<header.bottom)list.scrollTop-=header.bottom-item.top;
  else if(item.bottom>bounds.bottom)list.scrollTop+=item.bottom-bounds.bottom;
 }else if(list&&reviewIndex===-1)list.scrollTop=0;
}

function gamePanel(){const r=result(),g=current(),isReview=page==='review';
if(mode==='online'&&g&&!playerColor()&&!isReview)return `<section class="playpanel watch-panel"><div class="panel-name">${ico('eye',20)} Spectating</div><div class="panel-inset"><div class="watch-live-label">${r?'Finished':'<i class="watch-live-dot"></i> Live'}</div><h2>${esc(g.white)} vs. ${esc(g.black)}</h2><p class="muted">${esc(variantName(activeVariant()))} · Online match</p><div class="watch-status">${r?(r==='draw'?'Draw':esc(g[r])+' won'):'Live now'}</div>${variantStatus()}<p class="minor-hint">Read-only view. You cannot move pieces or resign this match.</p>${click('flip',ico('flip',17)+' Flip board','subdued-btn full')}${click('copyGame',ico('friend',17)+' Copy game link','subdued-btn full')}<h3>Moves <small>${g.moves.length}</small></h3><div class="move-scroller" data-scroll-region="spectator-moves">${g.moves.map((m,i)=>`<div class="move-pair"><span>${i+1}.</span><strong>${esc(m)}</strong></div>`).join('')||'<p class="muted">Waiting for the first move.</p>'}</div>${go('friends','Back to friends','primary full')}</div></section>`;
if(isReview&&!analysis)return `<section class="playpanel live-panel"><div class="match-panel-title">Game review</div><div class="panel-inset">${reviewPending?`<div id="sf-review-progress-text" role="status">${esc(engineProgressText(sfReviewJob))}</div><div class="end-progress-track"><div id="sf-review-progress-bar" style="width:${engineProgressWidth(sfReviewJob)}%"></div></div>`:`<p>${esc(reviewError||'Open a completed game to review its moves.')}</p><button class="subdued-btn full" data-do="review">Retry review</button>`}<button class="quiet full" data-do="closeReview">Back to board</button></div></section>`;
if(!isReview)return `<section class="playpanel live-panel game-live-simplified"><div class="match-panel-title">${ico('game',19)} ${mode==='online'?'Online match':mode==='bot'?'Bot match':'Local match'} ${mode==='online'&&g?.rated?pill('Rated','rated-pill'):''}</div><div class="live-playing-illustration">${ico(r?'trophy':c.isCheck()?'bolt':'game',32)}<h3>${r?'Game finished':c.isCheck()?'King in check':`${c.turn()==='w'?'White':'Black'} to move`}</h3><p>${r?(laserGame()?'Open the game result.':'Open the game result to see the quick review.'):mode==='bot'?'Playing against a bot.':mode==='online'?'Play your move when it’s your turn.':'Pass the device after each move.'}</p></div>${variantStatus()}${laserControls()}${mode==='bot'?watchShareControl():''}<div class="game-actions">${g?.tournamentId?`<button class="primary full" data-tournament-open="${esc(g.tournamentId)}">${ico('trophy',18)} Tournament bracket</button>`:''}${mode==='online'&&gameId?click('copyGame',`${ico('friend',17)} Copy game link`,'full'):''}${r?click('openGameEnd',`${ico('trophy',17)} Show result`,'full'):''}${click('flip',`${ico('flip',17)} Flip board`)}${!r&&queue.length?click('cancelPremove',`Cancel premoves (${queue.length}/5)`,'full cancel-queue'):''}${!r?drawControls()+click('resign','Resign'):click('review',`${ico('chart',17)} Full review`)}</div><div class="panel-footnote">${mode==='online'?'Online moves are validated by the server.':'Practice games do not affect online Elo.'}<br>Right-drag to predict · Right-click to mark a square</div></section>`;
return `<section class="playpanel live-panel review-panel ${reviewPhase==='summary'?'review-summary-panel':'review-guided-panel'}"><div class="match-panel-title">${ico('game',19)} Game review ${r?`<span class="review-result" title="${r==='draw'?'Draw':r==='white'?'White wins':'Black wins'}">${r==='draw'?'½–½':r==='white'?'1–0':'0–1'}</span>`:''}</div>${reviewPhase==='summary'&&activeVariant()==='standard'&&analysis.length?reviewOverview():`${activeVariant()==='standard'&&analysis.length?coachReviewPanel():`<div class="review-coach"><p class="muted">${analysis.length?'Replay the recorded moves. Standard Stockfish grades are not available for this variant.':'No moves were played in this game.'}</p></div>`}${analysis.length?`<div class="review-guide-action"><button type="button" class="primary full" data-do="${reviewIndex>=analysis.length-1&&activeVariant()==='standard'?'reviewOverview':'reviewNext'}" ${reviewIndex>=analysis.length-1&&activeVariant()!=='standard'?'disabled':''}>${reviewIndex>=analysis.length-1&&activeVariant()==='standard'?'Finish review':'Next move'} ${ico('arrow',16)}</button></div>`:''}${analysis.length?mobileReviewControls():''}${reviewMoveList()}${guidedReviewControls()}`}</section>`;}

function roomGate(kind){
  const name=kind==='game'?'Private game room':'Chess invitation';
  const loading=roomLoading&&token;
  const missing=!!state&&!loading;
  return `<section class="room-state panel-inset"><div class="room-state-icon">${ico(kind==='game'?'game':'friend',35)}</div><h2>${loading?'Loading match…':!token?`Sign in to ${kind==='game'?'open the game':'join the invitation'}`:missing?kind==='game'?'Match not found':'Invitation unavailable':name}</h2><p>${loading?'Getting the saved board, players, and clocks from the server.':!token?'Use your Rookhouse account. You will return to this link after signing in.':kind==='game'?'This link may be incorrect, or the match has not loaded yet.':'This invitation might have been accepted or canceled.'}</p>${!token?`<div class="room-actions">${go('login','Sign in','primary')}${go('register','Create account','subdued-btn')}</div>`:`<div class="room-actions">${click('refreshRoom',`${ico('history',16)} Retry`,'primary')}${go('play','Back to play','subdued-btn')}</div>`}${lastRoomError?`<small class="room-error">${esc(lastRoomError)}</small>`:''}</section>`;
}
function waitingView(){
  if(!token)return roomGate('waiting');
  const invite=state?.challenge?.id===activeChallengeId?state.challenge:state?.challenges?.find(x=>x.id===activeChallengeId);
  const accepted=linkedGame();
  if(!invite){
    if(accepted)return `<section class="room-state panel-inset"><h2>Match is ready!</h2><p>Your opponent accepted. Continue to your game.</p><button class="primary" data-game="${esc(accepted)}">Open game ${ico('arrow',16)}</button></section>`;
    return roomGate('invite');
  }
  const sender=invite.from===getMe()?.name;
  const canAccept=!sender&&(!invite.to||invite.to===getMe()?.name);
  const receiver=invite.to||'Anyone with the link';
  return `<section class="waiting-room"><div class="room-eyebrow">${ico('clock',17)} LIVE INVITATION</div><div class="waiting-room-top"><div class="waiting-symbol">♜</div><div><h2>${sender?'Waiting for your opponent':canAccept?'You have been invited':'Private invitation'}</h2><p>${sender?`${esc(receiver)} can join this game by accepting the invitation.`:`${esc(invite.from)} invited ${esc(receiver)} to a chess match.`}</p></div></div><div class="waiting-details"><div><small>White / Black</small><strong>${esc(invite.color==='random'?'Random':invite.color)}</strong></div><div><small>Time control</small><strong>${invite.minutes} min + ${invite.increment}s</strong></div><div><small>Rating</small><strong>${normalizeVariant(invite.variant)!=='standard'?variantName(invite.variant)+' · Casual':invite.rated?'Rated':'Casual'}</strong></div></div><div class="room-link"><label for="invite-room-link">Invitation link</label><div><input id="invite-room-link" readonly value="${esc(inviteURL(activeChallengeId))}" aria-label="Shareable invitation URL"><button class="subdued-btn" data-do="copyInvite">${ico('friend',17)} Copy link</button></div></div><div class="waiting-actions">${canAccept?`<button class="primary" data-accept="${esc(invite.id)}">${ico('check',17)} Accept & play</button>`:''}${sender?`<button class="subdued-btn" data-do="cancelChallenge">Cancel invitation</button>`:''}${!canAccept&&!sender?`<p>This invitation is addressed to ${esc(invite.to)}. Sign in to that account to accept.</p>`:''}${go('play','Go to Play','quiet')}</div><p class="room-hint">${sender?'This room updates automatically when your friend accepts. You can refresh without losing the invitation.':'After accepting, both players are taken to the same game URL.'}</p></section>`;
}
function isFocusedMatch(){return page==='game'&&!result()&&(mode!=='online'||!!playerColor());}
function drawControls(){
  const offer=mode==='online'?current()?.drawOffer:localDrawOffer;
  const mine=mode==='online'&&offer?.from===currentUserName();
  const button=(action,label,extra='')=>`<button type="button" class="${extra}" data-do="${action}" ${drawBusy?'disabled':''}>${label}</button>`;
  if(!offer)return button('drawOffer','Draw','draw-button');
  if(mine)return `<span class="draw-status" role="status">Draw offered</span>${button('drawCancel','Cancel offer')}`;
  const text=mode==='online'?'Opponent offers a draw':(offer.from==='white'?'Black':'White')+', agree to a draw?';
  return `<span class="draw-status" role="status">${text}</span>${button('drawAccept','Accept draw','draw-button')}${button('drawDecline','Decline')}`;
}
function mobileMatchActions(){
  return `<div class="mobile-variant-controls">${variantStatus()}${laserControls()}</div><div class="mobile-match-actions">${drawControls()}${click('resign','Resign','match-resign')}${predictionTools()}${queue.length?click('cancelPremove',`Cancel premoves (${queue.length}/5)`,'match-premove'):''}</div>`;
}
async function handleDrawAction(request){
  if(!isFocusedMatch()||drawBusy)return;
  if(mode==='online'){
    const offer=current()?.drawOffer;
    drawBusy=true;drawEpoch++;render();
    try{await action(request,{game:gameId,drawOffer:offer?.id});}
    finally{drawBusy=false;render();}
    return;
  }
  updateClocks();
  if(result())return;
  if(mode==='bot'){
    if(request!=='draw_offer')return;
    // A bot can refuse an early draw or when it has a meaningful advantage.
    if((botLaser?botLaserPly:c.history().length)<8||(botSide==='w'?1:-1)*evaluate(c)>100){
      notice='The bot declined the draw.';return render();
    }
  }else{
    if(request==='draw_offer'){
      if(!localDrawOffer)localDrawOffer={from:c.turn()==='w'?'white':'black'};
      return render();
    }
    if(!localDrawOffer)return;
    if(request==='draw_decline'||request==='draw_cancel'){localDrawOffer=null;return render();}
    if(request!=='draw_accept')return;
  }
  if(c.history().length||botLaserPly){
    const side=c.turn()==='w'?'white':'black';
    clock[side+'Ms']=Math.max(0,clock[side+'Ms']-(Date.now()-clock.updated));
  }
  localDrawOffer=null;cancelBot();queue=[];promotionMoves=null;selected=null;localResult='draw';render();
}
function boardLayout(kind='game'){if(mode==='online'&&!current()&&kind!=='preview'&&page==='game')return roomGate('game');const preview=kind!=='game'&&kind!=='review';const focus=kind==='game'&&(isFocusedMatch()||(gameEndUI.mate&&!gameEndUI.dismissed));return `<div class="play-grid ${kind==='review'?'game-review-grid '+(analysis&&reviewPhase==='summary'&&activeVariant()==='standard'&&analysis.length?'mobile-review-summary':analysis&&analysis.length?'mobile-review-guided':'mobile-review-state'):preview?'mobile-play-preview':focus?'mobile-focused-match':''}">${kind==='review'?mobileReviewHeader():''}<div class="game-main"><div class="board-topline"><div class="board-crumb">${ico('game',15)} ${preview?(page==='variants'?'CHESS VARIANTS':variantName(chosenVariant).toUpperCase()):page==='review'?'ANALYSIS BOARD':variantName(activeVariant()).toUpperCase()}</div>${!preview?pill(result()?'Finished':c.turn()==='w'?'White to move':'Black to move',result()?'':'green-text'):''}</div>${preview?`<div class="player preview-player">${userAvatar('Opponent')}<div><strong>Opponent</strong><small>Waiting for a challenge</small></div><div class="clock placeholder-clock">${timeText(prefs.minutes*60000)}</div></div>`:player(flip?'white':'black')}${kind==='review'&&activeVariant()==='standard'&&c.history().length?'<div class="evaluation-board">'+evaluationMarkup(reviewScore(),flip):''}<div class="board-shell ${!preview&&result()?`outcome-${resultPerspective().kind}`:''} ${kind==='game'&&mode==='local'&&localMatch?.rotate?`local-piece-turning facing-${localPieceAngle(c.turn(),true)}`:''}">${boardView(!preview)}${preview?'':gameMateOverlay()+gameEndDialog()}</div>${kind==='review'&&activeVariant()==='standard'&&c.history().length?'</div>':''}${preview?`<div class="player preview-player">${userAvatar(currentUserName()||'You')}<div><strong>${esc(currentUserName()||'You')}</strong><small>${getMe()?`${getMe().rating} Elo`:'Ready to play'}</small></div><div class="clock placeholder-clock">${timeText(prefs.minutes*60000)}</div></div>`:player(flip?'black':'white')}${focus&&drawing?predictionPalette():''}${!preview?`<div class="below-board"><span>${result()?'Game over':queue.length?`${queue.length} / 5 queued`:premoveAllowed()?'Opponent’s turn':c.isCheck()?'Check!':`${c.turn()==='w'?'White':'Black'} to move`}</span>${focus&&!result()?predictionTools():''}${click('flip',`${ico('flip',16)} Flip`)}${mode==='online'&&gameId?click('copyGame',`${ico('friend',16)} Share`):''}${page!=='review'&&!result()&&(mode!=='online'||playerColor())?click('resign','Resign'):''}</div>`:''}</div>${focus&&!result()?mobileMatchActions():''}${preview?sidebarGamePanel(true):gamePanel()}</div>`;}
function dashboard(){
  const me=getMe(),mine=(state?.games||[]).filter(g=>[g.white,g.black].includes(me?.name));
  const finished=mine.filter(g=>g.result);
  const wins=finished.filter(g=>(g.result==='white'?g.white:g.result==='black'?g.black:null)===me?.name).length;
  const daily=puzzles[dailyPuzzleIndex()],path=currentLearningPath(),next=path.next;
  const bot=getBot(selectedBotId);
  const clocks=[[3,0],[5,0],[10,0],[15,10]];
  if(!clocks.some(([m,i])=>m===prefs.minutes&&i===prefs.increment))clocks[3]=[prefs.minutes,prefs.increment];
  const stats=[['Online Elo',me?.rating],['Played',mine.length],['Wins',wins],['Win rate',finished.length?Math.round(wins/finished.length*100)+'%':'—']];
  return `<div class="club-home">
    <section class="club-start">
      <img class="club-art" src="/club.svg" alt="">
      <div class="club-intro">
        <h2>Play chess</h2>
        <div class="club-clocks" role="group" aria-label="Time per player">
          ${clocks.map(([m,i])=>`<button type="button" aria-pressed="${prefs.minutes===m&&prefs.increment===i}" data-minutes="${m}" data-increment="${i}">${timeName(m,i)}</button>`).join('')}
        </div>
        <div class="club-actions">
          ${go('play',`Choose opponent ${ico('arrow',18)}`,'primary')}
          <button class="club-friend" data-page="play" data-play-pane="friend">${ico('friends',18)} Play a friend</button>
        </div>
      </div>
    </section>
    <div class="club-practice">
      <button class="club-training" data-learn-puzzle-mode="daily">
        <span class="club-artwork" aria-hidden="true">${miniBoard(daily.fen)}</span>
        <span><strong>Daily puzzle</strong><small>${esc(challengeCategories[daily.category])}</small></span>${ico('arrow',18)}
      </button>
      <button class="club-training" data-page="bots">
        <span class="club-artwork" aria-hidden="true">${botAvatar(bot,'medium')}</span>
        <span><strong>Play a bot</strong><small>${esc(bot.name)} · ${bot.elo} Elo</small></span>${ico('arrow',18)}
      </button>
      <button class="club-training" ${next?pathNodeAction(next):'data-learn-section="library"'}>
        <span class="club-artwork club-book">${ico('learn',32)}</span>
        <span><strong>${next?path.completed?'Continue learning':'Start learning':'Opening library'}</strong><small>${esc(next?.title||'Explore openings')}</small></span>${ico('arrow',18)}
      </button>
    </div>
    ${me?`<div class="club-stats">${stats.map(([label,value])=>`<div><small>${label}</small><strong>${value}</strong></div>`).join('')}</div>`:''}
    <div class="club-lists">
      <section><div class="section-header"><h3>Recent games</h3>${go('history','View all','quiet')}</div>
        ${gameList(historyGames(mine),5,'newest',true)}
      </section>
      <section><div class="section-header"><h3>Friends${me?` <span class="club-friend-count">(${me.friends?.length||0})</span>`:''}</h3>${go('friends','Find players','quiet')}</div>
        ${me?.friends?.length?`<div class="club-contacts">${me.friends.map(f=>`<a class="club-contact" data-render-key="club-friend:${esc(f)}" href="${profilePath(f)}" data-player-profile="${esc(f)}" title="${esc(f)}" aria-label="View ${esc(f)}'s profile">${userAvatar(f)}<small>${esc(f)}</small></a>`).join('')}</div>`:`<p>Search by username to add a friend or watch their game.</p>`}
      </section>
    </div>
  </div>`;
}
function botAvatar(bot,size='medium'){
  const photo=['mythic','duckymon'].includes(bot.id)?`/bots/${bot.id}.webp`:
    ['mf-bot','ziathegoat','gxldennnn','sonneti-larper'].includes(bot.id)?`/bots/${bot.id}.svg`:null;
  return `<span class="personality-avatar ${size} ${photo?'photo':''}${bot.id==='mythic'?' mythic-portrait':bot.id==='duckymon'?' duckymon-portrait':''}" data-render-key="avatar:${size}:${bot.id}" style="--bot-color:${bot.color}" aria-hidden="true">${photo?`<img src="${photo}" alt="">`:botArtwork(bot.id)}</span>`;
}
function botPicker(){
  const selected=getBot(selectedBotId);
  return `<div class="bot-selector">
    <div class="bot-featured" aria-label="Selected bot">
      ${botAvatar(selected,'featured')}
      <div class="bot-featured-copy"><div class="bot-category-label">${esc(selected.category)}</div><h2>${esc(selected.name)} <span>${selected.elo}</span></h2><p>${esc(selected.tag)}</p><p class="minor-hint">Openings · ${esc(openingProfile(selected).preferred.join(' · '))}</p><div class="bot-preview-quote">“${esc(botLine(selected,'intro'))}”</div></div>
    </div>
    <div class="bot-picker-caption"><strong>Choose your opponent</strong><small>${BOTS.length} bots</small></div>
    <div class="bot-category-list">
      ${BOT_CATEGORIES.map(category=>{
        const members=BOTS.filter(bot=>bot.category===category),open=openBotCategories.has(category);
        return `<section class="bot-category"><button class="bot-category-button" data-bot-category="${esc(category)}" aria-expanded="${open}">${botAvatar(members[0],'tiny')}<strong>${esc(category)}</strong><small>${members.length} ${members.length===1?'bot':'bots'}</small><span class="bot-chevron ${open?'expanded':''}">${ico('chevron',14)}</span></button>
        ${open?`<div class="bot-card-grid">${members.map(bot=>`<button class="bot-card ${bot.id===selectedBotId?'selected':''}" data-bot-id="${bot.id}" aria-pressed="${bot.id===selectedBotId}" title="${esc(bot.tag)}">${botAvatar(bot,'card')}<strong>${esc(bot.name)}</strong><small>${bot.elo} Elo</small></button>`).join('')}</div>`:''}</section>`;
      }).join('')}
    </div>
  </div>`;
}
function botSpeechBubble(){
  const message=botMessages.at(-1);
  if(!message||page!=='game')return '';
  return `<div class="bot-avatar-bubble bot-bubble-enter" data-bot-message="${message.id}" role="status" aria-live="polite" aria-atomic="true"><span>${esc(message.text)}</span></div>`;
}
// Load the selected artwork while configuring the match so a same-device game can
// continue on the open page if connectivity drops. The match itself requires no API.
const localArtwork=new Map();
function primeLocalArtwork(){
 const fixed=fixedLegacyThemes[localSetup.variant];
 const urls=prefs.angled&&!fixed?[`/angled/${prefs.angledBoard}.webp`,`/angled/${prefs.angledSet}.webp`]:[boardSrc(fixed?.board),...['w','b'].flatMap(color=>['k','q','r','b','n','p'].map(type=>pieceSrc({color,type},fixed?.pieces)))];
 for(const url of urls)if(!localArtwork.has(url)){
  const img=new Image();
  localArtwork.set(url,img);
  img.onerror=()=>localArtwork.delete(url);
  img.src=url;
 }
}
function localSetupView(){
 const draft=localSetup,names=localPlayers(draft,currentUserName()),options=(values,current)=>values.map(([value,label])=>`<option value="${esc(value)}" ${value===current?'selected':''}>${esc(label)}</option>`).join('');
 const nameRow=(side,label,color)=>`<label class="local-setting local-name"><span class="local-setting-label">${pieceHTML({type:'k',color},{set:DEFAULT_PIECES})}${label}</span><input data-local-name="${side}" aria-label="${label} player name" maxlength="32" autocomplete="off" value="${esc(draft[side]??names[side])}"></label>`;
 return `<section class="local-setup" aria-labelledby="local-title">
 <div class="local-setup-header"><button type="button" class="quiet local-back" data-page="play" aria-label="Back to Play">${ico('back',21)}</button><div><h2 id="local-title">Play in person</h2><p>Share a device with a friend · Unrated</p></div><span></span></div>
 <div class="local-settings">
 <div class="local-players">${nameRow('white','White','w')}<button type="button" class="local-swap" data-local-swap aria-label="Swap white and black players" title="Swap players"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/></svg></button>${nameRow('black','Black','b')}</div>
 <label class="local-setting"><span>Game type</span><select data-local-field="variant" aria-label="Game type">${options(localTypes.map(id=>[id,variantName(id)]),draft.variant)}</select></label>
 <label class="local-setting"><span>Time control</span><select data-local-field="time" aria-label="Time control">${options([...localTimes.map(([m,i])=>[m+':'+i,timeName(m,i)]),['custom','Custom']],draft.time)}</select></label>
 ${draft.time==='custom'?`<div class="local-custom-time"><label>Minutes per player<input type="number" min="1" max="180" data-local-number="minutes" value="${esc(draft.minutes)}"></label><label>Increment (sec)<input type="number" min="0" max="60" data-local-number="increment" value="${esc(draft.increment)}"></label></div>`:''}
 <label class="local-setting local-rotate"><span>Turn pieces each move<small>Turn the pieces toward the next player without moving the board.</small></span><input type="checkbox" class="local-switch" data-local-field="rotate" ${draft.rotate?'checked':''} aria-label="Turn pieces each move"></label>
 </div><button type="button" class="quiet local-variants" data-page="variants">Explore more chess variants ${ico('arrow',15)}</button>
 <div class="local-start"><button class="primary full big-start" data-do="local">Play ${ico('arrow',19)}</button></div>
 </section>`;
}
function setupPanel(bot=false){return `<div class="setup-card ${bot?'personality-setup':''}"><div class="panel-name"><button class="quiet" data-page="play" aria-label="Back to Play">${ico('back',18)}</button>${bot?'Play a bot':'Play on one device'}</div><div class="panel-inset" ${bot?'data-scroll-region="bot-setup-panel"':''}>${bot?botPicker():''}<label class="panel-caption">PLAY AS</label><select id="color">${['random','white','black'].map(col=>`<option value="${col}" ${col===prefs.color?'selected':''}>${col[0].toUpperCase()+col.slice(1)}</option>`).join('')}</select><div class="panel-caption">GAME TYPE</div>${gameTypePicker()}${bot&&laserChoice?'<p class="minor-hint">Hold Ctrl and press comma (,) together on your turn after moving your first pawn.</p>':''}<div class="panel-caption">TIME CONTROL</div>${timePicker()}${bot?'':`<button class="primary full big-start" data-do="local">Start local match ${ico('arrow',17)}</button>`}</div>${bot?`<div class="bot-start-footer"><button class="primary full big-start" data-do="bot">Play ${esc(getBot(selectedBotId).name)} ${ico('arrow',17)}</button></div>`:''}</div>`;}
function setupLayout(bot=false){return `<div class="play-grid mobile-play-preview ${bot?'bot-setup-grid':''}"><div class="game-main"><div class="board-topline"><div class="board-crumb">${ico('game',15)} GAME PREVIEW</div></div><div class="player preview-player">${bot?botAvatar(getBot(selectedBotId),'small'):userAvatar('Player 2')}<div><strong>${bot?esc(getBot(selectedBotId).name):'Player 2'}</strong><small>${bot?getBot(selectedBotId).elo+' Elo':'Local opponent'}</small></div><span class="clock placeholder-clock">${timeText(prefs.minutes*60000)}</span></div>${boardView(false)}<div class="player preview-player">${userAvatar('You')}<div><strong>${esc(currentUserName()||'You')}</strong><small>White pieces</small></div><span class="clock placeholder-clock">${timeText(prefs.minutes*60000)}</span></div></div>${setupPanel(bot)}</div>`;}
let googleEnabled=null,googleLoading=false,googleBusy=false,googleReturnStarted=false,googleChoice=false,googleFormChoice='existing',googleError='';
const googleButton=(label='Continue with Google')=>`<button type="button" class="google-button" data-google-start="login" ${googleEnabled!==true||googleBusy?'disabled':''}><span class="google-mark" aria-hidden="true">G</span>${googleEnabled===null?'Checking Google sign-in…':label}</button>`;
const googleAvailability=()=>googleEnabled===false?'<p class="minor-hint">Google sign-in is currently unavailable. You can still use your Rookhouse password.</p>':'';
async function checkGoogleConfig(){
  if(googleEnabled!==null||googleLoading)return;
  googleLoading=true;
  try{const r=await fetch('/api/google?config=1',{cache:'no-store'});googleEnabled=r.ok&&(await r.json()).enabled===true;}catch{googleEnabled=false;}
  googleLoading=false;
  if(['login','register'].includes(page)||(page==='settings'&&settingsSection==='account'))render();
}
async function googleRequest(action,data={}){
  const r=await fetch('/api/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,...data})});
  const j=await r.json();if(!r.ok)throw Error(j.error||'Google sign-in failed.');return j;
}
async function startGoogle(intent,password){
  if(googleBusy||googleEnabled!==true)return;
  googleBusy=true;googleError='';render();
  try{const {url}=await googleRequest('start',{intent,password});const target=new URL(url);if(target.origin!=='https://accounts.google.com')throw Error('Invalid Google sign-in link.');location.assign(target.href);}
  catch(e){googleBusy=false;googleError=e.message;notice=e.message;render();}
}
async function finishGoogle(data={}){
  if(googleBusy)return;
  googleBusy=true;googleError='';render();
  try{
    const response=await googleRequest('finish',data);
    if(response.needsChoice){googleChoice=true;return;}
    if(!response.token)throw Error('Google sign-in did not finish.');
    token=response.token;localStorage.setItem('rook-token',token);state=null;authPassword='';
    await api('state');googleChoice=false;googleReturnStarted=false;googleBusy=false;
    if(response.linked){settingsSection='account';navigate('settings');notice='Google linked to your existing account.';return;}
    const returnTo=sessionStorage.getItem('rook-auth-return');sessionStorage.removeItem('rook-auth-return');
    if(returnTo&&(profileRoute(returnTo)||archiveRoute(returnTo))){history.replaceState(null,'',returnTo);route();return;}
    if(returnTo&&/^\/(?:game|challenge|variant)\/[a-f0-9]{24}$/.test(returnTo)){history.replaceState(null,'',returnTo);route();await loadRoom();return;}
    if(returnTo&&/^\/#\/(?:variant-room|spectate)\/[a-f0-9]{24}$/.test(returnTo)){history.replaceState(null,'',returnTo);route();return;}
    navigate('home');
  }catch(e){googleError=e.message;}
  finally{googleBusy=false;render();}
}
function beginGoogleReturn(){
  if(googleReturnStarted)return;
  googleReturnStarted=true;
  const error=new URLSearchParams(location.search).get('googleError');
  if(error){history.replaceState(null,'','/#/google-return');googleError=error==='cancelled'?'Google sign-in was cancelled.':error==='expired'?'Google sign-in expired. Please start again.':'Google could not verify your sign-in. Please try again.';render();return;}
  void finishGoogle();
}
function googleReturnView(){
  const existing=googleFormChoice==='existing';
  return `<div class="auth-scene"><div class="auth-graphic"><img src="/club.svg" alt=""></div><div class="auth-panel"><div class="auth-logo">${mark} Rookhouse</div><h1>${googleChoice?'Finish signing in':'Google sign-in'}</h1>${googleChoice?`<p class="muted">Keep your existing Rookhouse account, or choose a username for a new one.</p><div class="google-choices"><button type="button" data-google-choice="existing" aria-pressed="${existing}">Link existing account</button><button type="button" data-google-choice="new" aria-pressed="${!existing}">Create account</button></div><form id="google-finish-form"><label>Username<input name="name" autocomplete="username" minlength="3" maxlength="20" required></label>${existing?'<label>Rookhouse password<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>':''}<button class="primary full big-start" type="submit" ${googleBusy?'disabled':''}>${googleBusy?'Please wait…':existing?'Link and sign in':'Create account'}</button></form>`:'<p role="status">'+(googleError?'Sign-in did not finish.':'Verifying your Google account…')+'</p>'}${googleError?`<p class="google-error" role="alert">${esc(googleError)}</p>`:''}<p class="auth-swap">${go('login','Back to sign in','quiet')}</p></div></div>`;
}
function googleAccountSettings(me){
  return `<div class="google-account"><h3>Google sign-in</h3>${me.googleLinked?'<p class="google-linked" role="status">✓ Google account linked</p><p class="minor-hint">You can sign in with your linked Google account'+(me.hasPassword?' or your Rookhouse password.':'.')+'</p>':`<p class="minor-hint">Connect Google without changing your username, rating, friends or games.</p>${googleEnabled===true?`<form id="google-link-form"><label>Confirm your Rookhouse password<input name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128"></label><button class="google-button" type="submit" ${googleBusy?'disabled':''}><span class="google-mark" aria-hidden="true">G</span>Link Google account</button></form>`:googleAvailability()||'<p class="minor-hint">Checking Google sign-in…</p>'}`}</div>`;
}

function authView(){const login=page==='login';return `<div class="auth-scene"><div class="auth-graphic"><img src="/club.svg" alt=""></div><div class="auth-panel"><div class="auth-logo">${mark} Rookhouse</div><h1>${login?'Sign in':'Create your account'}</h1><form id="auth-form"><label>Username<input id="name" placeholder="Your username" autocomplete="username" minlength="3" maxlength="20" value="${esc(authName)}" required></label><label>Password<input id="password" placeholder="${login?'Your password':'At least 8 characters'}" autocomplete="${login?'current-password':'new-password'}" minlength="8" type="password" value="${esc(authPassword)}" required></label><button class="primary big-start full" type="submit">${login?'Sign in':'Create account'} ${ico('arrow',19)}</button></form><div class="google-divider"><span>or</span></div>${googleButton()}${googleAvailability()}<p class="auth-swap">${login?'New to Rookhouse?':'Already have an account?'} ${go(login?'register':'login',login?'Create an account':'Sign in','quiet')}</p></div></div>`;}
async function runFriendRequest(actionName,data){
  if(friendRequestBusy)return;
  friendRequestBusy=true;
  friendRequestEpoch++;
  render();
  try{await action(actionName,data);}
  finally{friendRequestBusy=false;render();}
}
function friendRequestButton(me,player){
  const request=(state?.friendRequests||[]).find(r=>(r.from===me.name&&r.to===player.name)||(r.to===me.name&&r.from===player.name));
  if(request?.from===me.name)return '<button class="smallbtn" disabled>Request sent</button>';
  const disabled=friendRequestBusy?'disabled':'';
  if(request?.to===me.name)return `<button class="smallbtn" data-friend-accept="${esc(request.id)}" ${disabled}>Accept request</button>`;
  return `<button class="smallbtn" data-friend="${esc(player.name)}" ${disabled}>Add friend</button>`;
}
function friendRequestsPanel(me){
  const requests=state?.friendRequests||[],incoming=requests.filter(r=>r.to===me.name),outgoing=requests.filter(r=>r.from===me.name);
  const disabled=friendRequestBusy?'disabled':'';
  const row=(r,received)=>{
    const name=received?r.from:r.to;
    return `<div class="friend-row friend-request-row" data-render-key="friend-request:${esc(r.id)}">${profileAvatarLink(name)}<div class="friend-name"><strong>${esc(name)}</strong><small>${received?'Wants to be your friend':'Awaiting acceptance'}</small></div><div class="friend-request-actions">${received?`<button class="smallbtn" data-friend-accept="${esc(r.id)}" aria-label="Accept friend request from ${esc(name)}" ${disabled}>Accept</button><button class="smallbtn" data-friend-decline="${esc(r.id)}" aria-label="Decline friend request from ${esc(name)}" ${disabled}>Decline</button>`:`<button class="smallbtn" data-friend-cancel="${esc(r.id)}" aria-label="Cancel friend request to ${esc(name)}" ${disabled}>Cancel</button>`}</div></div>`;
  };
  return `<section class="dash-panel" id="friend-requests"><h3>${ico('friend',17)} Friend requests</h3>${incoming.length?`<h4 class="friend-request-heading">Received (${incoming.length})</h4>${incoming.map(r=>row(r,true)).join('')}`:''}${outgoing.length?`<h4 class="friend-request-heading">Sent (${outgoing.length})</h4>${outgoing.map(r=>row(r,false)).join('')}`:''}${!incoming.length&&!outgoing.length?'<div class="list-empty">No pending friend requests.</div>':''}</section>`;
}
function friendSearchResults(me){
  const query=slug(friendSearch);
  const matches=findFriendMatches(state?.players||[],query,me);
  const empty=query.length<2?'Enter at least 2 characters to search for a username.':'No matching players found.';
  return `<div id="friend-search-results" aria-live="polite">${matches.length?matches.map(p=>`<div class="friend-row" data-render-key="friend-result:${esc(p.name)}">${profileAvatarLink(p.name)}<div class="friend-name"><strong>${esc(p.name)}</strong><small>${p.rating} Elo · ${presenceText(p.name)}</small></div>${friendRequestButton(me,p)}</div>`).join(''):`<div class="list-empty">${empty}</div>`}</div>`;
}
function friendsView(){const me=getMe();if(!me)return gate('Connect with players','Sign in to send friend requests, challenge players, and spectate matches.');const friends=me.friends||[],games=state?.games||[];return `<div class="profile-layout"><section class="dash-panel"><div class="section-header"><h2>Friends <span class="muted">(${friends.length})</span></h2></div>${friends.length?friends.map(f=>`<div class="friend-row">${profileAvatarLink(f)}<div class="friend-name"><strong>${esc(f)}</strong><small>${rating(f)} Elo · ${presenceText(f)}${friendWatch(f)?" · Playing a bot":""}</small></div>${friendWatch(f)?`<button class="smallbtn watch-friend-button" data-watch-room="${esc(friendWatch(f).id)}">${ico("eye",16)} Watch</button>`:""}<button class="smallbtn" data-target="${esc(f)}">${ico('play',16)} Challenge</button></div>`).join(''):'<div class="list-empty">Your friends will appear here after a request is accepted.</div>'}<h3 class="sectiontitle">Find players</h3><div class="friends-search">${ico('search',19)}<input id="friend-search" aria-label="Search usernames" placeholder="Search by username" maxlength="20" autocomplete="off" value="${esc(friendSearch)}"></div>${friendSearchResults(me)}</section><div class="sidebar-stack">${friendRequestsPanel(me)}<section class="dash-panel"><h3>${ico('friend',17)} Challenges</h3>${challengeList()}</section><section class="dash-panel"><h3>${ico('eye',17)} Spectate friends</h3>${watchList()}<h3 class="sectiontitle">Live chess variants</h3>${variantWatchList()}${gameList(games.filter(g=>!g.result&&(!g.variant||g.variant==='standard')&&(friends.includes(g.white)||friends.includes(g.black))),5)}</section></div></div>`;}
function gate(title,detail){return `<div class="empty-gate"><div>${ico('lock',34)}</div><h2>${title}</h2><p>${detail}</p><div class="auth-actions">${go('login','Sign in','primary')}${go('register','Create account','subdued-btn')}</div></div>`;}
function profileHeader(){const me=getMe();return `<div class="profile-hero">${userAvatar(me.name,true)}<div class="profile-intro"><h1>${esc(me.name)}</h1><p>${ico('medal',16)} ${me.rating} Elo · ${me.friends.length} friends</p>${presenceText(me.name)}</div>${go('settings',`${ico('settings',16)} Edit preferences`,'subdued-btn')}</div><div class="profile-tabs">${[['overview','Overview'],['games','Games'],['stats','Stats'],['friends','Friends']].map(([id,txt])=>`<button class="${profileTab===id?'active':''}" data-profile-tab="${id}">${txt}</button>`).join('')}</div>`;}
function playerProfileView(me){
  const player=state?.players?.find(p=>p.name===profileUser);
  if(!player)return `<section class="dash-panel"><h2>Player not found</h2><p class="muted">This username does not match a Rookhouse account.</p>${go('friends','Find players','primary')}</section>`;
  const friend=me.friends?.includes(player.name);
  const matches=(state.games||[]).filter(g=>!g.tournamentId&&['white','black','draw'].includes(g.result)&&[g.white,g.black].includes(player.name));
  const wins=matches.filter(g=>g[g.result]===player.name).length,draws=matches.filter(g=>g.result==='draw').length,losses=matches.length-wins-draws;
  return `<section class="player-profile"><div class="profile-hero">${userAvatar(player.name,true)}<div class="profile-intro"><h1>${esc(player.name)}</h1><p>${ico('medal',16)} ${esc(player.rating)} Elo</p>${presenceText(player.name)}</div><div class="player-profile-actions">${friend?`<button class="primary" data-target="${esc(player.name)}">${ico('play',16)} Challenge</button>`:friendRequestButton(me,player)}</div></div><div class="profile-stats"><div class="statcard"><span>Wins</span><strong>${wins}</strong></div><div class="statcard"><span>Draws</span><strong>${draws}</strong></div><div class="statcard"><span>Losses</span><strong>${losses}</strong></div></div><section class="dash-panel"><h3>Online game record</h3><div class="statline"><span>Completed games</span><strong>${matches.length}</strong></div><div class="statline"><span>Win rate</span><strong>${matches.length?Math.round(wins*100/matches.length)+'%':'—'}</strong></div></section></section>`;
}
function profileView(){const me=getMe();if(token&&!me&&!state)return '<div class="dash-panel" role="status">Loading profile…</div>';if(me&&profileUser!==null&&profileUser!==me.name)return playerProfileView(me);if(!me)return gate('Your player profile','Sign in to track games, your Elo rating and your club activity.');const games=state.games.filter(g=>[g.white,g.black].includes(me.name)),fin=games.filter(g=>g.result),wins=fin.filter(g=>(g.result==='white'?g.white:g.result==='black'?g.black:null)===me.name).length,losses=fin.filter(g=>g.result!=='draw'&&((g.result==='white'?g.white:g.black)!==me.name)).length,draws=fin.filter(g=>g.result==='draw').length;let part='';
if(profileTab==='overview'){part=`<div class="profile-stats"><div class="statcard"><span>${ico('clock',24)} Rapid Elo</span><strong>${me.rating}</strong><small>Starting Elo: 1200</small></div><div class="statcard"><span>${ico('trophy',24)} Games won</span><strong>${wins}</strong><small>${fin.length} completed games</small></div><div class="statcard"><span>${ico('chart',24)} Win rate</span><strong>${fin.length?Math.round(100*wins/fin.length)+'%':'—'}</strong><small>Rated and casual</small></div></div><div class="profile-layout"><div class="dash-panel"><h3>Recent games</h3>${gameList(games,8)}</div><div class="sidebar-stack"><div class="dash-panel"><h3>Your record</h3><div class="statline"><span>Wins</span><strong class="good">${wins}</strong></div><div class="statline"><span>Draws</span><strong>${draws}</strong></div><div class="statline"><span>Losses</span><strong>${losses}</strong></div></div><div class="dash-panel"><h3>Friends (${me.friends.length})</h3>${me.friends.map(f=>`<div class="friend-row">${profileAvatarLink(f)}<div><strong>${esc(f)}</strong><small>${rating(f)} Elo · ${presenceText(f)}</small></div></div>`).join('')||'<div class="list-empty">No friends yet</div>'}${go('friends','Manage friends','subdued-btn')}</div></div></div>`;}
else if(profileTab==='games')part=historyPanel(games,'Match history');
else if(profileTab==='stats')part=`<div class="dash-panel"><h3>All-time statistics</h3><div class="stats-table">${[['Current Elo',me.rating],['Games played',games.length],['Games completed',fin.length],['Wins',wins],['Losses',losses],['Draws',draws],['Win rate',fin.length?Math.round(wins/fin.length*100)+'%':'—']].map(([k,v])=>`<div><span>${k}</span><strong>${v}</strong></div>`).join('')}</div><p class="muted">Detailed opening and time-control ratings will be available when the backend supports them.</p></div>`;
else part=`<div class="dash-panel"><h3>Friends (${me.friends.length})</h3>${me.friends.map(f=>`<div class="friend-row">${profileAvatarLink(f)}<div class="friend-name"><strong>${esc(f)}</strong><small>${rating(f)} Elo · ${presenceText(f)}</small></div><button class="smallbtn" data-target="${esc(f)}">Challenge</button></div>`).join('')||'<div class="list-empty">No friends yet</div>'}${go('friends','Find friends','primary')}</div>`;
return `${profileHeader()}${part}`;}

function appearancePreview(){
  const look=currentAppearance();
  const samples=[{color:'b',type:'b'},{color:'b',type:'q'},{color:'b',type:'p'},null,null,null,{color:'w',type:'n'},{color:'w',type:'k'},{color:'w',type:'r'}];
  return `<div class="appearance-preview" data-preview-background="${look.background}"><div class="preview-stage"><div class="preview-board board textured-board" ${boardAttr(look.board)} role="img" aria-label="Preview of selected board and chess pieces">${samples.map((pc,i)=>`<div class="preview-square">${i%3===0?`<span class="preview-rank">${8-Math.floor(i/3)}</span>`:''}${pc?pieceHTML(pc,{set:look.pieces}):''}</div>`).join('')}</div></div><span class="preview-caption">Live preview</span></div>`;
}
function tileChoice(type,id,label,body){
  const look=currentAppearance();
  const selected=(type==='board'?look.board:type==='pieces'?look.pieces:look.background)===id;
  return `<button type="button" class="appearance-tile ${selected?'chosen':''}" data-${type}="${esc(id)}" aria-label="${esc(label)}" aria-pressed="${selected}">${body}${selected?`<span class="option-check" aria-hidden="true">${ico('check',13)}</span>`:''}</button>`;
}
function boardOptions(){return `<div data-scroll-region="appearance-boards" class="asset-grid board-options" role="group" aria-label="Board designs">${variants.map(v=>tileChoice('board',v,colorNames[v],`<span class="board-swatch textured-swatch zoom-two" style="--board-image:url('${boardSrc(v)}')"></span>`)).join('')}</div>`;}
function pieceOptions(){return `<div data-scroll-region="appearance-pieces" class="asset-grid piece-options" role="group" aria-label="Piece designs">${pieceSets.map(id=>tileChoice('pieces',id,`${niceName(id)} pieces`,`<span class="piece-swatch">${pieceHTML({type:'n',color:'w'},{set:id})}</span>`)).join('')}</div>`;}
function bgOptions(){
  const images={creation:'/backgrounds/creation-hands.webp',focus:'/backgrounds/tournament-focus.webp',street:'/backgrounds/street-hype.png',lockin:'/backgrounds/lock-in.webp',glasschess:'/backgrounds/glass-chess.webp',meowl:'/backgrounds/meowl.webp',fortune:'/backgrounds/hidden-fortune.webp',blackhole:'/backgrounds/black-hole.webp',margiela:'/backgrounds/margiela.webp'};
  const choices=[['standard','Standard'],['felt','Felt green'],['midnight','Midnight'],['wood','Woodgrain'],['studio','Studio light'],['creation','Creation hands'],['focus','Tournament focus'],['street','Street hype'],['lockin','Lock In'],['glasschess','Glass chess'],['meowl','Meowl'],['fortune','Hidden fortune'],['blackhole','Event horizon'],['margiela','Margiela']];
  return `<div data-scroll-region="appearance-background" class="asset-grid bg-options" role="group" aria-label="Background designs">${choices.map(([id,name])=>tileChoice('background',id,name,images[id]?`<img class="background-option-image" src="${images[id]}" alt="" loading="lazy" decoding="async">`:`<span class="background-option-solid bg-${id}" aria-hidden="true"></span>`)).join('')}</div>`;
}
function presetOptions(){
  const look=currentAppearance();
  return `<div data-scroll-region="appearance-presets" class="asset-grid preset-options" role="group" aria-label="Board and piece presets">${appearancePresets.map(([id,board,pieces,background])=>{
    const chosen=look.board===board&&look.pieces===pieces&&look.background===background;
    const samples=[{type:'n',color:'b'},{type:'n',color:'w'},{type:'p',color:'b'},{type:'p',color:'w'}];
    return `<button type="button" class="appearance-tile preset-tile ${chosen?'chosen':''}" data-preset="${id}" aria-label="${esc(niceName(id))} preset" aria-pressed="${chosen}"><span class="preset-swatch" style="--board-image:url('${boardSrc(board)}')">${samples.map(pc=>`<span class="preset-square">${pieceHTML(pc,{set:pieces})}</span>`).join('')}</span>${chosen?`<span class="option-check" aria-hidden="true">${ico('check',13)}</span>`:''}</button>`;
  }).join('')}</div>`;
}
// Replace only the artwork in the live preview, fading out the previous appearance.
// Other components keep their existing elements and animations.
function refreshAppearance(){
  const old=app.querySelector('.preview-stage .preview-board')?.cloneNode(true);
  // render() restores all scrollable regions, including each appearance tab.
  render();
  const next=app.querySelector('.preview-stage .preview-board');
  const stage=app.querySelector('.preview-stage');
  if(!old||!next||!stage||!prefs.animations||prefs.reduceFlash||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  stage.querySelector('.preview-ghost')?.remove();
  next.getAnimations().forEach(animation=>animation.cancel());
  const ghost=document.createElement('div');
  ghost.className='preview-ghost';
  ghost.appendChild(old);
  stage.appendChild(ghost);
  const duration=prefs.animationStyle==='snappy'?210:390;
  next.animate([{opacity:0,filter:'blur(3px)',transform:'scale(.98)'},{opacity:1,filter:'blur(0px)',transform:'scale(1)'}],{duration,easing:'cubic-bezier(.16,.8,.22,1)'});
  const fading=ghost.animate([{opacity:1},{opacity:0}],{duration:duration-15,easing:'ease-in-out',fill:'forwards'});
  fading.addEventListener('finish',()=>ghost.remove(),{once:true});
}
function toggleOption(id,title,desc,checked){return `<label class="setting-toggle"><span><strong>${title}</strong><small>${desc}</small></span><input class="switch" type="checkbox" data-pref="${id}" ${checked?'checked':''}><span class="switch-track"></span></label>`;}
function angledSettings(){
 const select=(key,label,choices)=>`<label class="set-input">${label}<select data-select-pref="${key}">${Object.entries(choices).map(([id,name])=>`<option value="${id}" ${prefs[key]===id?'selected':''}>${name}</option>`).join('')}</select></label>`;
 return `<div class="angled-settings">${select('angledBoard','Board material',angledBoards)}${select('angledSet','Piece set',angledSets)}${angledMarkup(new Chess(),{board:prefs.angledBoard,set:prefs.angledSet,coords:false,interactive:false})}</div>`;
}
function settingsView(){const sections=[['board','Board & pieces','game'],['gameplay','Gameplay','play'],['interface','Interface','settings'],['sound','Sound & effects','volume'],['account','Account','profile']];let content='';
if(settingsSection==='board')content=`<section><h2>Board & pieces</h2><p class="muted">Preview your theme and effects, then save your changes.</p><div class="appearance-tabs">${[['boards','Boards'],['pieces','Pieces'],['background','Background'],['presets','Presets']].map(([tab,name])=>`<button class="${appearanceTab===tab?'active':''}" data-appearance-tab="${tab}" aria-pressed="${appearanceTab===tab}">${name}</button>`).join('')}</div><div class="appearance-layout"><div class="appearance-choices">${appearanceTab==='boards'?boardOptions():appearanceTab==='pieces'?pieceOptions():appearanceTab==='background'?bgOptions():presetOptions()}<div class="appearance-actions">${click('cancelAppearance','Cancel','subdued-btn')}${click('saveAppearance','Save','primary')}</div></div>${appearancePreview()}</div></section><hr>${flairSettings(appearanceDraft,true)}<section><h3>Angled board</h3>${toggleOption('angled','Angled board mode','Play standard chess with rotating 2D sprites.',prefs.angled)}${prefs.angled?angledSettings():''}</section><hr><section><h3>Board visibility</h3>${toggleOption('showCoords','Show board coordinates','Display ranks and files around the board.',prefs.showCoords)}${toggleOption('lastMove','Highlight last move','Mark the squares from and to the latest move.',prefs.lastMove)}${toggleOption('legalMoves','Show legal moves','Guide your selections with subtle destination markers.',prefs.legalMoves)}</section>`;
if(settingsSection==='gameplay')content=`<section><h2>Gameplay</h2><label class="set-input">Move method<select data-select-pref="moveMode"><option value="both" ${prefs.moveMode==='both'?'selected':''}>Drag or click</option><option value="click" ${prefs.moveMode==='click'?'selected':''}>Click squares only</option><option value="drag" ${prefs.moveMode==='drag'?'selected':''}>Drag or click (touch fallback)</option></select></label>${toggleOption('premoves','Enable premoves','Queue up to five moves during your opponent’s turn. Each uses 0.1 seconds.',prefs.premoves)}${toggleOption('flipBoard','Flip initial board orientation','Start local boards from Black’s viewpoint.',prefs.flipBoard)}${toggleOption('showCoords','Display board coordinates','Small file and rank letters inside squares.',prefs.showCoords)}<h3>Move demonstration</h3><div class="demo-board">${miniBoard()}</div></section>`;
if(settingsSection==='interface')content=flairSettings(prefs)+`<section><h2>Interface</h2>${toggleOption('animations','Interface animations','Use springy, softly bouncing transitions.',prefs.animations)}${toggleOption('reduceFlash','Reduce visual effects','Avoid highly decorative motion and flashes.',prefs.reduceFlash)}<h3>Motion feel</h3><div class="animation-choice">${[['soft','Soft & gentle'],['spring','Chewy spring'],['snappy','Snappy'],['elastic','Extra bouncy']].map(([id,label])=>`<button class="${prefs.animationStyle===id?'selected':''}" data-motion-style="${id}">${label}</button>`).join('')}</div><div class="spring-demo"><div class="spring-dot">♞</div><p>Hover the piece to preview the spring motion.</p></div></section>`;
if(settingsSection==='sound')content=`<section><h2>Sound & effects</h2>${toggleOption('sound','Play move sounds','Quiet cues for moves, captures, selections, and live spectating.',prefs.sound)}${toggleOption('animations','Piece animations','Pieces glide into their squares.',prefs.animations)}<h3>Win celebration</h3><label class="set-input">Finish effect<select data-select-pref="celebration"><option value="confetti" ${prefs.celebration==='confetti'?'selected':''}>Confetti</option><option value="glow" ${prefs.celebration==='glow'?'selected':''}>Glow</option><option value="none" ${prefs.celebration==='none'?'selected':''}>No celebration</option></select></label><div class="effect-preview">♛ ${click('testSound',`${ico('volume',16)} Test move sound`,'subdued-btn')} ${click('testCelebration','Preview celebration','subdued-btn')}</div></section>`;
if(settingsSection==='account')content=`<section><h2>Account</h2>${getMe()?`<div class="account-banner">${userAvatar(getMe().name,true)}<div><strong>${esc(getMe().name)}</strong><small>${getMe().rating} Elo</small></div></div>${googleAccountSettings(getMe())}${click('logout',`${ico('logout',17)} Sign out`,'subdued-btn')}`:`<p>Sign in to keep your chess club profile across devices.</p>${go('login','Sign in','primary')}`}<p class="minor-hint">Board appearance and motion preferences are stored in this browser.</p></section>`;
return `<div class="settings-layout"><nav class="settings-navigation"><div class="settings-search">Preferences</div>${sections.map(([id,label,ic])=>`<button class="${settingsSection===id?'active':''}" data-settings-section="${id}" aria-label="${label}" aria-pressed="${settingsSection===id}">${ico(ic,18)}<span>${label}</span><span class="compact-label">${({board:'Board',gameplay:'Play',interface:'Display',sound:'Sound',account:'Account'})[id]}</span></button>`).join('')}</nav><div class="settings-main" data-render-key="settings:${settingsSection}">${content}</div></div>`;}
function puzzleView(){
  if(!puzzle||!challengeOrder.length)startChallenges(challengeMode);
  const item=puzzles[puzzleIndex];const puzzleSide=new Chess(item.fen).turn();const side=puzzleSide==='w'?'White':'Black';const flipped=puzzleSide==='b';
  const remaining=challengeMode==='rush'?Math.max(0,challengeExpiresAt-Date.now()):0;
  const squares=Array.from({length:64},(_,i)=>{
    const j=flipped?63-i:i,fi=j%8,row=Math.floor(j/8),sq='abcdefgh'[fi]+(8-row),piece=puzzle.get(sq);
    const dest=!puzzleSolved&&selected?puzzle.moves({square:selected,verbose:true}).some(m=>m.to===sq):false;
    return `<button type="button" class="square ${(fi+row)%2?'dark':'light'} ${selected===sq?'selected':''} ${dest&&piece?'capture-dest':''}" data-square="${sq}" aria-label="${sq}${piece?' '+(piece.color==='w'?'White':'Black')+' '+piece.type:''}" ${challengeEnded?'disabled':''}>${prefs.showCoords&&i%8===0?`<span class="rank ${(fi+row)%2?'on-dark':'on-light'}">${8-row}</span>`:''}${prefs.showCoords&&i>=56?`<span class="file ${(fi+row)%2?'on-dark':'on-light'}">${sq[0]}</span>`:''}${piece?pieceHTML(piece,{square:sq}):''}${dest?'<span class="dot"></span>':''}</button>`;
  }).join('');
  const modeDone=challengeEnded, statusText=modeDone?(challengeMode==='path'?'Checkpoint complete':challengeMode==='rush'?'Time or chances used':challengeMode==='survival'?'Survival run completed':'Challenge set completed'):puzzleSolved?'Solved!':`${side} to move`;
  const gamebar=`<div class="challenge-progress"><span>${challengeMode==='daily'?'Daily position':`Challenge ${challengeCursor+1}${challengeMode==='rush'?'':` / ${challengeOrder.length}`}`}</span><span>${challengeScore} solved</span></div>`;
  const message=puzzleNotice||'Select a piece and find the best move.';
  const right=`<section class="playpanel challenge-info"><div class="challenge-info-top"><span class="eyebrow">${esc(challengeCategories[item.category])}</span><span class="challenge-level level-${item.difficulty}">${esc(challengeDifficulties[item.difficulty])}</span></div><h2>${esc(item.title)}</h2><p>${challengeMode==='path'?'Learning path checkpoint':challengeMode==='daily'?'Your daily challenge':challengeMode==='rush'?'Fast tactical thinking':challengeMode==='survival'?'Stay alive':challengeMode==='practice'?'Find the winning move':'Chess training'}</p>${gamebar}
    <div class="challenge-metrics"><div><small>Score</small><strong>${challengeScore}</strong></div><div><small>Streak</small><strong>${challengeStreak}</strong></div><div><small>${challengeMode==='rush'||challengeMode==='survival'?'Chances left':'Solved overall'}</small><strong>${challengeMode==='rush'||challengeMode==='survival'?Math.max(0,3-challengeMisses):challengeStats.solved.length}</strong></div></div>
    ${challengeMode==='rush'?`<div class="challenge-timer"><span>${ico('clock',20)} Time remaining</span><strong id="challenge-countdown">${timeText(remaining)}</strong></div>`:''}
    <div class="challenge-feedback ${puzzleSolved?'success':challengeEnded?'finished':puzzleNotice?'active':''}" role="status">${ico(puzzleSolved?'check':challengeEnded?'trophy':'sparkle',19)}<span><strong>${statusText}</strong><small>${esc(message)}</small></span></div>
    ${modeDone&&challengeMode==='path'?`<div class="challenge-finale"><strong>${challengeScore} / ${challengeOrder.length} positions solved</strong><p>Checkpoint passed. Your next path step is unlocked.</p></div><button class="primary full" data-learn-section="path">Return to learning path ${ico('arrow',17)}</button>`:modeDone?`<div class="challenge-finale"><strong>${challengeScore} positions solved</strong><p>${challengeMode==='rush'?'Puzzle Rush best: '+challengeStats.bestRush:challengeMode==='survival'?'Survival best: '+challengeStats.bestSurvival:'Practice complete.'}</p></div>${click('restartChallenge','Try again','primary full')}`:
      `<div class="challenge-actions">${puzzleSolved?(challengeMode==='daily'?`<div class="challenge-daily-done">${ico('check',16)} Daily challenge completed</div>`:challengeMode==='rush'||challengeMode==='survival'?'<p class="minor-hint">Loading next position…</p>':click('challengeNext',`${ico('arrow',16)} Next challenge`,'primary full')):
        `${(challengeMode==='practice'||challengeMode==='daily'||challengeMode==='path')?click('puzzleHint',`${ico('sparkle',16)} Hint`,'subdued-btn'):''}${challengeMode==='practice'?click('challengeSkip','Skip','subdued-btn'):''}${click('restartPuzzle',`${ico('history',16)} Restart position`,'subdued-btn')}`}</div>`}
    <p class="challenge-footnote">${challengeMode==='rush'||challengeMode==='survival'?'Three mistakes end the run.':'Your progress is saved in this browser.'}</p>
  </section>`;
  return `${challengeMode==='path'?checkpointHeader():learningTabs('puzzles')+challengeSelector()+(challengeMode==='practice'?challengeFilters():'')}<div class="challenge-play-layout"><div class="challenge-board-wrap"><div class="player"><div class="playeridentity">${userAvatar('Tactic')}<div><strong>${side} to move</strong><small>${esc(item.category==='mate'?'Find checkmate':item.category==='fork'?'Find the knight fork':'Win material')}</small></div></div></div><div class="board board-main textured-board" ${boardAttr()}>${squares}</div></div><div class="puzzle-details">${right}${challengeMode==='path'?'':challengeHeader()}</div></div>`;
}
let lessonRun=null,lessonSerial=0,lessonTimer=null,lessonFilter='all',learnSection='path',learningCheckpoint=null;
const lessonProgressKey=()=> 'rook-lessons-completed-v1:'+(getMe()?.name||'guest');
function lessonProgress(){try{return JSON.parse(localStorage.getItem(lessonProgressKey())||'{}')||{};}catch{return {};}}
function recordLessonCompletion(run){
  const key=lessonProgressKey(),progress=lessonProgress(),done=new Set(progress[run.lesson.id]||[]);
  done.add(run.variation);progress[run.lesson.id]=[...done];
  try{localStorage.setItem(key,JSON.stringify(progress));}catch{}
}
function stopLessonTimer(){clearTimeout(lessonTimer);lessonTimer=null;}
function lessonBoard(){return lessonRun?.explore?.chess||lessonRun?.chess;}
function lessonSide(){return lessonRun?.explore?.side||lessonRun?.lesson.side;}
function lessonStep(){const r=lessonRun;return r&&!r.explore?nextLessonMove(r.lesson,r.variation,r.cursor,r.chess):null;}
function lessonCanMove(){
  if(!lessonRun||page!=='learn')return false;
  const r=lessonRun;
  if(r.explore)return !r.explore.pending&&!r.explore.chess.isGameOver()&&r.explore.chess.turn()===r.explore.side;
  return r.phase==='ready'&&!!lessonStep()?.exercise;
}
function newLessonRun(lesson,teacher,variation=0){
  return {id:++lessonSerial,revision:0,lesson,teacher,variation,cursor:0,chess:new Chess(),phase:'ready',selected:null,hint:false,wrong:null,message:'',autoDemo:true,explore:null};
}
function startLesson(id){
  const lesson=getLesson(id);if(!lesson)return;
  stopLessonTimer();
  const teacher=getBot(selectedCoach().id);
  lessonRun=newLessonRun(lesson,teacher);
  if(page!=='learn')return navigate('learn');
  render();window.scrollTo({top:0,behavior:'instant'});
}
function resetLesson(){
  if(!lessonRun)return;
  stopLessonTimer();
  lessonRun=newLessonRun(lessonRun.lesson,lessonRun.teacher,lessonRun.variation);
  render();
}
function seekLesson(cursor,variation=lessonRun.variation,autoDemo=false){
  const r=lessonRun;
  stopLessonTimer();r.variation=variation;r.cursor=cursor;r.chess=lessonPosition(r.lesson,variation,cursor);
  r.revision++;r.explore=null;r.selected=null;r.hint=false;r.wrong=null;r.message='';r.autoDemo=autoDemo;
  r.phase=cursor>=r.lesson.variations[variation].steps.length?'played':'ready';
  render();
}
function chooseLessonVariation(index){
 const r=lessonRun;
 if(!r||!Number.isInteger(index)||!r.lesson.variations[index]||index===r.variation)return;
 const common=commonLessonPrefix(r.lesson,r.variation,index);
 seekLesson(Math.min(r.cursor,common),index,true);
}
function playLessonMove(){
 const r=lessonRun,step=lessonStep();
 if(!r||r.phase!=='ready'||!step)return;
 stopLessonTimer();
 const made=r.chess.move(step.move);
 r.cursor++;r.phase='played';r.selected=null;r.hint=false;r.wrong=null;
 r.message=step.exercise?'Correct! ':'';
 if(r.cursor===r.lesson.variations[r.variation].steps.length)recordLessonCompletion(r);
 render();
}
function lessonAdvance(){
 const r=lessonRun;if(!r||r.explore)return;
 if(r.phase==='played'){
   if(r.cursor>=r.lesson.variations[r.variation].steps.length)return;
   r.phase='ready';r.hint=false;r.wrong=null;r.message='';r.autoDemo=true;render();
 }else if(!lessonStep()?.exercise){playLessonMove();}
}
function scheduleLessonMove(){
 const r=lessonRun;
 if(page!=='learn'||!r||lessonTimer!==null)return;
 const pending=r.explore?.pending;
 const step=lessonStep();
 if(!pending&&(r.explore||r.phase!=='ready'||step?.exercise||!step||!r.autoDemo))return;
 const id=r.id,revision=r.revision,cursor=r.cursor,explore=r.explore;
 lessonTimer=setTimeout(()=>{
   lessonTimer=null;
   if(page!=='learn'||lessonRun!==r||r.id!==id||r.revision!==revision||r.cursor!==cursor||r.explore!==explore)return;
   if(explore){
     if(explore.pending!==pending)return;
     const made=explore.chess.move(pending);
     explore.pending=null;explore.hint=null;
     explore.message='One possible reply: '+describeExplorationMove(made,explore.chess)+(explore.chess.isGameOver()?' This position is finished.':' Now it is your turn again.');
     render();
   }else playLessonMove();
 },pending?1100:1800);
}
function enterLessonExplore(alternative=null){
 const r=lessonRun;if(!r)return;
 stopLessonTimer();
 const chess=new Chess(r.chess.fen());
 r.explore={chess,side:chess.turn(),pending:null,hint:null,message:'Try any legal move. I will show one possible reply, then you can continue exploring.'};
 r.selected=null;r.revision++;r.hint=false;r.wrong=null;
 if(alternative){const move=chess.moves({verbose:true}).find(m=>m.from===alternative.from&&m.to===alternative.to&&m.promotion===alternative.promotion);if(move){chess.move(move);prepareLessonReply(move);}}
 render();
}
function exitLessonExplore(){
 const r=lessonRun;if(!r?.explore)return;
 stopLessonTimer();r.explore=null;r.revision++;r.selected=null;r.autoDemo=false;r.message='';r.hint=false;render();
}
function prepareLessonReply(made){
 const ex=lessonRun.explore;
 ex.hint=null;
 if(ex.chess.isGameOver()){ex.message=describeExplorationMove(made,ex.chess)+' The position is finished.';ex.pending=null;return;}
 const reply=ranked(ex.chess,2)[0];
 ex.pending=reply?ex.chess.moves({verbose:true}).find(m=>m.san===reply.san):null;
 ex.message=describeExplorationMove(made,ex.chess)+(ex.pending?' Here is one possible opponent response.':'');
}
function tryLessonMove(from,to){
 const r=lessonRun;
 if(!lessonCanMove())return;
 const chess=lessonBoard();
 const choices=chess.moves({square:from,verbose:true}).filter(m=>m.to===to);
 r.selected=null;
 if(!choices.length){if(r.explore)r.explore.message='Choose a legal destination for that piece.';else r.message='Choose a legal destination for that piece.';render();return;}
 if(r.explore){
   const made=chess.move(choices.find(m=>m.promotion==='q')||choices[0]);
   prepareLessonReply(made);render();return;
 }
 const step=lessonStep(),correct=choices.find(m=>m.san===step.san);
 if(correct){playLessonMove();return;}
 const alternative=choices.find(m=>m.promotion==='q')||choices[0];
 r.wrong={from:alternative.from,to:alternative.to,promotion:alternative.promotion};
 r.message=alternative.san+' is legal, but it is not the move this lesson is teaching. '+step.prompt+' Try again, use a hint, or explore your alternative.';
 render();
}
function clickLessonSquare(square){
 if(!lessonCanMove())return;
 const r=lessonRun,chess=lessonBoard(),piece=chess.get(square);
 if(piece?.color===chess.turn()){r.selected=r.selected===square?null:square;if(!r.explore){r.message='';r.wrong=null;}render();return;}
 if(r.selected)tryLessonMove(r.selected,square);
}
function lessonHint(){
 const r=lessonRun;if(!lessonCanMove()||!r)return;
 if(r.explore){
  const best=ranked(r.explore.chess,2)[0];
  r.explore.hint=best?r.explore.chess.moves({verbose:true}).find(m=>m.san===best.san):null;
  if(r.explore.hint){const after=new Chess(r.explore.chess.fen());const made=after.move(r.explore.hint);r.explore.message='One engine suggestion: '+describeExplorationMove(made,after);}
 }else{r.hint=true;r.message='Hint: follow the orange arrow. '+lessonStep().why;}
 render();
}
function lessonAction(action){
 const r=lessonRun;
 if(action==='library'){stopLessonTimer();lessonRun=null;render();return;}
 if(!r)return;
 if(action==='next')return lessonAdvance();
 if(action==='previous')return seekLesson(Math.max(0,r.cursor-1));
 if(action==='restart')return resetLesson();
 if(action==='hint')return lessonHint();
 if(action==='explore')return enterLessonExplore();
 if(action==='alternative'&&r.wrong)return enterLessonExplore(r.wrong);
 if(action==='return')return exitLessonExplore();
}
function lessonPredictionMarkup(move,flipped){
 if(!move)return '';
 const points=predictionPoints(move,flipped),path=points.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ');
 return `<svg class="lesson-prediction" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true" data-render-key="lesson-arrow:${move.from}:${move.to}:${lessonRun.revision}"><defs><marker id="lesson-arrow-head" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L12 6L0 12L3 6Z" fill="#f6a04e"/></marker></defs><path class="lesson-prediction-path" d="${path}" pathLength="1" stroke="#f6a04e" stroke-width="13" fill="none" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#lesson-arrow-head)"/></svg>`;
}
function lessonBoardView(){
 const r=lessonRun,chess=lessonBoard(),flipped=lessonSide()==='b',canMove=lessonCanMove();
 const history=chess.history({verbose:true}),last=history.at(-1);
 const dest=canMove&&r.selected&&prefs.legalMoves?chess.moves({square:r.selected,verbose:true}).map(m=>m.to):[];
 const check=chess.isCheck()?chess.board().flat().find(p=>p?.type==='k'&&p.color===chess.turn())?.square:null;
 const step=lessonStep();
 const prediction=r.explore?(r.explore.pending||r.explore.hint):r.phase==='ready'&&step&&(!step.exercise||r.hint)?step.move:null;
 const squares=Array.from({length:64},(_,i)=>{
  const j=flipped?63-i:i,file=j%8,rank=8-Math.floor(j/8),sq='abcdefgh'[file]+rank,piece=chess.get(sq),dark=(file+Math.floor(j/8))%2===1;
  return `<button type="button" class="square ${dark?'dark':'light'} ${r.selected===sq?'selected':''} ${prefs.lastMove&&last&&(last.from===sq||last.to===sq)?'last':''} ${check===sq?'check-square':''} ${dest.includes(sq)&&piece?'capture-dest':''}" data-lesson-square="${sq}" data-square="${sq}" aria-label="${sq}${piece?' '+(piece.color==='w'?'White':'Black')+' '+pieceLabels[piece.type]:''}" ${!canMove?'tabindex="-1" aria-disabled="true"':''}>${prefs.showCoords&&i%8===0?`<span class="rank ${dark?'on-dark':'on-light'}">${rank}</span>`:''}${prefs.showCoords&&i>=56?`<span class="file ${dark?'on-dark':'on-light'}">${sq[0]}</span>`:''}${piece?pieceHTML(piece,{square:sq}):''}${dest.includes(sq)?'<span class="dot"></span>':''}</button>`;
 }).join('');
 return `<div id="lesson-board" class="board board-main textured-board ${chess.isCheck()?'board-check-alert':''}" ${boardAttr()}>${squares}${lessonPredictionMarkup(prediction,flipped)}</div>`;
}
function lessonVoice(bot,text){return coachVoice(bot.id,text,{context:'lesson'});}
function lessonCoachView(){
 const r=lessonRun,steps=r.lesson.variations[r.variation].steps,step=lessonStep(),complete=!r.explore&&r.cursor===steps.length;
 const ex=r.explore,played=r.phase==='played',canMove=lessonCanMove();
 let status=ex?(ex.pending?'Predicted response':ex.chess.isGameOver()?'Position finished':'Explore a move'):complete?'Variation complete':played?'Move explained':step?.exercise?'Your turn':'Coach demonstration';
 let message=ex?ex.message:played?(r.message||'')+steps[r.cursor-1].why:r.message|| (step?.exercise?step.prompt:step?.san+' — '+step?.why);
 const intro=r.cursor===0&&r.phase==='ready'&&!ex;
 const bot=r.teacher,moves=lessonBoard().history();
 const variety=r.lesson.variations.length>1?`<div class="lesson-variations"><h3>Explore variations</h3>${r.lesson.variations.map((v,i)=>`<button class="lesson-variation ${i===r.variation?'active':''}" data-lesson-variation="${i}" aria-pressed="${i===r.variation}" ${ex?'disabled':''}><span>${esc(v.name)}</span><small>${v.steps.length} moves</small>${ico('chevron',15)}</button>`).join('')}</div>`:'';
 return `<aside class="lesson-coach-column"><section class="dash-panel lesson-coach"><div class="lesson-coach-identity">${botAvatar(bot,'featured')}<div><h2>${esc(bot.name)}</h2><small>${esc(coachProfile(bot.id).style)}</small></div></div>${coachSelectMarkup()}<div class="lesson-speech ${complete?'lesson-complete':''}" role="status" aria-live="polite" data-render-key="lesson-speech:${r.id}:${r.revision}:${r.cursor}:${r.phase}:${esc(ex?.pending?.san||'')}:${esc(message)}"><span class="lesson-status ${canMove?'lesson-your-turn':''}">${ico(complete?'check':canMove?'game':'learn',16)} ${status}</span>${intro?`<small class="lesson-greeting">“${esc(botLine(bot,'intro'))}”</small>`:''}<p>${esc(lessonVoice(bot,message||'Explore the position.'))}</p></div>
 ${ex?`<div class="lesson-action-row"><button class="subdued-btn" data-lesson-action="return">${ico('back',16)} Return to lesson</button><button class="subdued-btn" data-lesson-action="hint" ${!canMove?'disabled':''}>${ico('sparkle',16)} Hint</button></div>`:
 `<div class="lesson-progress"><span>Move ${r.cursor} of ${steps.length}</span><span>${Math.round(r.cursor/steps.length*100)}%</span><div><i style="width:${r.cursor/steps.length*100}%"></i></div></div>
 <div class="lesson-action-row"><button class="subdued-btn" data-lesson-action="previous" ${r.cursor===0?'disabled':''}>${ico('back',16)} Previous</button><button class="subdued-btn" data-lesson-action="hint" ${!canMove?'disabled':''}>${ico('sparkle',16)} Hint</button><button class="primary" data-lesson-action="${complete?'library':'next'}" ${canMove?'disabled':''}>${complete?(learnSection==='path'?'Finish lesson':'All lessons'):played?'Next':'Show move'} ${ico('arrow',16)}</button></div>
 <div class="lesson-action-row secondary"><button class="quiet" data-lesson-action="restart">${ico('history',16)} Restart</button><button class="quiet" data-lesson-action="${r.wrong?'alternative':'explore'}">${ico('game',16)} ${r.wrong?'Explore this move':'Explore freely'}</button></div>
 ${variety}`}</section>
 <section class="dash-panel lesson-moves"><h3>${ex?'Exploration moves':'Moves in this variation'}</h3><div class="lesson-move-list">${moves.map((san,i)=>`<span ${i===moves.length-1?'class="current"':''}>${i%2===0?`<small>${Math.floor(i/2)+1}.</small>`:''}${esc(san)}</span>`).join('')||'<span class="muted">No moves yet.</span>'}</div></section></aside>`;
}
function checkpointProgressKey(){return 'rook-learning-checkpoints-v1:'+(getMe()?.name||'guest');}
function checkpointProgress(){
 try{const data=JSON.parse(localStorage.getItem(checkpointProgressKey())||'[]');return Array.isArray(data)?data:[];}catch{return [];}
}
function saveCheckpoint(unit){
 const done=[...new Set([...checkpointProgress(),unit])];
 try{localStorage.setItem(checkpointProgressKey(),JSON.stringify(done));}catch{}
}
function currentLearningPath(){return learningPath(lessonProgress(),checkpointProgress());}
function openLearnSection(section='path'){
 stopLessonTimer();lessonRun=null;learningCheckpoint=null;if(challengeMode==='path')startChallenges('practice');coachDrill=null;learnSection=section==='coach'?'coach':section==='library'?'library':'path';
 navigate('learn');
}
function openPuzzlePractice(mode='practice'){
 puzzleBrowserOpen=false;
 stopLessonTimer();lessonRun=null;learningCheckpoint=null;
 startChallenges(['practice','daily','rush','survival'].includes(mode)?mode:'practice');
 navigate('puzzles');
}
function startPathStep(type,id){
 const node=currentLearningPath().units.flatMap(u=>u.nodes).find(n=>n.type===type&&n.id===id);
 if(!node||node.state==='locked')return;
 learnSection='path';
 if(type==='lesson'){startLesson(id);return;}
 stopLessonTimer();lessonRun=null;learningCheckpoint=id;
 startChallenges('path');navigate('puzzles');
}
function learningTabs(active='path'){
 return `<nav class="learning-tabs" aria-label="Learn sections"><button class="${active==='path'?'active':''}" data-learn-section="path" aria-current="${active==='path'?'page':'false'}">${ico('learn',18)} Learning path</button><button class="${active==='puzzles'?'active':''}" data-learn-puzzle-mode="practice" aria-current="${active==='puzzles'?'page':'false'}">${ico('puzzle',18)} Puzzles</button><button class="${active==='library'?'active':''}" data-learn-section="library" aria-current="${active==='library'?'page':'false'}">${ico('game',18)} Opening library</button><button class="${active==='coach'?'active':''}" data-learn-section="coach" aria-current="${active==='coach'?'page':'false'}">${ico('sparkle',18)} Coach</button></nav>`;
}
function pathNodeAction(node){return node.type==='checkpoint'?'data-path-checkpoint="'+esc(node.id)+'"':'data-path-start="'+esc(node.id)+'"';}
function learningPathView(){
 const path=currentLearningPath(),completed=path.completed,variants=variationCount(lessonProgress()),next=path.next;
 const nextUnit=path.units.find(u=>u.id===next?.unit);
 const unitMarkup=path.units.map((unit,index)=>{
   const unitDone=unit.completed===unit.nodes.length,active=unit.id===next?.unit;
   return `<section class="path-unit ${unitDone?'unit-done':''}" data-path-unit="${esc(unit.id)}"><div class="path-unit-header"><div><small>Unit ${index+1} · ${unitDone?'Complete':active?'In progress':'Upcoming'}</small><h2>${esc(unit.title)}</h2><p>${esc(unit.description)}</p></div><span class="path-unit-count" aria-label="${unit.completed} of ${unit.nodes.length} steps completed">${unitDone?ico('check',22):unit.completed+'/'+unit.nodes.length}</span></div><div class="path-nodes">${unit.nodes.map(node=>{
    const leading=node.type==='checkpoint'?'trophy':node.kind==='Gambit'?'bolt':node.kind==='Defense'?'shield':'learn';
    const locked=node.state==='locked',done=node.state==='complete';
    const detail=node.type==='checkpoint'?(done?'Checkpoint passed':node.description):done?`${node.done}/${node.total} variations completed`:node.description;
    return `<div class="path-step ${node.state} ${node.type==='checkpoint'?'checkpoint-step':''}"><button class="path-node" ${pathNodeAction(node)} ${locked?'disabled':''} aria-label="${esc(node.title)}, ${locked?'locked':done?'completed, practice again':'ready to start'}"><span class="path-node-symbol">${ico(done?'check':locked?'lock':leading,24)}</span><span class="path-node-copy"><strong>${esc(node.title)}</strong><small>${esc(detail)}</small></span><span class="path-node-status">${locked?'':done?'Review':'Start'}${!locked?ico('arrow',15):''}</span></button></div>`;
   }).join('')}</div></section>`;
 }).join('');
 return `${learningTabs('path')}<div class="path-layout"><div class="path-main"><section class="path-welcome"><div><h2>Course progress</h2><p>Finish each lesson to unlock the next. Solve the puzzles to complete a unit.</p></div><span class="path-welcome-count">${completed}<small> / ${path.total}</small></span><div class="path-progress-bar" role="progressbar" aria-valuenow="${completed}" aria-valuemin="0" aria-valuemax="${path.total}" aria-label="Learning path progress"><i style="width:${completed/path.total*100}%"></i></div></section>${unitMarkup}</div><aside class="path-sidebar"><section class="dash-panel path-next"><div class="path-next-icon">${ico(next?'learn':'trophy',32)}</div><h3>${next?'Up next':'Path complete!'}</h3><strong>${esc(next?.title||'Excellent work')}</strong><p>${esc(nextUnit?.title||'Explore more variations or practice tactics.')}</p>${next?`<button class="primary full" ${pathNodeAction(next)}>${completed?'Continue learning':'Start learning'} ${ico('arrow',17)}</button>`:`<button class="primary full" data-learn-section="library">Browse openings ${ico('arrow',17)}</button>`}</section><section class="dash-panel path-practice"><h3>Keep practicing</h3><button class="path-practice-link" data-learn-puzzle-mode="daily">${ico('clock',19)}<span><strong>Daily puzzle</strong><small>${challengeStats.lastDaily===challengeToday()?'Completed today':'A new position every day'}</small></span>${ico('arrow',16)}</button><button class="path-practice-link" data-learn-puzzle-mode="practice">${ico('puzzle',19)}<span><strong>Tactical practice</strong><small>${challengeStats.solved.length} unique puzzles solved</small></span>${ico('arrow',16)}</button><button class="path-practice-link" data-learn-section="library">${ico('game',19)}<span><strong>Opening library</strong><small>${variants} / ${LESSONS.reduce((n,l)=>n+l.variations.length,0)} variations completed</small></span>${ico('arrow',16)}</button></section></aside></div>`;
}
function checkpointHeader(){
 const unit=LEARNING_UNITS.find(u=>u.id===learningCheckpoint);
 return `<div class="checkpoint-header"><button class="quiet" data-learn-section="path">${ico('back',17)} Learning path</button><div><h2>${esc(unit?.title||'Tactical checkpoint')}</h2><p>Checkpoint · Solve all ${challengeOrder.length} positions to unlock the next unit.</p></div></div>`;
}
function learnView(){
 if(learnSection==='coach')return coachLearnView();
 if(lessonRun){
  const r=lessonRun,side=lessonSide()==='w'?'White':'Black';
  return `<div class="lesson-header"><button class="quiet" data-lesson-action="library">${ico('back',18)} ${learnSection==='path'?'Learning path':'Opening library'}</button><div><h2>${esc(r.lesson.title)}</h2><p>${esc(r.lesson.variations[r.variation].name)} · ${r.explore?'Free exploration':r.lesson.level}</p></div></div><div class="lesson-layout"><section class="lesson-board-column"><div class="lesson-board-top"><strong>${r.explore?'Explore as':'Learn as'} ${side}</strong><span>${lessonBoard().turn()==='w'?'White':'Black'} to move</span></div>${lessonBoardView()}<div class="lesson-board-bottom"><span class="lesson-arrow-swatch"></span> Orange arrow: suggested or predicted move</div></section>${lessonCoachView()}</div>`;
 }
 if(learnSection==='path')return learningPathView();
 const progress=lessonProgress(),total=LESSONS.reduce((n,l)=>n+l.variations.length,0),completed=LESSONS.reduce((n,l)=>n+(progress[l.id]?.length||0),0);
 const courses=LESSONS.filter(l=>lessonFilter==='all'||l.kind.toLowerCase()===lessonFilter);
 return `${learningTabs('library')}<div class="learn-overview"><div><h2>Opening library</h2><p>Learn openings, gambits and defenses with your Rookhouse coaches.</p></div><div class="learn-overview-progress"><strong>${completed} / ${total}</strong><small>Variations completed</small><div><i style="width:${completed/total*100}%"></i></div></div></div><div class="learn-filter" role="group" aria-label="Filter lessons">${[['all','All lessons'],['opening','Openings'],['gambit','Gambits'],['defense','Defenses']].map(([id,label])=>`<button class="subdued-btn ${lessonFilter===id?'active':''}" data-lesson-filter="${id}" aria-pressed="${lessonFilter===id}">${label}</button>`).join('')}`+`</div><div class="lesson-library">${courses.map(l=>{
 const done=progress[l.id]?.length||0,first=l.variations[0].steps.slice(0,4).map(s=>s.san).join(' ');
 return `<button class="lesson-card" data-lesson-start="${l.id}"><div class="lesson-card-top"><span class="lesson-card-icon ${l.kind.toLowerCase()}">${ico(l.kind==='Gambit'?'bolt':l.kind==='Defense'?'shield':'learn',24)}</span><span class="lesson-card-level ${l.level.toLowerCase()}">${esc(l.level)}</span></div><h3>${esc(l.title)}</h3><p>${esc(l.description)}</p><div class="lesson-opening-moves">${esc(first)}</div><div class="lesson-card-footer"><span>${done?done+'/'+l.variations.length+' completed':l.variations.length+' '+(l.variations.length===1?'variation':'variations')}</span><span>${done===l.variations.length?ico('check',18):ico('arrow',18)}</span></div></button>`;
 }).join('')}</div>`;
}
const mainSections=[['home','Home','home'],['learn','Learn','learn'],['friends','Friends','friends'],['play','Play','play'],['settings','Settings','settings']];
const mark=`<svg class="club-mark" aria-hidden="true" viewBox="0 0 32 36" fill="currentColor"><path d="M3 2h6v6h4V2h6v6h4V2h6v10l-4 4H7l-4-4zm5 16h16l2 10H6zM4 30h24l2 4H2z"/><path d="M14 28v-4a2 2 0 0 1 4 0v4" fill="var(--sidebar)"/></svg>`;
function activeSection(){
  if(['puzzles','learn'].includes(page))return 'learn';
  if(['friends','spectate'].includes(page))return 'friends';
  if(['home','history','profile'].includes(page))return 'home';
  return page==='settings'?'settings':'play';
}
function sectionNav(desktop=false){
  const current=activeSection();
  return mainSections.map(([id,name,icon])=>`<button type="button" class="${desktop?'nav-link ':''}${current===id?'active':''}" data-page="${id}" title="${name}" aria-label="${name}" ${current===id?'aria-current="page"':''}>${ico(icon,21)}<span>${name}</span></button>`).join('');
}
function appSidebar(){
  const me=getMe(),small=localStorage.getItem('rook-sidebar')==='small';
  return `<aside class="sidebar">
    <div class="sidebar-head"><button class="brand" data-page="home" aria-label="Rookhouse home">${mark}Rookhouse</button>
      <button class="sidebar-collapse" data-do="toggleSidebar" aria-expanded="${!small}" aria-label="${small?'Expand':'Collapse'} sidebar">${ico('menu',18)}</button>
    </div>
    <nav class="sidebar-links" aria-label="Main navigation">${sectionNav(true)}</nav>
    <div class="sidebar-foot">${me?`<button class="sidebar-profile" data-page="profile" aria-label="Profile">${userAvatar(me.name)}<span><strong>${esc(me.name)}</strong><small>${me.rating} Elo</small></span>${ico('chevron',14)}</button><button class="quiet club-logout" data-do="logout" aria-label="Sign out">${ico('logout',17)}<span>Sign out</span></button>`:`<div class="guest-foot">${go('register','Create account','subdued-btn full')}</div>`}</div>
  </aside>`;
}
function mobileDock(){
  return `<div class="mobile-dock" data-render-key="mobile-dock"><nav class="mobile-nav" aria-label="Main navigation">${sectionNav()}</nav></div>`;
}
function header(){
  const me=getMe(),title=page==='puzzles'?'Learn':pages[page];
  return `<header class="page-header">
    <div class="header-copy"><h1>${title}</h1></div>
    <button class="mobile-header-brand brand" data-page="home" aria-label="Rookhouse home">${mark}Rookhouse</button>
    <div class="header-actions">${me?`<button class="challenge-bell" type="button" data-do="toggleNotifications" aria-label="Game invitations" aria-expanded="false">${ico('bell',20)}<span class="invite-badge" hidden></span></button>
      <div class="header-rating">${ico('trophy',17)} <strong>${me.rating}</strong> Elo</div>
      <button class="header-person" data-page="profile" aria-label="Profile">${userAvatar(me.name)}</button>`:`<button class="guest-link" data-page="login">${ico('profile',18)} Sign in</button>`}
    </div>
  </header>`;
}
function toast(){return notice?`<div class="toast" data-render-key="toast:${esc(notice)}" role="status">${ico('sparkle',18)} <span>${esc(notice)}</span><button data-do="dismiss" aria-label="Dismiss notification">${ico('close',16)}</button></div>`:'';}
function promotionChooser(){if(!promotionMoves)return '';return `<div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Choose promotion piece"><div class="promotion-dialog"><h2>Promote your pawn</h2><p>Select the piece you'd like to promote to.</p><div class="promotion-choices">${promotionMoves.map((m,i)=>`<button data-promote="${i}">${pieceHTML({type:m.promotion,color:c.turn()},{set:fixedLegacyTheme()?.pieces})}<small>${({q:'Queen',r:'Rook',b:'Bishop',n:'Knight'})[m.promotion]}</small></button>`).join('')}</div>${click('cancelPromotion','Cancel','subdued-btn')}</div></div>`;}
// Keep independently scrolled menus at their previous offsets across a DOM refresh.
// Each appearance tab has a persistent ID, so switching tabs and returning
// restores the position for that specific gallery, not another tab's offset.
const scrollMemory = new Map();
function scrollableNodes(){
  return [...app.querySelectorAll('*')].filter(el=>{
    if(el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)return false;
    const css=getComputedStyle(el);
    return /^(auto|scroll|overlay)$/.test(css.overflowY)||/^(auto|scroll|overlay)$/.test(css.overflowX);
  });
}
function scrollKey(el,pageName){
  if(el.dataset.scrollRegion)return `region:${el.dataset.scrollRegion}`;
  // Identical containers on different screens get separate remembered positions.
  const path=[];
  for(let node=el;node&&node!==app;node=node.parentElement){
    const parent=node.parentElement;
    if(!parent)break;
    path.unshift(`${node.tagName}:${Array.prototype.indexOf.call(parent.children,node)}`);
  }
  return `${pageName}:${path.join('/')}`;
}
function rememberScroll(){
  const previousPage=renderedPage;
  if(previousPage)for(const el of scrollableNodes()){
    scrollMemory.set(scrollKey(el,previousPage),{top:el.scrollTop,left:el.scrollLeft});
  }
  return {page:previousPage,top:window.scrollY,left:window.scrollX};
}
function restoreScroll(previous){
  for(const el of scrollableNodes()){
    const saved=scrollMemory.get(scrollKey(el,page));
    if(saved){el.scrollTop=saved.top;el.scrollLeft=saved.left;}
  }
  // Only restore document scroll for a redraw of the SAME page.
  // Real navigation should still start at the new page's top.
  if(previous.page===page){
    window.scrollTo({top:previous.top,left:previous.left,behavior:'instant'});
  }
}
function moveDetails(move){
 if(!move)return null;
 const castle=move.flags.includes('k')||move.flags.includes('q');
 const rank=move.to[1],rook=castle?move.flags.includes('k')?{from:'h'+rank,to:'f'+rank}:{from:'a'+rank,to:'d'+rank}:null;
 return {from:move.from,to:move.to,capture:!!move.captured,captureSquare:move.captured?(move.flags.includes('e')?move.to[0]+move.from[1]:move.to):null,check:/[+#]/.test(move.san),promotion:!!move.promotion,castle,rook};
}
function lastFromSan(key,ply,san){
 const previous=boardPresentations.get(key);
 if(!san||!previous?.fen||ply!==previous.ply+1||san.startsWith('⚡'))return null;
 try{return moveDetails(new Chess(previous.fen).move(san));}catch{return null;}
}
function customPresentations(key,position,result,orientation=()=>'normal',selection=null){
 return position.boards.map((board,index)=>{
  const last=board.last;
  return {key:key+':'+index,selector:`[data-feedback-board="${index}"]`,custom:true,orientation:orientation(index),
   stamp:JSON.stringify([board.turn,last]),ply:last?.ply??null,move:last?{...last,check:customChecked(board,board.turn)}:null,
   selection:selection?.board===index?selection.from??'reserve:'+selection.drop:null,result};
 });
}
function currentBoardPresentations(){
 if(page==='analysis'){
  const ply=analysisPosition.history().length;
  return [{key:'sf-analysis:'+analysisRevision,selector:'.sf-analysis-board',orientation:analysisFlip?'flipped':'normal',stamp:ply,ply,fen:analysisPosition.fen(),move:moveDetails(analysisPosition.history({verbose:true}).at(-1)),selection:analysisSelected}];
 }
 if(page==='learn'&&lessonRun){
  const chess=lessonBoard(),ply=chess.history().length;
  return [{key:'lesson:'+lessonRun.id+':'+lessonRun.revision,selector:'#lesson-board',orientation:lessonSide()==='b'?'flipped':'normal',stamp:ply,ply,fen:chess.fen(),move:moveDetails(chess.history({verbose:true}).at(-1)),selection:lessonRun.selected}];
 }
 if(page==='game'){
  const match=mode==='online'?current():null;
  if(mode==='online'&&!match)return [];
  const key=`game:${mode}:${gameId||matchSerial}`;
  const ply=match?match.moves.length:botLaser?botLaserPly:((c.moveNumber()-1)*2+Number(c.turn()==='b'));
  const laser=match?.effect||botLaserEffect, effect=laser&&(laser.ply==null||laser.ply===ply)?laser:null;
  const move=match?.variant==='laser'?lastFromSan(key,ply,match.moves.at(-1)):
   boardPresentations.get(key)?.ply!==ply?moveDetails(c.history({verbose:true}).at(-1)):null;
  return [{key,selector:'#main-board',orientation:flip?'flipped':'normal',stamp:ply,ply,fen:c.fen(),move,
   laser:effect,selection:selected,result:result()}];
 }
 if(page==='puzzles'&&puzzle){
  const ply=puzzle.history().length;
  return [{key:'puzzle:'+challengeSessionId,selector:'.challenge-board-wrap .board',stamp:ply,ply,move:moveDetails(puzzle.history({verbose:true}).at(-1)),selection:selected}];
 }
 if(page==='review'&&analysis){
  const key='review:'+matchSerial+':'+(gameId||mode);
  return [{key,selector:'#main-board',orientation:flip?'flipped':'normal',stamp:reviewIndex,ply:reviewIndex,
   fen:getBoardState().fen(),move:lastFromSan(key,reviewIndex,analysis[reviewIndex]?.san)}];
 }
 if(page==='variant-room'){
  const room=getCustomRoom();
  if(!room||!['running','finished'].includes(room.status))return [];
  const seat=customRoomId?room.players.indexOf(getMe()?.name):-1;
  const orientation=index=>room.variant!=='fourplayer'&&room.variant!=='racing'&&seat>=0&&
   (room.variant==='bughouse'?seat%2===1&&Math.floor(seat/2)===index:seat===1)?'flipped':'normal';
  return customPresentations('variant:'+room.id+':'+room.createdAt,room.position,room.position.result,orientation,customSelection);
 }
 if(page==='spectate'){
  const watch=watchMatch();
  if(!watch||!getMe())return [];
  const key='watch:'+watch.id;
  if(watch.custom)return customPresentations(key,watch.position,watch.result);
  const laser=watch.laserEffect;
  return [{key,selector:'#watch-board',orientation:watchFlip?'flipped':'normal',stamp:watch.ply??watch.position,
   ply:watch.ply??null,move:watch.last,laser:laser&&(laser.ply==null||laser.ply===watch.ply)?laser:null,result:watch.result}];
 }
 return [];
}
dockMotion(app,motionEnabled);
app.addEventListener('rook-lift',()=>{if(prefs.sound&&prefs.lift!=='classic')playBoardCue(prefs.lift);});
function playerStyle(name){
 return matchStyle(name===getMe()?.name?prefs:state?.players?.find(x=>x.name===name)?.style);
}
function captureStyle(view){
 if(view.custom&&page==='variant-room'&&customRoomId){
  const room=getCustomRoom(),i=Number(view.key.split(':').at(-1)),b=room.position.boards[i];
  return playerStyle(room.players[boardSeat(room,i,(b.turn+b.count-1)%b.count)]).capture;
 }
 if(page==='game'&&mode==='online'&&current())return playerStyle(current()[c.turn()==='b'?'white':'black']).capture;
 if(page==='game'&&mode==='bot'&&c.turn()!==botSide)return 'classic';
 return prefs.capture;
}
function vsPlayers(g,preview=false){
 const targets=app.querySelectorAll('.game-main .match-player-row .playeridentity');
 return (flip&&!preview?['white','black']:['black','white']).map((side,i)=>{
  const name=g[side],target=preview?null:targets[i],el=document.createElement('span');
  el.innerHTML=userAvatar(name);
  return {name,color:side[0],elo:preview?(i?getMe()?.rating||1200:1400):rating(name),style:preview?(i?appearanceDraft:{...appearanceDraft,board:appearanceDraft.board==='walnut'?'nightfern':'walnut',intro:'slide'}):playerStyle(name),target,avatar:el.firstElementChild};
 });
}
function maybeIntro(){
 if(page==='settings')return;
 const g=mode==='online'?current():null;
 if(page!=='game'||!g||!playerColor()||g.result||(g.moves.length&&!entranceActive(g.id)&&pendingIntroGameId!==g.id)||!motionEnabled()||prefs.intro==='off'){pendingIntroGameId=null;return entrance({});}
 entrance({key:g.id,players:vsPlayers(g),sound:prefs.sound,board:app.querySelector('#main-board')});
 if(entranceActive(g.id))pendingIntroGameId=null;
}
let endDemo;
function demoEffect(kind){
 endDemo?.();
 const stage=app.querySelector(`[data-stage="${kind}"]`),look=appearanceDraft;
 if(!stage||look[kind]==='off')return;
 if(!motionEnabled()){notice='Enable animations and turn off reduced motion to preview.';render();return;}
 const bounds=stage.getBoundingClientRect();
 const bottom=innerHeight-(app.querySelector('.mobile-dock')?.offsetHeight||0)-20;
 if(bounds.bottom>bottom||bounds.top<15)stage.scrollIntoView({block:'center',behavior:'smooth'});
 if(kind==='intro')return entrance({key:'demo',preview:true,board:stage,sound:prefs.sound,players:vsPlayers({white:getMe()?.name||'You',black:'Rookhouse'},true)});
 const layer=document.createElement('div');
 layer.className='fx-layer';
 const pieces=[...stage.querySelectorAll(':scope > img')];
 const timers=[],animations=[];
 const later=(fn,ms)=>timers.push(setTimeout(fn,ms));
 endDemo=()=>{
  timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());
  pieces.forEach(el=>el.style.removeProperty('visibility'));
  layer.remove();endDemo=null;
 };
 stage.append(layer);
 if(kind==='lift'){
  const knight=pieces[1].cloneNode(false);
  knight.className='fx-held';
  layer.classList.add('fx-held-wrap');
  layer.append(knight);pieces[1].style.visibility='hidden';
  if(look.lift!=='classic')layer.classList.add('fx-pickup-dim');
  layer.animate([{opacity:.5},{opacity:1,offset:.14},{opacity:1,offset:.84},{opacity:0}],{duration:1500});
  knight.animate([{transform:'none'},{transform:'translateY(-12%) scale(1.15)',offset:.2},{transform:'translateY(-12%) scale(1.15)',offset:.8},{transform:'none'}],{duration:1500});
  if(prefs.sound)playBoardCue(look.lift==='classic'?'select':look.lift);
  later(endDemo,1500);
 }else{
  const [pawn,bishop]=pieces,d=stage.clientWidth/3;
  const ghost=pawn.cloneNode(false);
  pawn.style.visibility='hidden';
  Object.assign(ghost.style,{position:'absolute',width:d+'px',height:d+'px',left:d+'px',top:d+'px'});
  layer.append(ghost);
  animations.push(bishop.animate([{transform:'none'},{transform:'translate(100%,-100%)'}],{duration:330,easing:'ease-in-out',fill:'forwards'}));
  if(!captureArt(ghost,look.capture,240))ghost.animate([{opacity:1},{transform:'translate(-4%,-5%)',offset:.3},{transform:'translate(4%,-28%)',opacity:0}],{delay:240,duration:165,fill:'forwards'});
  if(prefs.sound)later(()=>playBoardCue(look.capture==='classic'?'capture':look.capture),240);
  later(endDemo,1250);
 }
}
function boardEffects(){
 const duration={snappy:145,soft:245,elastic:255,spring:195}[prefs.animationStyle]||195;
 const animate=motionEnabled();
 const current=currentBoardPresentations();
 const effects=current.map(view=>prepareBoardEffect(app,boardPresentations.get(view.key),view,
  {animate,sound:prefs.sound,duration,style:captureStyle(view),liftStyle:prefs.lift})).filter(Boolean);
 boardPresentations=new Map(current.map(view=>[view.key,view]));
 return effects;
}
function siteFooter(){
 return `<footer class="site-footer" data-render-key="site-footer"><span>Copyright © ${new Date().getFullYear()} FUSE</span><span class="site-footer-contact">Contact: Hajin Joo <a href="mailto:hajinjoo066@proton.me">hajinjoo066@proton.me</a></span></footer>`;
}
function render(){
 if(page!=='review'&&reviewPlaying)stopReviewPlayback();
 if(pendingArchive&&(!token||getMe()))return openPendingArchive();
 savePractice();
 if(page==='variant-room'&&customRoomId&&getCustomRoom()?.status==='finished'){const url=matchReviewPath('variant',customRoomId);if(location.pathname!==url)history.replaceState(null,'',url);}
 if(page==='game'&&mode==='online'&&current()?.result){const url=matchReviewPath('game',gameId);if(location.pathname!==url)history.replaceState(null,'',url);}
 endDemo?.();
 if(page!=='history'&&!(page==='profile'&&profileTab==='games'))historySortOpen=false;
 if(page!=='game'||result()){drawing=false;annotationDrag=null;if(page==='game')queue=[];}
 if(page!=='game')resetBoardMarkup();
 if(page==='game'&&mode==='bot'&&result()&&!botOutcomeAnnounced){botOutcomeAnnounced=true;const r=result();addBotSpeech(r==='draw'?'draw':r===(botSide==='w'?'white':'black')?'win':'lose');}if(page==='game')prepareGameEnd();const previousScroll=rememberScroll();const me=getMe(),games=state?.games||[],mine=games.filter(g=>[g.white,g.black].includes(me?.name));let content='';
if(page==='home')content=dashboard();
else if(page==='play'||page==='online')content=boardLayout('preview');
else if(page==='variants')content=customModes.includes(variantDetail)?customLibraryLayout():boardLayout('preview');
else if(page==='variant-setup')content=customSetupView();
else if(page==='variant-room')content=customRoomView();
else if(page==='tournaments')content=tournamentView();
else if(page==='leaderboard')content=leaderboardView();
else if(page==='game'||page==='review')content=boardLayout(page);
else if(page==='waiting')content=waitingView();
else if(page==='bots')content=setupLayout(true);
else if(page==='local'){content=localSetupView();primeLocalArtwork();}
else if(page==='analysis')content=analysisLayout();
else if(page==='friends')content=friendsView();
else if(page==='spectate')content=watchView();
else if(page==='history')content=historyPanel(mine);
else if(page==='archive-loading')content=archiveGate();
else if(page==='variant-review')content=variantReviewView();
else if(page==='profile')content=profileView();
else if(page==='settings')content=settingsView();
else if(page==='puzzles')content=puzzleView();
else if(page==='learn')content=learnView();
else if(page==='login'||page==='register')content=authView();
else if(page==='google-return')content=googleReturnView();
const isAuth=['login','register','google-return'].includes(page);document.body.dataset.page=page;document.body.dataset.background=(page==='settings'&&settingsSection==='board')?appearanceDraft.background:prefs.background;document.documentElement.dataset.motion=prefs.animationStyle;document.documentElement.classList.toggle('no-motion',!prefs.animations||prefs.reduceFlash);document.documentElement.classList.toggle('sidebar-small',localStorage.getItem('rook-sidebar')==='small');
applyFlair(page==='settings'&&settingsSection==='board'?{...prefs,...appearanceDraft}:prefs,motionEnabled());
const effects=boardEffects();
if(page!==renderedPage)document.querySelector('#laser-fx')?.remove();
renderMarkup(app,`${isAuth?'':appSidebar()}<main class="${isAuth?'auth-main':page==='home'?'mobile-home-main':''}">${isAuth?go('home',`${ico('back',16)} Back to Rookhouse`,'auth-back'):header()}<div class="page-content enter" data-render-key="page:${page}">${content}</div>${['game','variant-room','spectate','local'].includes(page)?'':siteFooter()}</main>${isAuth?'':mobileDock()}${toast()}${promotionChooser()}<div id="celebration-root" data-render-key="celebration:${page}"></div>`);
if(watchKey()&&((page==='game'&&result())||(page==='variant-room'&&customLocal?.position.result)))queueMicrotask(()=>void publishWatchTick());
if(page==='profile'&&profileUser)document.title=profileUser+' · Rookhouse';
else if(renderedPage!==page)document.title=(page==='puzzles'?'Puzzles':pages[page]||'Chess')+' · Rookhouse';
renderedPage=page;restoreScroll(previousScroll);centerMobileReviewMove();pieceDrag.reconcile();scheduleLiteAnalysis();
for(const effect of effects)effect(playLaserEffect);
if(page!=='settings')requestAnimationFrame(maybeIntro);
if(page==='spectate')updateWatchClocks();else if(page==='variant-room')updateCustomClocks();else if(page==='game'||page==='review')updateClocks();
renderBoardMarkup();refreshInvitationNotifications();
if(page==='learn')scheduleLessonMove();else stopLessonTimer();
if(['login','register'].includes(page)||(page==='settings'&&settingsSection==='account'))queueMicrotask(checkGoogleConfig);
if(page==='google-return')queueMicrotask(beginGoogleReturn);
if(page==='game'&&result()&&!gameEndUI.revealing&&!gameEndUI.celebrationPlayed){gameEndUI.celebrationPlayed=true;if(!gameEndUI.dismissed&&motionEnabled()&&resultPerspective().kind==='win')celebrate();}
}

document.addEventListener('pointerdown',event=>{
  if(historySortOpen&&!event.target.closest('.history-sort'))closeHistorySort();
},true);

app.addEventListener('input',e=>{const {id,value}=e.target;
 if(e.target.dataset.reviewScrub!==undefined)return selectReviewMove(Number(value));
 if(e.target.dataset.localName){localSetup[e.target.dataset.localName]=value;return;}
 if(e.target.dataset.localNumber){localSetup[e.target.dataset.localNumber]=value;return;}
 if(e.target.dataset.fxRange){
  const key=e.target.dataset.fxRange;
  appearanceDraft[key]=Number(value);
  const output=app.querySelector(`[data-fx-output="${key}"]`);
  if(output)output.textContent=value+e.target.dataset.unit;
  applyFlair({...prefs,...appearanceDraft},motionEnabled());
  return;
 }if(id==='name')authName=value;if(id==='password')authPassword=value;if(id==='target')targetDraft=value;if(id==='friend-search'){friendSearch=value;return render();}if(id==='play-friend-search'){targetDraft=value;const needle=slug(value);app.querySelectorAll('[data-pick-friend]').forEach(el=>{el.hidden=!!needle&&!el.dataset.pickFriend.includes(needle);});}if(id==='variant-search'){variantFilter=value;app.querySelectorAll('[data-variant-detail]').forEach(el=>{el.hidden=!variantById(el.dataset.variantDetail).name.toLowerCase().includes(value.toLowerCase());});}});
app.addEventListener('change',e=>{const m=/^variant-bot-(\d+)$/.exec(e.target.id||'');if(m)variantBotSelections[Number(m[1])]=getBot(e.target.value).id;});
app.addEventListener('change',e=>{const el=e.target;if(el.hasAttribute('data-coach-select'))return selectCoach(el.value);if(el.dataset.localField){const key=el.dataset.localField;localSetup[key]=key==='rotate'?el.checked:el.value;return render();}if(el.dataset.fxRange){demoEffect('lift');return;}if(el.dataset.hue){appearanceDraft[el.dataset.hue]=el.value;render();demoEffect('lift');return;}if(el.id==='custom-minutes'){customMinutes=Number(el.value);return;}if(el.id==='custom-increment'){customIncrement=Number(el.value);return;}if(el.dataset.customInvite){if(el.checked&&customInvites.size<seatCount(customChoice)-1)customInvites.add(el.dataset.customInvite);else customInvites.delete(el.dataset.customInvite);return render();}if(el.id==='play-friend-type'){friendMode=el.value;targetDraft='';return render();}if(el.id==='tournament-size'){tournamentSize=Number(el.value);tournamentFriends.clear();return render();}if(el.dataset.tournamentFriend){if(el.checked&&tournamentFriends.size<tournamentSize-1)tournamentFriends.add(el.dataset.tournamentFriend);else tournamentFriends.delete(el.dataset.tournamentFriend);return render();}if(el.id==='rated'){prefs.rated=el.checked;savePrefs();return;}if(el.dataset.pref){prefs[el.dataset.pref]=el.checked;savePrefs();
 if(el.dataset.pref==='premoves'&&!el.checked){
   const pending=new Set(Object.keys(state?.premoves||{}));
   if(mode==='online'&&gameId&&(queue.length||premoveBusy))pending.add(gameId);
   queue=[];
   for(const id of pending)sendQueue(id,0,[]);
 }render();return;}if(el.dataset.selectPref){prefs[el.dataset.selectPref]=el.value;savePrefs();render();return;}if(el.id==='color'){prefs.color=el.value;savePrefs();return;}if(el.id==='minutes'||el.id==='increment'){prefs.minutes=Math.max(1,Math.min(60,Number(document.querySelector('#minutes')?.value||prefs.minutes)));prefs.increment=Math.max(0,Math.min(30,Number(document.querySelector('#increment')?.value??prefs.increment)));savePrefs();render();return;}});
app.addEventListener('submit',e=>{const form=e.target;if(form.id==='google-link-form'||form.id==='google-finish-form'){e.preventDefault();const data=Object.fromEntries(new FormData(form));if(form.id==='google-link-form')void startGoogle('link',data.password);else void finishGoogle({...data,choice:googleFormChoice});return;}if(form.id!=='auth-form')return;e.preventDefault();action(page,{name:authName,password:authPassword});});
app.addEventListener('click',async event=>{
const link=event.target.closest('a[data-player-profile]');
if(link&&!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){event.preventDefault();return navigate('profile',link.dataset.playerProfile);}
const b=event.target.closest('button');if(!b)return;const d=b.dataset;
if(d.googleStart){preserveRoomAfterLogin();return startGoogle(d.googleStart);}
if(d.googleChoice){googleFormChoice=d.googleChoice;googleError='';return render();}
if(d.coachQuestion){coachQuestion=d.coachQuestion;render();const message=app.querySelector('.review-coach-message');if(message)message.scrollTop=0;return;}
if(d.coachRetry!==undefined&&page==='review'&&analysis?.[reviewIndex]?.coach)return openCoachDrill(analysis[reviewIndex].coach);
if(d.coachPick&&page==='learn'&&learnSection==='coach')return selectCoach(d.coachPick);
if(d.coachSquare&&page==='learn'&&learnSection==='coach')return coachSquare(d.coachSquare);
if(d.coachPromote&&coachDrill?.promotion){const m=coachDrill.promotion.find(m=>m.promotion===d.coachPromote);if(m)return submitCoachMove(m);}
if(d.coachAction&&page==='learn'&&learnSection==='coach')return coachDrillAction(d.coachAction);
if(d.sfAction)return handleSfAction(d.sfAction);
if(d.sfSquare&&page==='analysis'){setSelectionOrigin(b,event);return analysisSquare(d.sfSquare);}
if(d.sfPromote&&page==='analysis'&&analysisPromote){analysisPosition.move({...analysisPromote,promotion:d.sfPromote});analysisSelected=null;analysisPromote=null;return render();}
if(d.localSwap!==undefined){const names=localPlayers(localSetup,currentUserName());localSetup.white=names.black;localSetup.black=names.white;return render();}
if(d.fx){
 if(d.fx==='dock'){prefs.dock=d.value;savePrefs();render();return;}
 appearanceDraft[d.fx]=d.value;render();demoEffect(d.fx==='glow'?'lift':d.fx);return;
}
if(d.demo){demoEffect(d.demo);return;}
if(d.historyToggle!==undefined){historySortOpen=!historySortOpen;render();return;}
if(d.historyOrder){
  historyOrder=normalizeHistoryOrder(d.historyOrder);
  localStorage.setItem('rook-history-order',historyOrder);
  closeHistorySort(true);return;
}
if(d.watchRoom)return openWatch(d.watchRoom);if(d.watchFlip!==undefined){document.querySelector('#laser-fx')?.remove();watchFlip=!watchFlip;return render();}if(d.watchShare!==undefined)return toggleWatchShare();if(d.customAction)return handleCustomAction(d);if(d.customSquare!==undefined){setSelectionOrigin(b,event);return customSquare(Number(d.customBoard),Number(d.customSquare));}if(d.customDrop)return customDrop(Number(d.customBoard),d.customDrop);if(d.customPromotion!==undefined)return chooseCustomPromotion(Number(d.customPromotion));if(d.customRoom)return openCustomRoom(d.customRoom);if(d.page){event.preventDefault();if(d.page==='learn')return openLearnSection('path');if(d.page==='puzzles')return openPuzzlePractice('practice');if(d.page==='play'){playPane=d.playPane||'hub';showVariants=false;gameTab='new';targetDraft='';timeExpanded=false;advancedTimeExpanded=false;selectGameVariant('standard');}if(d.page==='bots'||d.page==='local')selectGameVariant('standard');if(d.page==='tournaments')tournamentId=null;if(d.page==='login'||d.page==='register')preserveRoomAfterLogin();if(d.page==='review'&&!analysis&&c.history().length)return analyze();return navigate(d.page);}
if(d.learnSection)return openLearnSection(d.learnSection);
if(d.learnPuzzleMode)return openPuzzlePractice(d.learnPuzzleMode);
if(d.pathStart)return startPathStep('lesson',d.pathStart);
if(d.pathCheckpoint)return startPathStep('checkpoint',d.pathCheckpoint);
if(d.lessonStart)return startLesson(d.lessonStart);
if(d.lessonFilter){lessonFilter=d.lessonFilter;return render();}
if(d.lessonVariation!==undefined)return chooseLessonVariation(Number(d.lessonVariation));
if(d.lessonAction)return lessonAction(d.lessonAction);
if(d.lessonSquare){setSelectionOrigin(b,event);return clickLessonSquare(d.lessonSquare);}
if(d.togglePuzzles!==undefined){puzzleBrowserOpen=!puzzleBrowserOpen;render();app.querySelector('.puzzle-picker')?.focus({preventScroll:true});return;}
if(d.challengeMode){puzzleBrowserOpen=false;startChallenges(d.challengeMode);return render();}
if(d.challengeCategory){challengeCategory=d.challengeCategory;startChallenges('practice');return render();}
if(d.challengeDifficulty){challengeDifficulty=d.challengeDifficulty;startChallenges('practice');return render();}
if(d.challengePuzzle!==undefined){
  puzzleBrowserOpen=false;
  selectChallengePuzzle(Number(d.challengePuzzle));
  render();
  app.querySelector('.puzzle-picker')?.focus({preventScroll:true});
  app.querySelector('.challenge-board-wrap')?.scrollIntoView({block:'nearest',behavior:'instant'});
  return;
}
if(d.ink){ink=d.ink;return render();}if(d.square){if(drawing)return;const board=b.closest('.iso-board');setSelectionOrigin(board?.querySelector(`.iso-square[data-square="${d.square}"]`)||b,event);if(annotationArrows.length||annotationSquares.size){resetBoardMarkup();renderBoardMarkup();}return clickSquare(d.square);}
if(d.matchKind)return openHistoryItem(d.matchKind,d.matchId,d.matchFinished==='true');
if(d.variantReview!==undefined&&page==='variant-review'&&variantReview?.frames){variantReview.index=Math.max(0,Math.min(variantReview.frames.length-1,Number(d.variantReview)));return render();}
if(d.game){const g=state?.games?.find(g=>g.id===d.game);return g?.result?openHistoryItem('game',g.id,true):openGame(d.game);}
if(d.challengeRoom)return openChallenge(d.challengeRoom);
if(d.accept)return action('accept',{challenge:d.accept});
if(d.decline)return action('decline',{challenge:d.decline});
if(d.target){targetDraft=d.target;gameTab='new';playPane='friend-challenge';timeExpanded=false;advancedTimeExpanded=false;friendMode=getMe()?.friends?.includes(d.target)?'friend':'username';selectGameVariant('standard');return navigate('play');}
if(d.friendAccept)return runFriendRequest('friend_accept',{friendRequest:d.friendAccept});
if(d.friendDecline)return runFriendRequest('friend_decline',{friendRequest:d.friendDecline});
if(d.friendCancel)return runFriendRequest('friend_cancel',{friendRequest:d.friendCancel});
if(d.friend)return runFriendRequest('friend_request',{target:d.friend});
if(d.minutes!==undefined){prefs.minutes=Number(d.minutes);prefs.increment=Number(d.increment);if(playPane==='friend-challenge'&&['play','online'].includes(page)){timeExpanded=false;advancedTimeExpanded=false;}savePrefs();render();return;}
if(d.botId){selectedBotId=getBot(d.botId).id;return render();}
if(d.botCategory){const category=d.botCategory;if(!BOT_CATEGORIES.includes(category))return;openBotCategories.has(category)?openBotCategories.delete(category):openBotCategories.add(category);return render();}
if(d.gameTab){gameTab=d.gameTab;render();return;}
if(d.playPane){playPane=d.playPane;gameTab='new';if(playPane==='hub')selectGameVariant('standard');if(playPane==='friend'||playPane==='hub'||playPane==='options'){targetDraft='';timeExpanded=false;advancedTimeExpanded=false;showVariants=false;}return render();}
if(d.pickFriend){targetDraft=d.pickFriend;playPane='friend-challenge';gameTab='new';timeExpanded=false;advancedTimeExpanded=false;showVariants=false;return render();}
if(d.challengeColor){if(['white','random','black'].includes(d.challengeColor)){prefs.color=d.challengeColor;savePrefs();}return render();}
if(d.gameVariant){if(customModes.includes(d.gameVariant)&&['bots','local'].includes(page)){customChoice=d.gameVariant;customMode=page==='bots'?'bots':'local';customInvites.clear();customMinutes=10;customIncrement=0;customRoomId=null;customSelection=null;customPromotion=null;return navigate('variant-setup');}selectGameVariant(d.gameVariant);return render();}
if(d.variantDetail){variantDetail=d.variantDetail;render();app.querySelector('.variant-detail')?.scrollIntoView({block:'nearest',behavior:prefs.animations&&!prefs.reduceFlash?'smooth':'instant'});return;}
if(d.variantStart){const [id,dest]=d.variantStart.split(':');if(customModes.includes(id)){customChoice=id;customMode=dest==='friend'?'friend':dest==='bots'?'bots':'local';customInvites.clear();customMinutes=10;customIncrement=0;customRoomId=null;customSelection=null;customPromotion=null;return navigate('variant-setup');}if(!variantById(id)?.ready)return;selectGameVariant(id);if(dest==='local')localSetup.variant=localTypes.includes(id)?id:'standard';if(dest==='friend'){playPane='friend';targetDraft='';gameTab='new';showCustomChallenge=true;return navigate('play');}return navigate(dest);}
if(d.tournamentOpen){tournamentId=d.tournamentOpen;return navigate('tournaments');}
if(d.tournamentBack!==undefined){tournamentId=null;return render();}
if(d.tournamentAction)return sendTournament(d.tournamentAction);
if(d.profileTab){profileTab=d.profileTab;render();return;}
if(d.settingsSection){
 settingsSection=d.settingsSection;render();
 if(matchMedia('(max-width:720px)').matches)b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 return;
}
if(d.appearanceTab){appearanceTab=d.appearanceTab;render();return;}
if(d.board){appearanceDraft.board=d.board;refreshAppearance();return;}
if(d.pieces){appearanceDraft.pieces=d.pieces;refreshAppearance();return;}
if(d.background){appearanceDraft.background=d.background;refreshAppearance();return;}
if(d.preset){const found=appearancePresets.find(([id])=>id===d.preset);if(found){[,appearanceDraft.board,appearanceDraft.pieces,appearanceDraft.background]=found;refreshAppearance();}return;}
if(d.motionStyle){prefs.animationStyle=d.motionStyle;savePrefs();render();return;}
if(d.review!==undefined)return selectReviewMove(Number(d.review));
if(d.promote!==undefined){const chosen=promotionMoves?.[Number(d.promote)];if(chosen)await playChosenMove(chosen);return;}
switch(d.do){
case'local':case'bot':return start(d.do);
case'toggleNotifications':invitationCenterOpen=!invitationCenterOpen;return refreshInvitationNotifications();
case'toggleVariants':showVariants=!showVariants;return render();
case'selectStandard':selectGameVariant('standard');return render();
case'selectLaser':selectGameVariant('laser');return render();
case'chooseFriend':if(!getMe())return navigate('login');targetDraft='';playPane='friend';return render();
case'toggleCustomChallenge':showCustomChallenge=!showCustomChallenge;return render();
case'activateLaser':return activateLaser();
case'toggleTime':timeExpanded=!timeExpanded;return render();
case'toggleAdvancedTime':advancedTimeExpanded=!advancedTimeExpanded;return render();
case'toggleEndMoves':gameEndUI.expanded=!gameEndUI.expanded;return render();
case'flip':flip=!flip;return render();
case'cancelPremove':return cancelQueue();
case'drawArrows':drawing=!drawing;annotationDrag=null;selected=null;return render();
case'clearMarks':resetBoardMarkup();return renderBoardMarkup();
case'logout':closeWatchOnLogout();practice=null;pendingArchive=null;variantReview=null;customRoomId=null;customLocal=null;customInvites.clear();customSelection=null;customPromotion=null;tournamentId=null;tournamentFriends.clear();localVariant='standard';selectGameVariant('standard');resetGameEnd();queue=[];resetBoardMarkup();token=null;state=null;refreshInvitationNotifications();localStorage.removeItem('rook-token');cancelBot();localCaptured=[];mode='local';gameId=null;botLaser=null;botLaserPly=0;laserTargeting=false;botLaserEffect=null;c=new Chess();analysis=null;selected=null;localResult=null;clock={whiteMs:600000,blackMs:600000,updated:Date.now(),increment:0};return navigate('home');
case'challenge':if(!getMe()){navigate('login');return;}if(!slug(targetDraft)){notice='Enter your friend’s username, or use Create invitation link.';return render();}return action('challenge',{target:slug(targetDraft),settings:settingsFromUI()});
case'challengeLink':if(!getMe()){navigate('login');return;}return action('challenge',{settings:settingsFromUI()});
case'copyGame':return copyRoomLink('game');
case'copyInvite':return copyRoomLink('invite');
case'refreshRoom':return loadRoom();
case'cancelChallenge':return action('cancel_challenge',{challenge:activeChallengeId});
case'drawOffer':return handleDrawAction('draw_offer');
case'drawAccept':return handleDrawAction('draw_accept');
case'drawDecline':return handleDrawAction('draw_decline');
case'drawCancel':return handleDrawAction('draw_cancel');
case'resign':if(drawBusy)return;if(mode==='online'&&!playerColor())return;queue=[];resetBoardMarkup();if(result())return;if(mode==='online')return action('resign',{game:gameId});if(mode==='bot')cancelBot();localResult=mode==='bot'?(botSide==='w'?'white':'black'):c.turn()==='w'?'black':'white';return render();
case'dismissGameEnd':gameEndUI.dismissed=true;return render();
case'openGameEnd':if(!result())return;gameEndUI.dismissed=false;if(gameEndUI.revealing)return finishMateReveal(gameEndRun);return render();
case'review':return analyze();
case'startReview':return startGuidedReview();
case'reviewOverview':return showReviewOverview();
case'reviewFirst':return selectReviewMove(-1);
case'reviewLast':return selectReviewMove((analysis?.length||0)-1);
case'reviewPlay':return toggleReviewPlayback();
case'reviewBack':return selectReviewMove(reviewIndex-1);
case'reviewNext':return selectReviewMove(reviewIndex+1);
case'closeReview':analysis=null;reviewIndex=-1;gameEndUI.dismissed=true;return navigate('history');
case'reviewVariant':{const room=getCustomRoom();if(room?.status!=='finished')return;return openHistoryItem(customRoomId?'variant':'practice',customRoomId||practice.id,true);}
case'cancelPromotion':promotionMoves=null;return render();
case'dismiss':notice='';return render();
case'saveAppearance':Object.assign(prefs,appearanceDraft);savePrefs();notice='Appearance saved on this device.';return render();
case'cancelAppearance':appearanceDraft=draftAppearance();return refreshAppearance();
case'toggleSidebar':localStorage.setItem('rook-sidebar',localStorage.getItem('rook-sidebar')==='small'?'wide':'small');return render();
case'puzzleHint':if(!challengeEnded&&!puzzleSolved){puzzleHintUsed=true;puzzleNotice=puzzles[puzzleIndex].hint;}return render();
case'restartPuzzle':if(challengeEnded)return;initializePuzzle();return render();
case'challengeNext':nextChallenge();return render();
case'challengeSkip':if(challengeMode==='practice'){nextChallenge();}return render();
case'restartChallenge':startChallenges(challengeMode);return render();
case'testSound':return playBoardCue('move');
case'testCelebration':return celebrate();
}
});
// Touch browsers sometimes suppress the first synthetic click after dragging.
// Commit stationary premove taps on release and ignore the duplicate click.
let queueTap=null,handledTap=false;
app.addEventListener('pointerdown',event=>{
  if(event.isPrimary===false)return;
  handledTap=false;queueTap=null;
  if(event.pointerType!=='touch')return;
  const control=event.target.closest('.prediction-palette button,.predict-toggle,[data-do="cancelPremove"]');
  if(control){queueTap={control,id:event.pointerId,x:event.clientX,y:event.clientY};return;}
  if(drawing||!event.target.closest('#main-board')||!premoveAllowed())return;
  const tile=event.target.closest('[data-square]');
  if(tile)queueTap={tile,id:event.pointerId,x:event.clientX,y:event.clientY,ply:c.history().length};
},true);
window.addEventListener('pointermove',event=>{
  if(queueTap?.id===event.pointerId&&Math.hypot(event.clientX-queueTap.x,event.clientY-queueTap.y)>=7)queueTap=null;
},true);
window.addEventListener('pointerup',event=>{
  if(queueTap?.id!==event.pointerId)return;
  const {tile,ply,control}=queueTap;queueTap=null;handledTap=true;
  if(control){if(control.isConnected)control.click();return;}
  if(!tile.isConnected||!premoveAllowed()||ply!==c.history().length)return;
  setSelectionOrigin(tile,event);
  void clickSquare(tile.dataset.square);
},true);
window.addEventListener('pointercancel',()=>{queueTap=null;},true);
app.addEventListener('click',event=>{
  if(handledTap&&event.detail){
    handledTap=false;event.preventDefault();event.stopImmediatePropagation();
  }
},true);


// Predictions are local. Never pass a drawing gesture to the piece handler.
app.addEventListener('contextmenu',event=>{if(event.target.closest('#main-board'))event.preventDefault();});
app.addEventListener('pointerdown',event=>{
  const board=event.target.closest('#main-board');
  if(!board||page!=='game'||result()||analysis)return;
  if(event.button===0&&!drawing){
    if(annotationArrows.length||annotationSquares.size){resetBoardMarkup();renderBoardMarkup();}
    return;
  }
  if((event.button!==2&&event.button!==0)||event.isPrimary===false)return;
  const from=(board.dataset.isoBoard?event.target.closest('[data-square]')?.dataset.square:null)||squareAtPointer(event,board);
  if(!from)return;
  event.preventDefault();event.stopImmediatePropagation();
  const choice=drawing?ink:event.ctrlKey?'red':event.altKey?'blue':event.shiftKey?'green':'yellow';
  const tile=drawing?ink:event.ctrlKey?'yellow':event.altKey?'blue':event.shiftKey?'green':'red';
  annotationDrag={from,to:from,id:event.pointerId,color:colors[choice],tile:colors[tile],cancel:!drawing&&!event.ctrlKey&&!event.altKey&&!event.shiftKey};
  try{board.setPointerCapture(event.pointerId);}catch{}
},true);
app.addEventListener('pointermove',event=>{
  if(annotationDrag?.id!==event.pointerId)return;
  const board=app.querySelector('#main-board');if(!board)return;
  const to=squareAtPointer(event,board);
  if(to&&to!==annotationDrag.to){annotationDrag.to=to;renderBoardMarkup();}
});
app.addEventListener('pointerup',event=>{
  if(annotationDrag?.id!==event.pointerId)return;
  const {from,color,tile,cancel}=annotationDrag,board=app.querySelector('#main-board');
  const to=board&&squareAtPointer(event,board);
  annotationDrag=null;
  if(to===from){
    if(cancel&&queuePreview()?.tiles.has(from)){cancelQueue();return;}
    if(annotationSquares.get(from)===tile)annotationSquares.delete(from);
    else annotationSquares.set(from,tile);
  }else if(to){
    const ix=annotationArrows.findIndex(a=>a.from===from&&a.to===to);
    if(ix<0)annotationArrows.push({from,to,color});
    else if(annotationArrows[ix].color===color)annotationArrows.splice(ix,1);
    else annotationArrows[ix]={from,to,color};
  }
  renderBoardMarkup();
});
app.addEventListener('pointercancel',event=>{if(annotationDrag?.id===event.pointerId){annotationDrag=null;renderBoardMarkup();}});


// Detect a physical two-key chord, including comma-first and Ctrl-first.
function createLaserShortcut({allowed,activate}){
  let commaDown=false,latched=false;
  const isComma=e=>e.code==='Comma'||e.key===',';
  const isCtrl=e=>e.key==='Control'||e.code==='ControlLeft'||e.code==='ControlRight';
  const reset=()=>{commaDown=false;latched=false;};
  function down(e){
    if(!allowed(e)){reset();return false;}
    if(isComma(e))commaDown=true;
    if(!(isComma(e)||isCtrl(e))||!(e.ctrlKey||isCtrl(e))||!commaDown||e.altKey||e.metaKey)return false;
    e.preventDefault();
    if(!latched&&!e.repeat){latched=true;activate();}
    return true;
  }
  function up(e){
    if(isComma(e))commaDown=false;
    if(!commaDown||!e.ctrlKey)latched=false;
  }
  return {down,up,reset};
}
const laserShortcut=createLaserShortcut({
  allowed:e=>page==='game'&&!result()&&!analysis&&!e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'),
  activate:()=>void activateLaser()
});
window.addEventListener('keydown',laserShortcut.down,true);
window.addEventListener('keyup',laserShortcut.up,true);
window.addEventListener('blur',laserShortcut.reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden)laserShortcut.reset();});
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&historySortOpen){event.preventDefault();closeHistorySort(true);return;}
  if(event.key==='Escape')pieceDrag.cancel();
  if(event.key==='Escape'&&drawing){drawing=false;resetBoardMarkup();render();return;}
  if(event.key==='Escape'&&page==='game'&&queue.length){cancelQueue();return;}
  if(event.key==='Escape'&&laserTargeting){laserTargeting=false;selected=null;render();return;}
  if(event.key==='Escape'&&page==='game'&&result()&&!gameEndUI.dismissed){if(gameEndUI.revealing)return finishMateReveal(gameEndRun);gameEndUI.dismissed=true;render();return;}
  if(event.key==='Escape'&&page==='game'&&selected&&prefs.angled){selected=null;render();return;}
  if(event.key==='Escape'&&(annotationArrows.length||annotationSquares.size)){
    resetBoardMarkup();renderBoardMarkup();
  }
});
function gameDragPiece(from){
  if(page!=='game'||result()||analysis||busy||promotionMoves||(mode==='online'&&!playerColor()))return null;
  if(laserGame()&&playerColor()!==c.turn())return null;
  const allowed=premoveAllowed()?playerColor():c.turn();
  if(mode!=='local'&&!premoveAllowed()&&playerColor()!==allowed)return null;
  const piece=visiblePiece(from);
  return piece?.color===allowed?piece:null;
}
function pieceDragContext(event){
  if(drawing||prefs.moveMode==='click'||event.target.closest('.board-result-screen,.modal-backdrop'))return null;
  if(page==='game'){
    const board=event.target.closest('#main-board');
    const from=event.target.closest('[data-square]')?.dataset.square;
    if(!board||!isBoardSquare(from))return null;
    const pc=gameDragPiece(from),source=board.querySelector(`[data-piece="${from}"]`);
    return pc&&source?{kind:'game',board,from,source,pc,session:gameId||matchSerial}:null;
  }
  if(page==='analysis'&&!analysisPromote){
    const board=event.target.closest('.sf-analysis-board'),from=event.target.closest('[data-sf-square]')?.dataset.sfSquare;
    const pc=isBoardSquare(from)?analysisPosition.get(from):null,source=board?.querySelector(`[data-piece="${from}"]`);
    return pc?.color===analysisPosition.turn()&&source?{kind:'analysis',board,from,source,pc,session:analysisPosition.fen()}:null;
  }
  if(page==='learn'&&lessonCanMove()){
    const board=event.target.closest('#lesson-board'),from=event.target.closest('[data-lesson-square]')?.dataset.lessonSquare;
    const pc=isBoardSquare(from)?lessonBoard().get(from):null,source=board?.querySelector(`[data-piece="${from}"]`);
    return pc?.color===lessonBoard().turn()&&source?{kind:'lesson',board,from,source,pc,session:lessonRun.id,revision:lessonRun.revision}:null;
  }
  if(page==='puzzles'&&puzzle&&!puzzleSolved&&!challengeEnded){
    const board=event.target.closest('.challenge-board-wrap .board');
    const from=event.target.closest('[data-square]')?.dataset.square;
    const pc=isBoardSquare(from)?puzzle.get(from):null;
    const source=board?.querySelector(`[data-piece="${from}"]`);
    return pc?.color===puzzle.turn()&&source?{kind:'puzzle',board,from,source,pc,session:challengeSessionId}:null;
  }
  if(page==='variant-room'){
    const square=event.target.closest('button[data-custom-square]'),board=square?.closest('[data-feedback-board]');
    if(!board)return null;
    const index=Number(board.dataset.feedbackBoard),from=Number(square.dataset.customSquare),room=getCustomRoom();
    if(!customCanPlay(room,index)||customPromotion)return null;
    const b=room.position.boards[index],pc=b.cells[from],source=square.querySelector('.custom-piece');
    return pc?.s===b.turn&&source?{kind:'custom',board,from,index,source,pc,session:room.id,orientation:board.dataset.boardOrientation}:null;
  }
  return null;
}
function resolvePieceDrop(drag,event){
  if(!drag.board.isConnected||!drag.source.isConnected)return null;
  const {kind,board,from,pc,session}=drag;
  let to,square;
  if(kind==='game'){
    if(page!=='game'||session!==(gameId||matchSerial))return null;
    to=squareAtPointer(event,board);
    square=to?board.querySelector(`.square[data-square="${to}"],.iso-square[data-square="${to}"]`):null;
  }else{
    square=document.elementFromPoint(event.clientX,event.clientY)?.closest(kind==='custom'?'[data-custom-square]':'[data-square]');
    if(!square||!board.contains(square))return null;
    to=kind==='custom'?Number(square.dataset.customSquare):square.dataset.square;
  }
  if(to==null||from===to)return null;
  if(kind==='game'){
    const origin=gameDragPiece(from);
    if(!origin||origin.color!==pc.color||origin.type!==pc.type)return {square};
    if(premoveAllowed()){
      if(!previewQueue(c,origin.color,[...queue,{from,to}]))return {square};
      return {commit:()=>{resetBoardMarkup();queueMove(from,to);}};
    }
    const moves=c.moves({square:from,verbose:true}).filter(m=>m.to===to);
    if(!moves.length)return {square};
    return {commit:rect=>{
      resetBoardMarkup();selected=null;laserTargeting=false;
      if(moves.length>1){promotionMoves=moves;render();return;}
      rememberDragLanding(board,from,to,rect);
      void playChosenMove(moves[0]);
    }};
  }
  if(kind==='analysis'){
    if(page!=='analysis'||session!==analysisPosition.fen()||!analysisPosition.moves({square:from,verbose:true}).some(m=>m.to===to))return {square};
    return {commit:rect=>{rememberDragLanding(board,from,to,rect);analysisSelected=from;analysisSquare(to);}};
  }
  if(kind==='lesson'){
    if(page!=='learn'||!lessonCanMove()||session!==lessonRun.id||drag.revision!==lessonRun.revision||!lessonBoard().moves({square:from,verbose:true}).some(m=>m.to===to))return {square};
    return {commit:rect=>{rememberDragLanding(board,from,to,rect);tryLessonMove(from,to);}};
  }
  if(kind==='puzzle'){
    if(page!=='puzzles'||session!==challengeSessionId||puzzleSolved||challengeEnded||
       puzzle.get(from)?.color!==puzzle.turn()||!puzzle.moves({square:from,verbose:true}).some(m=>m.to===to))return {square};
    return {commit:rect=>{rememberDragLanding(board,from,to,rect);selected=from;clickPuzzle(to);}};
  }
  const room=getCustomRoom(),index=drag.index;
  if(page!=='variant-room'||room?.id!==session||board.dataset.boardOrientation!==drag.orientation||!customCanPlay(room,index))return {square};
  const b=room.position.boards[index],origin=b.cells[from];
  if(origin?.s!==pc.s||origin?.r!==pc.r)return {square};
  const moves=customLegal(b).filter(m=>m.from===from&&m.to===to);
  if(!moves.length)return {square};
  return {commit:rect=>{
    customSelection=null;
    if(moves.length>1&&moves.every(m=>m.promotion)){customPromotion={board:index,moves};render();return;}
    const move=moves[0];
    rememberDragLanding(board,from,move.castle?.kt??to,rect);
    executeCustomMove(index,move);
  }};
}
function motionEnabled(){return prefs.animations&&!prefs.reduceFlash&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
function dragTargets({kind,index,from}){
  if(!prefs.legalMoves||(kind==='game'&&premoveAllowed()))return [];
  if(kind==='custom'){
    const board=getCustomRoom()?.position.boards[index];
    return board?customLegal(board).filter(m=>m.from===from).map(m=>m.to):[];
  }
  const position=kind==='analysis'?analysisPosition:kind==='lesson'?lessonBoard():kind==='puzzle'?puzzle:c;
  return position.moves({square:from,verbose:true}).map(m=>m.to);
}
const pieceDrag=installPieceDrag(app,{
  context:pieceDragContext,resolve:resolvePieceDrop,animate:motionEnabled,targets:dragTargets,
  onInvalid(drag,square,event){
    if(drag.kind==='lesson'&&lessonRun?.selected){lessonRun.selected=null;render();}
    else if(drag.kind==='custom'&&customSelection){customSelection=null;render();}
    else if(drag.kind!=='custom'&&selected){selected=null;laserTargeting=false;render();}
    if(square?.isConnected)flashInvalidDrop(square,event);
  }
});
function celebrate(){if(!prefs.animations||prefs.reduceFlash)return;const root=app.querySelector('#celebration-root');if(!root)return;if(prefs.celebration==='none')return;if(prefs.celebration==='glow'){root.innerHTML='<div class="celebration-glow"></div>';setTimeout(()=>root?.replaceChildren(),1300);return;}const colors=['#86b963','#f8d96c','#c4e9f6','#ffffff','#ceabe7'];root.innerHTML=Array.from({length:32},(_,i)=>`<i class="confetti" style="--x:${(i*37)%100}vw;--dx:${(i%2?-1:1)*(30+i*3)}px;--delay:${(i%8)*48}ms;--color:${colors[i%colors.length]};--rot:${i*47}deg"></i>`).join('');setTimeout(()=>root?.replaceChildren(),1750);}
route();
setInterval(()=>{if(page==='spectate')updateWatchClocks();else if(page==='variant-room')updateCustomClocks();else if(page==='game'||page==='review')updateClocks();updateChallengeTimer();},250);
setInterval(()=>void publishWatchTick(),850);
setInterval(()=>{if(page==='variant-room')runCustomBots();},100);
// Polling does not need a persistent server process and works with Vercel functions.
// Guard overlapping requests and automatically enter games accepted by another player.
setInterval(async()=>{
  if(!token||polling||busy||premoveBusy||customBusy||friendRequestBusy||drawBusy||['login','register','google-return'].includes(page))return;
  polling=true;
  try{
    const before=stateWithoutPresence(state);
    await api('state',page==='waiting'?{challenge:activeChallengeId}:{});
    if(showAcceptedGame())return;
    if(page==='game'&&mode==='online'){
      const game=current();
      if(game){if(roomLoading)flip=game.black===getMe()?.name;roomLoading=false;lastRoomError='';}
    }
    sync();
    if(before!==stateWithoutPresence(state)&&(page==='spectate'||page==='friends'||!document.activeElement?.matches('input:not([readonly]),select,textarea'))){if(page==='variant-room'&&customRoomId&&getCustomRoom()?.status!=='running'){customSelection=null;customPromotion=null;}render();if(page==='variant-room')customCelebrateIfWon();}

  }catch(error){
    if(page==='game'||page==='waiting'){
      lastRoomError=error.message;
      // Avoid spamming the UI during a temporary network failure.
    }
  }finally{polling=false;}
},1800);
if(token&&page!=='google-return'){
  if(['waiting','game'].includes(page)&&mode==='online')void loadRoom();
  else void action('state');
}
