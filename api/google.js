import {createClient} from '@supabase/supabase-js';
import {OAuth2Client} from 'google-auth-library';
import {random,digest,seal,unseal,passwordMatches,completeGoogle} from '../server/google-identity.js';

const path='/api/google', flowCookie='rook_google_flow', grantCookie='rook_google_grant';
const origins=new Set(['https://rookhouse.win','https://www.rookhouse.win']);
function redirectUri(origin){
  if(process.env.GOOGLE_REDIRECT_URI){
    const u=new URL(process.env.GOOGLE_REDIRECT_URI);
    if(u.pathname===path&&u.origin===origin&&(!u.search&&!u.hash)&&(u.protocol==='https:'||u.hostname==='localhost'))return u.href;
  }
  return origins.has(origin)?origin+path:null;
}
const cookie=(name,value,age,secure=true)=>name+'='+value+'; Path='+path+'; HttpOnly; SameSite=Lax; Max-Age='+age+(secure?'; Secure':'');
const read=(req,name)=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
const locationFor=(status='')=>'/'+(status?'?googleError='+status:'')+'#/google-return';
const redirect=(res,target)=>{res.setHeader('Location',target);return res.status(303).end();};
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  const {GOOGLE_CLIENT_ID:clientId,GOOGLE_CLIENT_SECRET:secret,SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:dbKey}=process.env;
  const enabled=!!(clientId&&secret&&url&&dbKey);
  if(req.method==='GET'&&req.query?.config==='1')return res.json({enabled});
  if(!enabled)return res.status(503).json({error:'Google sign-in is not configured yet.'});
  const oauth=new OAuth2Client(clientId,secret);
  const db=createClient(url,dbKey);
  const body=req.body||{};
  const origin=req.headers.origin;
  const configuredUri=redirectUri(origin);
  const secure=!(configuredUri||process.env.GOOGLE_REDIRECT_URI||'').startsWith('http://localhost');
  const set=(...cookies)=>res.setHeader('Set-Cookie',cookies);
  const clear=()=>set(cookie(flowCookie,'',0,secure),cookie(grantCookie,'',0,secure));
  const row=async()=>{const {data,error}=await db.from('club_state').select('*').eq('id',1).single();if(error)throw Error('Account service temporarily unavailable.');return data;};
  if(req.method==='GET'){
    const flow=unseal(read(req,flowCookie),secret,'flow');
    const valid=flow&&typeof req.query?.state==='string'&&req.query.state===flow.state&&redirectUri(new URL(flow.redirectUri).origin)===flow.redirectUri;
    if(!valid)return redirect(res,locationFor('expired'));
    clear();
    if(req.query?.error||typeof req.query?.code!=='string')return redirect(res,locationFor('cancelled'));
    try{
      const {tokens}=await oauth.getToken({code:req.query.code,codeVerifier:flow.verifier,redirect_uri:flow.redirectUri});
      const ticket=await oauth.verifyIdToken({idToken:tokens.id_token,audience:clientId});
      const identity=ticket.getPayload();
      if(!identity?.sub||typeof identity.sub!=='string'||identity.sub.length>255||identity.nonce!==flow.nonce)throw Error('Invalid identity');
      const grant={sub:identity.sub,id:random(),intent:flow.intent,owner:flow.owner,tokenDigest:flow.tokenDigest,expires:Date.now()+300000};
      set(cookie(flowCookie,'',0,secure),cookie(grantCookie,seal(grant,secret,'grant'),300,secure));
      return redirect(res,locationFor());
    }catch{return redirect(res,locationFor('failed'));}
  }
  if(req.method!=='POST')return res.status(405).end();
  if(!configuredUri)return res.status(403).json({error:'Invalid request origin.'});
  try{
    if(body.action==='start'){
      const flow={state:random(),nonce:random(),verifier:random(),expires:Date.now()+600000,redirectUri:configuredUri,intent:body.intent==='link'?'link':'login'};
      if(flow.intent==='link'){
        const data=(await row()).data;
        const user=Object.values(data.users||{}).find(u=>typeof body.token==='string'&&body.token&&u.token===body.token);
        if(!passwordMatches(user,body.password))throw Error('Enter your current Rookhouse password.');
        if(user.googleSub)throw Error('Your account already has a Google login.');
        flow.owner=user.name;flow.tokenDigest=digest(body.token);
      }
      const params=new URLSearchParams({client_id:clientId,redirect_uri:configuredUri,response_type:'code',scope:'openid',state:flow.state,nonce:flow.nonce,code_challenge:digest(flow.verifier),code_challenge_method:'S256',prompt:'select_account'});
      set(cookie(flowCookie,seal(flow,secret,'flow'),600,secure),cookie(grantCookie,'',0,secure));
      return res.json({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params});
    }
    if(body.action==='finish'){
      const grant=unseal(read(req,grantCookie),secret,'grant');
      if(!grant)throw Error('Google sign-in expired. Please start again.');
      for(let attempt=0;attempt<6;attempt++){
        const current=await row(),state=current.data;
        const result=completeGoogle(state,grant,body);
        if(result.needsChoice)return res.json(result);
        const {data,error}=await db.from('club_state').update({data:state,version:current.version+1}).eq('id',1).eq('version',current.version).select('id');
        if(error)throw Error('Account service temporarily unavailable.');
        if(data?.length){clear();return res.json(result);}
      }
      throw Error('Account service busy. Please retry.');
    }
    return res.status(400).json({error:'Unknown action.'});
  }catch(error){return res.status(400).json({error:error.message||'Google sign-in failed.'});}
}
