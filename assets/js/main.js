const API_BASE = "https://witchone-api.ali2025ad92.workers.dev";
const menuButton=document.querySelector(".menu-toggle"),navigation=document.querySelector(".nav-links");
if(menuButton&&navigation){menuButton.addEventListener("click",()=>{const open=menuButton.getAttribute("aria-expanded")==="true";menuButton.setAttribute("aria-expanded",String(!open));navigation.classList.toggle("open",!open);});navigation.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{navigation.classList.remove("open");menuButton.setAttribute("aria-expanded","false");}));}
const year=document.querySelector("#year");if(year)year.textContent=new Date().getFullYear();
const dialog=document.querySelector("#authDialog"),openButtons=document.querySelectorAll("#accountActionButton,#accountOpenButton"),closeButton=document.querySelector("#closeAuth"),form=document.querySelector("#authForm"),modeButton=document.querySelector("#authModeButton"),submit=document.querySelector("#authSubmit"),message=document.querySelector("#authMessage"),nameField=document.querySelector("#nameField"),nameInput=document.querySelector("#displayName"),emailInput=document.querySelector("#authEmail"),passwordInput=document.querySelector("#authPassword"),dashboard=document.querySelector("#accountDashboard"),signedOut=document.querySelector("#signedOutAccount"),profileName=document.querySelector("#profileName"),profileEmail=document.querySelector("#profileEmail"),profileId=document.querySelector("#profileId"),logout=document.querySelector("#logoutButton"),googleButton=document.querySelector("#googleSignInButton");
let mode="login",token=sessionStorage.getItem("witchone_session")||"";
async function api(path,options={}){const headers={"content-type":"application/json",...(options.headers||{})};if(token)headers.authorization="Bearer "+token;const res=await fetch(API_BASE+path,{...options,headers});const data=await res.json().catch(()=>({error:"Invalid server response."}));if(!res.ok)throw new Error(data.error||"Request failed.");return data;}
function showMessage(text,error=false){message.textContent=text;message.className=error?"auth-message error":"auth-message";}
function setMode(next){mode=next;nameField.hidden=mode==="login";nameInput.required=mode==="register";submit.textContent=mode==="login"?"Sign in":"Create account";modeButton.textContent=mode==="login"?"Create an account":"Already have an account? Sign in";showMessage("");}
modeButton.addEventListener("click",()=>setMode(mode==="login"?"register":"login"));
function showDashboard(user){signedOut.hidden=true;dashboard.hidden=false;profileName.textContent=user.displayName;profileEmail.textContent=user.email;profileId.textContent=user.id;}
function showSignedOut(){dashboard.hidden=true;signedOut.hidden=false;}
async function refreshSession(){if(!token){showSignedOut();return;}try{const data=await api("/api/auth/me");showDashboard(data.user);}catch{token="";sessionStorage.removeItem("witchone_session");showSignedOut();}}
openButtons.forEach(button=>button.addEventListener("click",()=>{dialog.showModal();setMode("login");}));
closeButton.addEventListener("click",()=>dialog.close());
if(googleButton)googleButton.addEventListener("click",()=>{showMessage("Redirecting to Google…");window.location.href=API_BASE+"/api/auth/google";});
function handleGoogleReturn(){
 const params=new URLSearchParams(location.hash.slice(1));
 const googleToken=params.get("google_token"),error=params.get("google_error");
 if(googleToken){token=googleToken;sessionStorage.setItem("witchone_session",token);history.replaceState(null,"",location.pathname+location.search);refreshSession();return;}
 if(error){history.replaceState(null,"",location.pathname+location.search);dialog.showModal();setMode("login");showMessage(error==="cancelled"?"Google sign-in was cancelled.":"Google sign-in failed. Please try again.",true);}
}
form.addEventListener("submit",async event=>{event.preventDefault();submit.disabled=true;showMessage("Please wait…");try{const data=await api(mode==="login"?"/api/auth/login":"/api/auth/register",{method:"POST",body:JSON.stringify({email:emailInput.value,password:passwordInput.value,displayName:nameInput.value})});token=data.token;sessionStorage.setItem("witchone_session",token);showDashboard(data.user);showMessage("Signed in successfully.");form.reset();}catch(error){showMessage(error.message,true);}finally{submit.disabled=false;}});
logout.addEventListener("click",async()=>{try{await api("/api/auth/logout",{method:"POST",body:"{}"});}catch{}token="";sessionStorage.removeItem("witchone_session");showSignedOut();dialog.close();});
handleGoogleReturn();refreshSession();
