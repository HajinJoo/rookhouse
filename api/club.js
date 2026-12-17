import { createClient } from '@supabase/supabase-js';
import { Chess } from 'chess.js';
import { randomBytes, scryptSync } from 'node:crypto';

// The server is authoritative for matches, turns, clocks and Elo.
// All state is stored in the existing club_state JSON row; no SQL migration is needed.
const hash = (password, salt) => scryptSync(password, salt, 32).toString('hex');
const fail = message => { throw new Error(message); };
const id = () => randomBytes(12).toString('hex');
const publicUser = user => ({ name: user.name, rating: user.rating, friends: user.friends });
const normalizeName = value => String(value || '').trim().toLowerCase();

function chessFor(game) {
  const chess = new Chess();
  for (const san of game.moves) chess.move(san);
  return chess;
}
function finish(state, game, result) {
  if (game.result) return;
  game.result = result;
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
    const { action, token, name, password, target, game, move, settings, challenge } = req.body || {};
    for (let attempt = 0; attempt < 6; attempt++) {
      const { data: row, error } = await db.from('club_state').select('*').eq('id', 1).single();
      if (error) throw error;
      const state = row.data;
      state.users ||= {};
      state.games ||= {};
      state.challenges ||= {};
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
          if (!me || hash(password, me.salt) !== me.pass) fail('Invalid credentials');
          me.token = id() + id();
        }
        reply.token = me.token;
      } else {
        if (!me) fail('Sign in first.');
        const match = state.games[game];
        if (action === 'friend') {
          const username = normalizeName(target);
          if (!state.users[username] || username === me.name) fail('Unknown player');
          if (!me.friends.includes(username)) me.friends.push(username);
        } else if (action === 'challenge') {
          const username = normalizeName(target);
          if (username && (!state.users[username] || username === me.name)) fail('Unknown player');
          const rawMinutes = Number(settings?.minutes), increment = Number(settings?.increment);
          const totalSeconds = Math.round(rawMinutes * 60);
          if (!Number.isFinite(rawMinutes) || !Number.isSafeInteger(totalSeconds) || totalSeconds < 1 || totalSeconds > 3600 ||
              Math.abs(rawMinutes * 60 - totalSeconds) > 0.00001 ||
              !Number.isInteger(increment) || increment < 0 || increment > 30)
            fail('Invalid clock');
          const minutes = totalSeconds / 60;
          const challengeId = id();
          state.challenges[challengeId] = {
            id: challengeId, from: me.name, to: username || null,
            minutes, increment, rated: !!settings.rated,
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
              moves: [], whiteMs: Math.round(invite.minutes * 60000), blackMs: Math.round(invite.minutes * 60000),
              increment: invite.increment, rated: invite.rated, updated: Date.now(), result: null
            };
            reply.game = gameId;
          }
        } else if (action === 'move' || action === 'resign') {
          if (!match || ![match.white, match.black].includes(me.name)) fail('Not your game');
          tick(state, match);
          if (!match.result) {
            const side = match.white === me.name ? 'white' : 'black';
            if (action === 'resign') finish(state, match, side === 'white' ? 'black' : 'white');
            else {
              if ((match.moves.length % 2 ? 'black' : 'white') !== side) fail('Not your turn');
              const position = chessFor(match);
              const played = position.move(move);
              match[side + 'Ms'] = Math.max(0, match[side + 'Ms'] - (Date.now() - match.updated)) + match.increment * 1000;
              match.moves.push(played.san);
              match.updated = Date.now();
              if (position.isCheckmate()) finish(state, match, side);
              else if (position.isDraw()) finish(state, match, 'draw');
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

      reply.me = publicUser(me);
      reply.players = Object.values(state.users).map(user => ({ name: user.name, rating: user.rating }));
      reply.games = Object.values(state.games);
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
