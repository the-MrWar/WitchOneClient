const ALLOWED_ORIGIN = "https://the-mrwar.github.io";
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
export default {async fetch(request,env){
 const url=new URL(request.url);const origin=request.headers.get("Origin")||"";
 if(origin && origin!==ALLOWED_ORIGIN)return fail("Origin not allowed.",403);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{"access-control-allow-origin":ALLOWED_ORIGIN,"access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"content-type, authorization","vary":"Origin"}});
 if(url.pathname==="/api/health"&&request.method==="GET"){try{await env.DB.prepare("SELECT 1").first();return response({service:"WitchOne API",status:"online",database:"connected",authentication:"enabled"});}catch{return fail("Database unavailable.",503);}}
 if(url.pathname==="/api/auth/register"&&request.method==="POST"){
  const body=await readBody(request);if(!body)return fail("Invalid request.");
  const email=String(body.email||"").trim().toLowerCase();const name=String(body.displayName||"").trim().slice(0,40);const password=String(body.password||"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return fail("Enter a valid email address.");
  if(password.length<10||password.length>128)return fail("Password must be 10–128 characters.");
  if(name.length<2)return fail("Display name must be at least 2 characters.");
  const exists=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();if(exists)return fail("An account with this email already exists.",409);
  const id=crypto.randomUUID();const salt=randomToken();const passwordHash=await hashPassword(password,salt);
  try{await env.DB.prepare("INSERT INTO users(id,email,display_name,password_hash,password_salt) VALUES(?,?,?,?,?)").bind(id,email,name,passwordHash,salt).run();}catch{return fail("Could not create account. Please try again.",500);}
  const token=randomToken();const tokenHash=await digest(token);
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now', '+7 days'))").bind(tokenHash,id).run();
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
  const token=randomToken();await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,datetime('now', '+7 days'))").bind(await digest(token),user.id).run();
  return response({token,user:publicUser(user)});
 }
 if(url.pathname==="/api/auth/me"&&request.method==="GET"){const user=await currentUser(request,env);return user?response({user:publicUser(user)}):fail("Not signed in.",401);}
 if(url.pathname==="/api/auth/logout"&&request.method==="POST"){const header=request.headers.get("Authorization")||"";const token=header.startsWith("Bearer ")?header.slice(7):"";if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();return response({success:true});}
 return fail("Endpoint not found.",404);
}};
