const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Abrir menu" : "Fechar menu");
    navigation.classList.toggle("is-open", !isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Abrir menu");
      navigation.classList.remove("is-open");
    }
  });
}

const billingOptions = document.querySelectorAll(".billing-option");
const prices = document.querySelectorAll(".plan-price strong[data-monthly][data-annual]");
const billingNotes = document.querySelectorAll(".plan-billing-note");

billingOptions.forEach((option) => {
  option.addEventListener("click", () => {
    const period = option.dataset.period;
    if (period !== "mensal" && period !== "anual") return;

    billingOptions.forEach((button) => {
      const selected = button === option;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    prices.forEach((price) => {
      price.textContent = price.dataset[period === "anual" ? "annual" : "monthly"] ?? "";
    });

    billingNotes.forEach((note) => {
      note.textContent = period === "anual" ? "Valor mensal no plano anual" : "Cobrança mensal";
    });
  });
});

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());
