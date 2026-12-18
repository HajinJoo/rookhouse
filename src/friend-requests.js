// Friendships are mutual; only the recipient can approve a pending request.
const namePattern = /^[a-z0-9_]{3,20}$/;
const requestPattern = /^[a-f0-9]{24}$/;
const normalize = value => String(value ?? '').trim().toLowerCase();
const hasUser = (state, name) => namePattern.test(name) && Object.hasOwn(state.users, name);
const hasFriend = (user, name) => user.friends?.includes(name) === true;

export function migrateFriendRequests(state, makeId, now = Date.now()) {
  state.friendRequests ||= {};
  if (state.friendRequestVersion === 1) return false;
  // Preserve established mutual friendships; old one-way links require consent.
  const links = new Map(Object.values(state.users).map(user =>
    [user.name, new Set((user.friends || []).filter(name => name !== user.name && hasUser(state, name)))]));
  for (const user of Object.values(state.users)) {
    user.friends = [...links.get(user.name)].filter(name => links.get(name)?.has(user.name));
    for (const name of links.get(user.name)) {
      if (links.get(name)?.has(user.name)) continue;
      const existing = Object.values(state.friendRequests).some(r => r.from === user.name && r.to === name);
      if (!existing) {
        const id = makeId();
        state.friendRequests[id] = { id, from: user.name, to: name, createdAt: now };
      }
    }
  }
  state.friendRequestVersion = 1;
  return true;
}

export function friendRequestAction(state, me, action, {target, friendRequest} = {}, makeId, now = Date.now()) {
  const requests = state.friendRequests;
  if (action === 'friend' || action === 'friend_request') {
    const to = normalize(target);
    if (!hasUser(state, to) || to === me.name) throw new Error('Unknown player');
    if (hasFriend(me, to) && hasFriend(state.users[to], me.name)) throw new Error('You are already friends.');
    const sent = Object.values(requests).find(r => r.from === me.name && r.to === to);
    if (sent) return sent;
    if (Object.values(requests).some(r => r.from === to && r.to === me.name))
      throw new Error('They already sent you a request. Accept it in Friends.');
    const id = makeId();
    return requests[id] = { id, from: me.name, to, createdAt: now };
  }
  if (!['friend_accept','friend_decline','friend_cancel'].includes(action))
    throw new Error('Unknown action');
  const request = typeof friendRequest === 'string' && requestPattern.test(friendRequest) &&
    Object.hasOwn(requests, friendRequest) ? requests[friendRequest] : null;
  if (!request || (action === 'friend_cancel' ? request.from : request.to) !== me.name)
    throw new Error('Friend request not found.');
  if (action === 'friend_accept') {
    const sender = state.users[request.from];
    if (!sender || sender.name === me.name) throw new Error('Friend request not found.');
    me.friends = [...new Set([...(me.friends || []), sender.name])];
    sender.friends = [...new Set([...(sender.friends || []), me.name])];
  }
  delete requests[request.id];
  return request;
}

export function visibleFriendRequests(state, me) {
  return Object.values(state.friendRequests || {}).filter(r => r.from === me.name || r.to === me.name)
    .sort((a,b) => b.createdAt - a.createdAt);
}
