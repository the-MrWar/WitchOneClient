const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".nav-links");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const expanded = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!expanded));
    navigation.classList.toggle("open", !expanded);
  });

  navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navigation.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

const accountStatusText = document.querySelector("#accountStatusText");
const accountActionButton = document.querySelector("#accountActionButton");

accountActionButton?.addEventListener("click", () => {
  if (accountStatusText) {
    accountStatusText.textContent = "The WitchOne account service is being moved to Cloudflare. Registration and sign-in will be enabled after the API is deployed.";
  }
});
