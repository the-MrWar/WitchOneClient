const ALLOWED_ORIGIN = "https://the-mrwar.github.io";
const SITE_URL = "https://the-mrwar.github.io/WitchOneClient/";
const GOOGLE_REDIRECT_URI = "https://witchone-api.ali2025ad92.workers.dev/api/auth/google/callback";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const enc = new TextEncoder();

function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type":"application/json; charset=utf-8",
    "access-control-allow-origin":ALLOWED_ORIGIN,
    "access-control-allow-methods":"GET, POST, OPTIONS",
    "access-control-allow-headers":"content-type, authorization",
    "vary":"Origin", "cache-control":"no-store"
  }});
}
function fail(error,status=400){return response({error},status);}
function b64(bytes){return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
function randomToken(){const a=new Uint8Array(32);crypto.getRandomValues(a);return b64(a);}
async function digest(value){return b64(await crypto.subtle.digest("SHA-256",enc.encode(value)));}
async function hashPassword(password,salt){const material=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:310000,hash:"SHA-256"},material,256);return b64(bits);}
async function readBody(request){try{return await request.json();}catch{return null;}}
function publicUser(row){return {id:row.id,email:row.email,displayName:row.display_name,createdAt:row.created_at};}
async function currentUser(request,env){const header=request.headers.get("Authorization")||"";const token=header.startsWith("Bearer ")?header.slice(7):"";if(!token)return null;const tokenHash=await digest(token);return await env.DB.prepare("SELECT u.id,u.email,u.display_name,u.created_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at > datetime('now')").bind(tokenHash).first();}
function redirect(url,cookies=[]){const headers=new Headers({Location:url,"cache-control":"no-store"});for(const cookie of cookies)headers.append("Set-Cookie",cookie);return new Response(null,{status:302,headers});}
function cookieValue(request,name){const all=request.headers.get("Cookie")||"";const item=all.split(";").map(v=>v.trim()).find(v=>v.startsWith(name+"="));return item?decodeURIComponent(item.slice(name.length+1)):"";}
function clearCookie(name){return name+"=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";}
function failRedirect(code){return redirect(SITE_URL+"#google_error="+encodeURIComponent(code),[clearCookie("wo_oauth_state"),clearCookie("wo_oauth_verifier")]);}
async function createSession(env,userId){const token=randomToken();await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now', '+7 days'))").bind(await digest(token),userId).run();return token;}
export default {async fetch(request,env){
 const url=new URL(request.url);const origin=request.headers.get("Origin")||"";
 if(origin && origin!==ALLOWED_ORIGIN)return fail("Origin not allowed.",403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"access-control-allow-origin":ALLOWED_ORIGIN,"access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"content-type, authorization","vary":"Origin"}});
 if(url.pathname==="/api/health"&&request.method==="GET"){try{await env.DB.prepare("SELECT 1").first();return response({service:"WitchOne API",status:"online",database:"connected",authentication:"enabled",googleConfigured:Boolean(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET)});}catch{return fail("Database unavailable.",503);}}
 if(url.pathname==="/api/auth/google"&&request.method==="GET"){
  if(!env.GOOGLE_CLIENT_ID||!env.GOOGLE_CLIENT_SECRET)return fail("Google sign-in is not configured yet.",503);
  const state=randomToken(),verifier=randomToken()+randomToken();
  const challenge=b64(await crypto.subtle.digest("SHA-256",enc.encode(verifier)));
  const google=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  google.search=new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:GOOGLE_REDIRECT_URI,response_type:"code",scope:"openid email profile",state,code_challenge:challenge,code_challenge_method:"S256",prompt:"select_account"}).toString();
  return redirect(google.toString(),[
   "wo_oauth_state="+encodeURIComponent(state)+"; HttpOnly; Secure; SameSite=Lax; Path=/api/auth/google; Max-Age=600",
   "wo_oauth_verifier="+encodeURIComponent(verifier)+"; HttpOnly; Secure; SameSite=Lax; Path=/api/auth/google; Max-Age=600"
  ]);
 }
 if(url.pathname==="/api/auth/google/callback"&&request.method==="GET"){
  const state=url.searchParams.get("state")||"",code=url.searchParams.get("code")||"";
  const savedState=cookieValue(request,"wo_oauth_state"),verifier=cookieValue(request,"wo_oauth_verifier");
  if(url.searchParams.has("error"))return failRedirect("cancelled");
  if(!code||!state||!savedState||state!==savedState||!verifier)return failRedirect("state");
  try{
   const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri:GOOGLE_REDIRECT_URI,grant_type:"authorization_code",code_verifier:verifier})});
   if(!tokenResponse.ok)return failRedirect("exchange");
   const tokens=await tokenResponse.json();
   if(!tokens.id_token)return failRedirect("identity");
   const verifyResponse=await fetch("https://oauth2.googleapis.com/tokeninfo?id_token="+encodeURIComponent(tokens.id_token));
   if(!verifyResponse.ok)return failRedirect("verify");
   const identity=await verifyResponse.json();
   if(identity.aud!==env.GOOGLE_CLIENT_ID||identity.email_verified!=="true"||!identity.email)return failRedirect("unverified");
   const email=String(identity.email).trim().toLowerCase();
   let user=await env.DB.prepare("SELECT id,email,display_name,created_at FROM users WHERE email=?").bind(email).first();
   if(!user){
    const id=crypto.randomUUID(),salt=randomToken(),dummy=randomToken();
    const passwordHash=await hashPassword(dummy,salt);
    const displayName=String(identity.name||email.split("@")[0]).trim().slice(0,40)||"WitchOne Player";
    await env.DB.prepare("INSERT INTO users(id,email,display_name,password_hash,password_salt) VALUES(?,?,?,?,?)").bind(id,email,displayName,passwordHash,salt).run();
    user=await env.DB.prepare("SELECT id,email,display_name,created_at FROM users WHERE id=?").bind(id).first();
   }
   const session=await createSession(env,user.id);
   return redirect(SITE_URL+"#google_token="+encodeURIComponent(session),[clearCookie("wo_oauth_state"),clearCookie("wo_oauth_verifier")]);
  }catch{return failRedirect("server");}
 }
 if(url.pathname==="/api/auth/register"&&request.method==="POST"){
  const body=await readBody(request);if(!body)return fail("Invalid request.");
  const email=String(body.email||"").trim().toLowerCase();const name=String(body.displayName||"").trim().slice(0,40);const password=String(body.password||"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return fail("Enter a valid email address.");
  if(password.length<10||password.length>128)return fail("Password must be 10–128 characters.");
  if(name.length<2)return fail("Display name must be at least 2 characters.");
  const exists=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();if(exists)return fail("An account with this email already exists.",409);
  const id=crypto.randomUUID();const salt=randomToken();const passwordHash=await hashPassword(password,salt);
  try{await env.DB.prepare("INSERT INTO users(id,email,display_name,password_hash,password_salt) VALUES(?,?,?,?,?)").bind(id,email,name,passwordHash,salt).run();}catch{return fail("Could not create account. Please try again.",500);}
  const token=await createSession(env,id);
  const user=await env.DB.prepare("SELECT id,email,display_name,created_at FROM users WHERE id=?").bind(id).first();
  return response({token,user:publicUser(user)},201);
 }
 if(url.pathname==="/api/auth/login"&&request.method==="POST"){
  const body=await readBody(request);if(!body)return fail("Invalid request.");
  const email=String(body.email||"").trim().toLowerCase();const password=String(body.password||"");
  const user=await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
  if(!user)return fail("Email or password is incorrect.",401);
  const actual=await hashPassword(password,user.password_salt);
  if(actual!==user.password_hash)return fail("Email or password is incorrect.",401);
  const token=await createSession(env,user.id);
  return response({token,user:publicUser(user)});
 }
 if(url.pathname==="/api/auth/me"&&request.method==="GET"){const user=await currentUser(request,env);return user?response({user:publicUser(user)}):fail("Not signed in.",401);}
 if(url.pathname==="/api/auth/logout"&&request.method==="POST"){const header=request.headers.get("Authorization")||"";const token=header.startsWith("Bearer ")?header.slice(7):"";if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();return response({success:true});}
 return fail("Endpoint not found.",404);
}};
