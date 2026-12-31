import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBzf81qTXbmRKlJrPZdjGa_CSRQmL49Has",
  authDomain: "witchoneclient.firebaseapp.com",
  projectId: "witchoneclient",
  storageBucket: "witchoneclient.firebasestorage.app",
  messagingSenderId: "279782110199",
  appId: "1:279782110199:web:135b494cfd916e84c2f4f2",
  measurementId: "G-Q2TBPL58T4"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav-links");
if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    navigation.classList.toggle("open", !expanded);
  });
  navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    navigation.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }));
}
const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const dialog = document.querySelector("#authDialog");
const authForm = document.querySelector("#authForm");
const title = document.querySelector("#authTitle");
const subtitle = document.querySelector("#authSubtitle");
const message = document.querySelector("#authMessage");
const displayNameField = document.querySelector("#displayNameField");
const displayNameInput = document.querySelector("#displayNameInput");
const emailInput = document.querySelector("#emailInput");
const passwordInput = document.querySelector("#passwordInput");
const submitButton = document.querySelector("#authSubmitButton");
const loginTab = document.querySelector("#loginTab");
const registerTab = document.querySelector("#registerTab");
const resetButton = document.querySelector("#resetPasswordButton");
const signedInActions = document.querySelector("#signedInActions");
const accountOpenButton = document.querySelector("#accountOpenButton");
const accountActionButton = document.querySelector("#accountActionButton");
const accountStatusTitle = document.querySelector("#accountStatusTitle");
const accountStatusText = document.querySelector("#accountStatusText");
const signedInEmail = document.querySelector("#signedInEmail");
const signedOutPanel = document.querySelector("#signedOutPanel");
const profileDashboard = document.querySelector("#profileDashboard");
const profileAvatar = document.querySelector("#profileAvatar");
const profileName = document.querySelector("#profileName");
const profileEmail = document.querySelector("#profileEmail");
const profileUid = document.querySelector("#profileUid");
const cosmeticCount = document.querySelector("#cosmeticCount");
const cosmeticList = document.querySelector("#cosmeticList");
const dashboardSignOutButton = document.querySelector("#dashboardSignOutButton");
const googleSignInButton = document.querySelector("#googleSignInButton");
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
let authMode = "login";
let currentUser = null;

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `auth-message ${type}`;
}
function clearMessage() {
  message.textContent = "";
  message.className = "auth-message";
}
function setMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  title.innerHTML = registering ? "CREATE YOUR<br><em>ACCOUNT.</em>" : "WELCOME<br><em>BACK.</em>";
  subtitle.textContent = registering ? "Create your WitchOne account with your email." : "Sign in to your WitchOne account.";
  displayNameField.classList.toggle("hidden", !registering);
  displayNameInput.required = registering;
  passwordInput.autocomplete = registering ? "new-password" : "current-password";
  submitButton.textContent = registering ? "Create account" : "Sign in";
  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);
  loginTab.setAttribute("aria-selected", String(!registering));
  registerTab.setAttribute("aria-selected", String(registering));
  resetButton.classList.toggle("hidden", registering);
  clearMessage();
}
function openDialog(mode = "login") {
  if (!dialog) return;
  if (currentUser) {
    authForm.classList.add("hidden");
    document.querySelector(".auth-tabs").classList.add("hidden");
    resetButton.classList.add("hidden");
    signedInActions.classList.remove("hidden");
    title.innerHTML = "YOUR<br><em>ACCOUNT.</em>";
    subtitle.textContent = "You are signed in to WitchOne.";
    signedInEmail.textContent = currentUser.email || "";
    clearMessage();
  } else {
    authForm.classList.remove("hidden");
    document.querySelector(".auth-tabs").classList.remove("hidden");
    signedInActions.classList.add("hidden");
    setMode(mode);
  }
  if (!dialog.open) dialog.showModal();
}
function friendlyError(error) {
  const known = {
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Choose a stronger password with at least 6 characters.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase Authentication yet.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/popup-blocked": "The browser blocked the sign-in popup. Allow popups and try again.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication."
  };
  return known[error.code] || "Something went wrong. Please try again.";
}


async function saveGoogleProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnapshot = await getDoc(userRef);
  if (!userSnapshot.exists()) {
    await setDoc(userRef, {
      displayName: user.displayName || "WitchOne member",
      email: user.email,
      createdAt: serverTimestamp(),
      cosmetics: []
    });
  }
}

getRedirectResult(auth).then(async result => {
  if (result?.user) {
    await saveGoogleProfile(result.user);
    openDialog();
    showMessage("Signed in with Google successfully.", "success");
  }
}).catch(error => {
  openDialog();
  showMessage(friendlyError(error));
});

googleSignInButton?.addEventListener("click", async () => {
  clearMessage();
  googleSignInButton.disabled = true;
  googleSignInButton.textContent = "Opening Google...";
  try {
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobile) {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    const result = await signInWithPopup(auth, googleProvider);
    await saveGoogleProfile(result.user);
    showMessage("Signed in with Google successfully.", "success");
    window.setTimeout(() => dialog.close(), 700);
  } catch (error) {
    showMessage(friendlyError(error));
  } finally {
    googleSignInButton.disabled = false;
    googleSignInButton.innerHTML = '<span class="google-mark" aria-hidden="true">G</span> Continue with Google';
  }
});

accountOpenButton?.addEventListener("click", () => openDialog());
accountActionButton?.addEventListener("click", () => openDialog());
document.querySelector("#authCloseButton")?.addEventListener("click", () => dialog.close());
loginTab?.addEventListener("click", () => setMode("login"));
registerTab?.addEventListener("click", () => setMode("register"));
dialog?.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});

authForm?.addEventListener("submit", async event => {
  event.preventDefault();
  clearMessage();
  submitButton.disabled = true;
  submitButton.textContent = "Please wait...";
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  try {
    if (authMode === "register") {
      const displayName = displayNameInput.value.trim();
      if (!displayName) throw new Error("Please enter a display name.");
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName });
      await setDoc(doc(db, "users", credential.user.uid), {
        displayName,
        email: credential.user.email,
        createdAt: serverTimestamp(),
        cosmetics: []
      });
      await sendEmailVerification(credential.user);
      showMessage("Account created. A verification email has been sent.", "success");
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showMessage("Signed in successfully.", "success");
      window.setTimeout(() => dialog.close(), 700);
    }
  } catch (error) {
    showMessage(error.message && !error.code ? error.message : friendlyError(error));
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = authMode === "register" ? "Create account" : "Sign in";
  }
});

resetButton?.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage("Enter your email address first.");
    emailInput.focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("If an account exists for this address, a password reset email has been sent.", "success");
  } catch (error) {
    showMessage(friendlyError(error));
  }
});

document.querySelector("#signOutButton")?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    dialog.close();
  } catch (error) {
    showMessage(friendlyError(error));
  }
});

onAuthStateChanged(auth, async user => {
  currentUser = user;
  if (user) {
    const name = user.displayName || "WitchOne member";
    accountStatusTitle.textContent = name;
    accountStatusText.textContent = user.emailVerified ? "Email verified" : "Please verify your email address.";
    accountActionButton.textContent = "Open my account";
    accountOpenButton.textContent = "My account ↗";
    signedOutPanel.classList.add("hidden");
    profileDashboard.classList.remove("hidden");
    profileName.textContent = name;
    profileEmail.textContent = user.email || "";
    profileUid.textContent = user.uid;
    if (user.photoURL) {
      profileAvatar.src = user.photoURL;
      profileAvatar.classList.remove("avatar-fallback");
    } else {
      profileAvatar.removeAttribute("src");
      profileAvatar.classList.add("avatar-fallback");
    }
    try {
      const snapshot = await getDoc(doc(db, "users", user.uid));
      const profile = snapshot.exists() ? snapshot.data() : {};
      const cosmetics = Array.isArray(profile.cosmetics) ? profile.cosmetics : [];
      cosmeticCount.textContent = `${cosmetics.length} ITEMS`;
      cosmeticList.replaceChildren();
      if (cosmetics.length) {
        cosmetics.forEach(item => {
          const chip = document.createElement("span");
          chip.className = "cosmetic-chip";
          chip.textContent = typeof item === "string" ? item : (item?.name || "WitchOne cosmetic");
          cosmeticList.append(chip);
        });
      } else {
        cosmeticList.textContent = "Your collection is empty for now. New WitchOne cosmetics will appear here when granted.";
      }
    } catch (error) {
      cosmeticCount.textContent = "UNAVAILABLE";
      cosmeticList.textContent = "Your profile loaded, but the collection could not be read. Check Firestore security rules.";
    }
  } else {
    accountStatusTitle.textContent = "Not signed in";
    accountStatusText.textContent = "Sign in or create an account to get started.";
    accountActionButton.textContent = "Sign in / Create account";
    accountOpenButton.textContent = "Sign in ↗";
    signedOutPanel.classList.remove("hidden");
    profileDashboard.classList.add("hidden");
  }
});
dashboardSignOutButton?.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (error) {
    accountStatusText.textContent = friendlyError(error);
  }
});
