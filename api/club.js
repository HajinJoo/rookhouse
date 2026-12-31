import {clockElapsed,chargeClockMove} from '../src/move-times.js';
import {passwordMatches} from '../server/google-identity.js';
import {matchStyle} from '../src/match-style.js';
import { createClient } from '@supabase/supabase-js';
import { saveQueue, ownQueues, playQueuedReply } from '../src/online-premoves.js';
import { Chess } from 'chess.js';
import { BOTS } from '../src/bots.js';
import { publishBotWatch, visibleBotWatches, pruneBotWatches } from '../src/bot-watch.js';
import { normalizeVariant, modeOutcome, laserTargetError } from '../src/variants.js';
import { tournamentAction, advanceTournaments } from '../src/tournament.js';
import { variantRoomAction, tickVariantRoom } from '../src/variant-rooms.js';
import { migrateFriendRequests, friendRequestAction, visibleFriendRequests } from '../src/friend-requests.js';
import { randomBytes, scryptSync } from 'node:crypto';
import { drawActions, applyDrawAction, clearDrawOfferOnMove } from '../src/draw-offers.js';

// The server is authoritative for matches, turns, clocks and Elo.
// All state is stored in the existing club_state JSON row; no SQL migration is needed.
const hash = (password, salt) => scryptSync(password, salt, 32).toString('hex');
const fail = message => { throw new Error(message); };
const id = () => randomBytes(12).toString('hex');
// Presence is intentionally coarse: only an online boolean leaves the server.
const PRESENCE_TTL_MS=60000, PRESENCE_WRITE_MS=15000;
function isOnline(user,now=Date.now()){
  const seen=user?.lastSeen;
  return Number.isFinite(seen)&&seen>0&&seen<=now&&now-seen<PRESENCE_TTL_MS;
}
function touchPresence(user,now=Date.now()){
  if(!Number.isFinite(user.lastSeen)||user.lastSeen>now||now-user.lastSeen>=PRESENCE_WRITE_MS){
    user.lastSeen=now;return true;
  }
  return false;
}
const publicUser = (user,now) => ({ name: user.name, rating: user.rating, friends: user.friends, online:isOnline(user,now) });
const normalizeName = value => String(value || '').trim().toLowerCase();

function chessFor(game) {
  if(game.variant==='laser' && game.fen)return new Chess(game.fen);
  const chess = new Chess();
  for (const san of game.moves) chess.move(san);
  return chess;
}
// Laser chess is opt-in and always casual. Normal chess never enters these paths.
const laserInitial=()=>({w:{first:null,seen:false,active:false},b:{first:null,seen:false,active:false}});
const squareOK=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
function trackLaserPawn(game,played){
  if(game.variant!=='laser')return;
  const own=game.laser[played.color],enemy=game.laser[played.color==='w'?'b':'w'];
  const captureSquare=played.flags.includes('e')?played.to[0]+played.from[1]:played.to;
  if(played.captured&&enemy.first===captureSquare){enemy.first=null;enemy.active=false;}
  if(own.first===played.from){
    own.first=played.promotion?null:played.to;
    if(played.promotion)own.active=false;
  }else if(played.piece==='p'&&!own.seen){
    own.seen=true;own.first=played.to;
  }
}
function recordLaserEffect(game,effect){
  game.effect=effect;
  game.effects=[...(game.effects||[]),effect].slice(-16);
}
function laserAction(state,game,side,action,target,position){
  if(game.variant!=='laser'||game.rated)fail('Laser abilities are only available in casual Laser Chess.');
  const color=side==='white'?'w':'b', own=game.laser[color];
  if(position.turn()!==color)fail('Wait for your turn.');
  const pawn=own.first&&position.get(own.first);
  if(!pawn||pawn.type!=='p'||pawn.color!==color)fail('Your first moved pawn is not available.');
  if(action==='laser_transform'){
    if(own.active)fail('Your laser pawn is already active.');
    own.active=true;recordLaserEffect(game,{id:id(),kind:'transform',ply:game.moves.length,from:own.first,color,at:Date.now()});
    return;
  }
  if(!own.active)fail('Activate your pawn first.');
  if(!squareOK(target))fail('Invalid target.');
  const victim=position.get(target);
  const targetError=laserTargetError(victim,color);
  if(targetError)fail(targetError);
  // Only commit the attack if it leaves the firing player's king safe.
  position.remove(target);
  if(position.isCheck())fail('Your king would still be in check.');
  const parts=position.fen().split(' ');
  parts[1]=color==='w'?'b':'w';parts[3]='-';parts[4]='0';
  if(color==='b')parts[5]=String(Number(parts[5])+1);
  const next=new Chess(parts.join(' '));
  const enemy=game.laser[color==='w'?'b':'w'];
  if(enemy.first===target){enemy.first=null;enemy.active=false;}
  const now=Date.now();
  const elapsed=clockElapsed(game.updated,now);
  if(!chargeClockMove(game,side,elapsed)){finish(state,game,side==='white'?'black':'white');return;}
  game.updated=now;game.fen=next.fen();
  game.moves.push('⚡'+own.first+'x'+target);
  clearDrawOfferOnMove(game,game[side]);
  recordLaserEffect(game,{id:id(),kind:'fire',ply:game.moves.length,from:own.first,to:target,color,victim:victim.type,victimColor:victim.color,at:now});
  if(next.isCheckmate())finish(state,game,side);
  else if(next.isDraw())finish(state,game,'draw');
}
function finish(state, game, result) {
  if (game.result) return;
  game.result = result;
  if(state.premoves)delete state.premoves[game.id];
  delete game.drawOffer;
  if (game.rated) {
    const white = state.users[game.white], black = state.users[game.black];
    const score = result === 'white' ? 1 : result === 'black' ? 0 : .5;
    const delta = Math.round(32 * (score - 1 / (1 + 10 ** ((black.rating - white.rating) / 400))));
    white.rating += delta;
    black.rating -= delta;
    game.delta = delta;
  }
}
function tick(state, game) {
  if (game.result) return;
  const turn = game.moves.length % 2 ? 'black' : 'white';
  if (game[turn + 'Ms'] - (Date.now() - game.updated) <= 0) finish(state, game, turn === 'white' ? 'black' : 'white');
}
function canSeeChallenge(challenge, me) {
  return challenge && (challenge.from === me.name || challenge.to === me.name || challenge.to === null);
}
function acceptedGame(state, challengeId) {
  return Object.values(state.games).find(game => game.challengeId === challengeId);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    return res.status(503).json({ error: 'Online service not configured.' });

  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  try {
    const { action, token, name, password, target, game, move, settings, challenge, tournament, variantRoom, botWatch, friendRequest, drawOffer } = req.body || {};
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data: row, error } = await db.from('club_state').select('*').eq('id', 1).single();
      if (error) throw error;
      const state = row.data;
      state.users ||= {};
      state.games ||= {};
      state.challenges ||= {};
      state.tournaments ||= {};
      state.variantRooms ||= {};
      state.botWatches ||= {};
      const migratedFriends = migrateFriendRequests(state,id);
      let reply = {};
      let me = Object.values(state.users).find(user => user.token === token && token);
      let dirty = true;

      if (action === 'register' || action === 'login') {
        const username = normalizeName(name);
        if (!/^[a-z0-9_]{3,20}$/.test(username) || typeof password !== 'string' || password.length < 8 || password.length > 128)
          fail('Use a 3–20 character username and an 8+ character password.');
        if (action === 'register') {
          if (state.users[username]) fail('Username taken');
          const salt = id();
          me = state.users[username] = { name: username, salt, pass: hash(password, salt), token: id() + id(), rating: 1200, friends: [] };
        } else {
          me = state.users[username];
          if (!passwordMatches(me,password)) fail('Invalid credentials');
          me.token = id() + id();
        }
        reply.token = me.token;
      } else {
        if (!me) fail('Sign in first.');
        const match = state.games[game];
        if(action==='bot_watch_publish'){
          publishBotWatch(state,me,botWatch,BOTS);
          pruneBotWatches(state);
          const {data:written,error:writeError}=await db.from('club_state').update({data:state,version:row.version+1}).eq('id',1).eq('version',row.version).select('id');
          if(writeError)throw writeError;
          if(written.length)return res.json({ok:true});
          continue;
        } else if (typeof action==='string'&&action.startsWith('variant_')) {
          const room=variantRoomAction(state,me,action,variantRoom,id);
          reply.variantRoomId=room.id;
        } else if (typeof action==='string'&&action.startsWith('tournament_')) {
          const t=tournamentAction(state,me,action,tournament,id);
          reply.tournamentId=t.id;
        } else if (action === 'friend' || ['friend_request','friend_accept','friend_decline','friend_cancel'].includes(action)) {
          friendRequestAction(state,me,action,{target,friendRequest},id);
        } else if (action === 'challenge') {
          const username = normalizeName(target);
          if (username && (!state.users[username] || username === me.name)) fail('Unknown player');
          const minutes = Number(settings?.minutes), increment = Number(settings?.increment);
          if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60 || !Number.isInteger(increment) || increment < 0 || increment > 30)
            fail('Invalid clock');
          const variant=normalizeVariant(settings?.variant);
          if(settings?.variant&&variant!==settings.variant)fail('That variant is not yet playable.');
          const challengeId = id();
          state.challenges[challengeId] = {
            id: challengeId, from: me.name, to: username || null,
            minutes, increment, variant, rated: variant==='standard'&&!!settings.rated,
            color: ['white', 'black'].includes(settings.color) ? settings.color : 'random',
            createdAt: Date.now()
          };
          reply.challengeId = challengeId;
        } else if (action === 'accept' || action === 'decline' || action === 'cancel_challenge') {
          const invite = state.challenges[challenge];
          if (!invite) {
            const existing = acceptedGame(state, challenge);
            if (action === 'accept' && existing && [existing.white, existing.black].includes(me.name)) {
              reply.game = existing.id;
              dirty = false;
            } else fail('This invitation has already been used or canceled.');
          } else if (action === 'cancel_challenge') {
            if (invite.from !== me.name) fail('Only the sender can cancel an invitation');
            delete state.challenges[challenge];
          } else if (action === 'decline') {
            if (invite.to !== me.name && invite.from !== me.name) fail('Only the invited player can decline');
            delete state.challenges[challenge];
          } else {
            if (invite.from === me.name) fail('You cannot accept your own invitation');
            if (invite.to && invite.to !== me.name) fail('This invitation is for a different player');
            delete state.challenges[challenge];
            const white = invite.color === 'white' || (invite.color === 'random' && Math.random() < .5) ? invite.from : me.name;
            const gameId = id();
            state.games[gameId] = {
              id: gameId, challengeId: challenge, createdAt: Date.now(),
              white, black: white === invite.from ? me.name : invite.from,
              moves: [], moveTimes: [], whiteMs: invite.minutes * 60000, blackMs: invite.minutes * 60000,
              increment: invite.increment, rated: normalizeVariant(invite.variant)==='standard'&&invite.rated, variant:normalizeVariant(invite.variant), ...(invite.variant==='laser'?{laser:laserInitial(),fen:new Chess().fen(),effect:null,effects:[]}:{}), updated: Date.now()+1700, result: null
            };
            reply.game = gameId;
          }
        } else if (action === 'premove') {
          if (!match || ![match.white,match.black].includes(me.name)) fail('Not your game');
          tick(state,match);
          if(!match.result)saveQueue(state,match,me.name,chessFor(match),req.body.ply,req.body.steps);
        } else if (action === 'move' || action === 'resign' || action === 'laser_transform' || action === 'laser_fire' || drawActions.includes(action)) {
          if (!match || ![match.white, match.black].includes(me.name)) fail('Not your game');
          tick(state, match);
          if (!match.result) {
            const side = match.white === me.name ? 'white' : 'black';
            if (action === 'resign') finish(state, match, side === 'white' ? 'black' : 'white');
            else if(drawActions.includes(action)){
              if(applyDrawAction(match,me.name,action,drawOffer,id)){
                const turn=match.moves.length%2?'black':'white',now=Date.now();
                match[turn+'Ms']=Math.max(0,match[turn+'Ms']-Math.max(0,now-match.updated));
                match.updated=now;
                finish(state,match,'draw');
              }
            }
            else if(action==='laser_transform'||action==='laser_fire')laserAction(state,match,side,action,target,chessFor(match));
            else {
              if ((match.moves.length % 2 ? 'black' : 'white') !== side) fail('Not your turn');
              const position = chessFor(match);
              const played = position.move(move);
              const now=Date.now(),elapsed=clockElapsed(match.updated,now);
              if(!chargeClockMove(match,side,elapsed))finish(state,match,side==='white'?'black':'white');
              else {
                match.moves.push(played.san);
                clearDrawOfferOnMove(match,me.name);
                if(match.variant==='laser'){trackLaserPawn(match,played);match.fen=position.fen();}
                match.updated = now;
                const outcome=modeOutcome(normalizeVariant(match.variant),position);
                if(outcome)finish(state,match,outcome);
                else playQueuedReply(state,match,position,finish);
              }
            }
          }
        } else if (action === 'state') {
          dirty = false;
          for (const live of Object.values(state.games)) {
            const before = live.result;
            tick(state, live);
            if (before !== live.result) dirty = true;
          }
        } else fail('Unknown action');
      }

      if(migratedFriends)dirty=true;
      if(advanceTournaments(state,id))dirty=true;
      for(const room of Object.values(state.variantRooms))if(tickVariantRoom(room))dirty=true;
      const presenceNow=Date.now();
      // Existing authenticated polling doubles as a heartbeat. Keep CAS writes sparse.
      if (touchPresence(me,presenceNow)) dirty=true;
      if(req.body?.style){
        const style=matchStyle(req.body.style);
        if(JSON.stringify(me.style)!==JSON.stringify(style)){me.style=style;dirty=true;}
      }
      if(pruneBotWatches(state,presenceNow))dirty=true;
      reply.botWatches=visibleBotWatches(state,me,presenceNow);
      reply.me = {...publicUser(me,presenceNow),googleLinked:!!me.googleSub,hasPassword:!!me.pass};
      reply.friendRequests = visibleFriendRequests(state,me);
      // Only participants need one another's match visuals.
      const peers=new Set();
      for(const g of Object.values(state.games)){
        if((!g.result||presenceNow-g.updated<30000)&&(g.white===me.name||g.black===me.name))peers.add(g.white===me.name?g.black:g.white);
      }
      for(const room of Object.values(state.variantRooms)){
        if((room.status==='running'||room.updated?.some(t=>presenceNow-t<30000))&&room.players.includes(me.name))room.players.forEach(n=>peers.add(n));
      }
      reply.players = Object.values(state.users).map(user => ({ name: user.name, rating: user.rating, online:isOnline(user,presenceNow), ...(peers.has(user.name)?{style:matchStyle(user.style)}:{}) }));
      reply.tournaments=Object.values(state.tournaments).filter(t=>t.players.includes(me.name));
      reply.variantRooms=Object.values(state.variantRooms).filter(r=>r.players.includes(me.name));
      // Keep invitation rooms private. Friends receive a read-only snapshot of
      // running/finished matches, never membership or invitation controls.
      reply.variantSpectators=Object.values(state.variantRooms)
        .filter(r=>['running','finished'].includes(r.status)&&!r.players.includes(me.name)&&r.players.some(n=>me.friends?.includes(n)&&state.users[n]?.friends?.includes(me.name)))
        .map(r=>({id:r.id,variant:r.variant,players:r.players,position:r.position,clocks:r.clocks,updated:r.updated,status:r.status,createdAt:r.createdAt}));
      reply.premoves=ownQueues(state,me.name);
      reply.games = Object.values(state.games).filter(g=>!g.tournamentId||state.tournaments[g.tournamentId]?.players.includes(me.name));
      reply.challenges = Object.values(state.challenges).filter(invite => invite.from === me.name || invite.to === me.name);
      if (typeof challenge === 'string' && /^[a-f0-9]{24}$/.test(challenge)) {
        const invite = state.challenges[challenge];
        reply.challenge = canSeeChallenge(invite, me) ? invite : null;
        const existing = acceptedGame(state, challenge);
        reply.linkedGame = existing && [existing.white, existing.black].includes(me.name) ? existing.id : null;
      }
      if (!dirty) return res.json(reply);
      const { data: updated, error: updateError } = await db.from('club_state')
        .update({ data: state, version: row.version + 1 })
        .eq('id', 1).eq('version', row.version).select('id');
      if (updateError) throw updateError;
      if (updated.length) return res.json(reply);
    }
    fail('Server busy, retry.');
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Request failed' });
  }
}
