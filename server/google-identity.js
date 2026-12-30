import {createHash,createCipheriv,createDecipheriv,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';

export const random = () => randomBytes(32).toString('base64url');
export const digest = value => createHash('sha256').update(value).digest('base64url');
export function passwordMatches(user,password){
  if(!user?.salt || typeof user.pass!=='string' || !/^[a-f0-9]{64}$/.test(user.pass) || typeof password!=='string' || password.length<8 || password.length>128)return false;
  return timingSafeEqual(Buffer.from(user.pass,'hex'),scryptSync(password,user.salt,32));
}
const key = secret => createHash('sha256').update('rookhouse-google-v1:'+secret).digest();
export function seal(data,secret,purpose){
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',key(secret),iv);
  cipher.setAAD(Buffer.from(purpose));
  const body=Buffer.concat([cipher.update(JSON.stringify(data)),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url');
}
export function unseal(value,secret,purpose,now=Date.now()){
  try{
    if(typeof value!=='string'||value.length>4096)return null;
    const b=Buffer.from(value,'base64url'),cipher=createDecipheriv('aes-256-gcm',key(secret),b.subarray(0,12));
    cipher.setAAD(Buffer.from(purpose));cipher.setAuthTag(b.subarray(12,28));
    const data=JSON.parse(Buffer.concat([cipher.update(b.subarray(28)),cipher.final()]).toString());
    return data.expires>now?data:null;
  }catch{return null;}
}
export function completeGoogle(state,grant,body,now=Date.now()){
  if(!grant||grant.expires<=now||!grant.sub||!grant.id)throw Error('Google sign-in expired. Please start again.');
  state.users ||= {};
  state.googleGrants ||= {};
  for(const [id,expiry] of Object.entries(state.googleGrants))if(expiry<=now)delete state.googleGrants[id];
  if(Object.hasOwn(state.googleGrants,grant.id))throw Error('Google sign-in already used. Please start again.');
  const users=state.users,linked=Object.values(users).find(u=>u.googleSub===grant.sub);
  let user;
  if(grant.intent==='link'){
    user=Object.hasOwn(users,grant.owner)?users[grant.owner]:null;
    if(!user||typeof body.token!=='string'||user.token!==body.token||digest(body.token)!==grant.tokenDigest)throw Error('Sign in to your original account again.');
    if(linked&&linked!==user)throw Error('This Google account is already linked to another Rookhouse account.');
    if(user.googleSub&&user.googleSub!==grant.sub)throw Error('Your account already has a Google login.');
  }else if(linked){
    if(body.choice)throw Error('This Google account is already linked. Start sign-in again.');
    user=linked;
  }else{
    if(!body.choice)return {needsChoice:true};
    const name=String(body.name||'').trim().toLowerCase();
    if(!/^[a-z0-9_]{3,20}$/.test(name)||name in Object.prototype)throw Error('Use a 3–20 character username.');
    if(body.choice==='existing'){
      user=Object.hasOwn(users,name)?users[name]:null;
      if(!passwordMatches(user,body.password))throw Error('Invalid credentials.');
      if(user.googleSub&&user.googleSub!==grant.sub)throw Error('That Rookhouse account already has a Google login.');
    }else if(body.choice==='new'){
      if(Object.hasOwn(users,name))throw Error('Username taken. Choose another name or link your existing account.');
      user=users[name]={name,rating:1200,friends:[]};
    }else throw Error('Choose how to continue.');
  }
  user.googleSub=grant.sub;
  user.token=random();
  state.googleGrants[grant.id]=grant.expires;
  return {token:user.token,linked:grant.intent==='link'};
}
