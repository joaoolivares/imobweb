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

const demoDialog = document.querySelector("#demo-dialog");
const demoForm = document.querySelector("#demo-request-form");
const demoStatus = document.querySelector("#demo-form-status");
const demoSubmit = document.querySelector("#demo-submit");
const cnpjInput = demoForm?.elements.namedItem("cnpj");

function formatCnpj(value) {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

document.querySelectorAll("[data-demo-trigger]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    demoStatus.hidden = true;
    demoStatus.textContent = "";
    demoDialog.showModal();
  });
});

document.querySelectorAll("[data-demo-close]").forEach((button) => {
  button.addEventListener("click", () => demoDialog.close());
});

demoDialog?.addEventListener("click", (event) => {
  if (event.target === demoDialog) demoDialog.close();
});

cnpjInput?.addEventListener("input", () => {
  cnpjInput.value = formatCnpj(cnpjInput.value);
});

demoForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!demoForm.reportValidity()) return;

  const submitLabel = demoSubmit.textContent;
  const formData = new FormData(demoForm);
  const cnpj = String(formData.get("cnpj") || "").replace(/\D/g, "");
  const payload = {
    companyName: String(formData.get("companyName") || "").trim(),
    cnpj,
    phone: String(formData.get("phone") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    website: String(formData.get("website") || ""),
  };

  demoSubmit.disabled = true;
  demoSubmit.textContent = "Enviando...";
  demoStatus.hidden = true;
  demoStatus.classList.remove("is-error");

  try {
    const response = await fetch("https://api.revendawebcar.com.br/public/demo-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 429) {
      throw new Error("Muitas solicitações. Aguarde alguns minutos e tente novamente.");
    }
    if (!response.ok) {
      throw new Error("Não foi possível enviar agora. Tente novamente ou escreva para contato@revendawebcar.com.br.");
    }

    demoForm.reset();
    demoStatus.textContent = "Solicitação enviada! Nossa equipe entrará em contato em breve.";
  } catch (error) {
    demoStatus.textContent = error instanceof Error
      ? error.message
      : "Não foi possível enviar agora. Tente novamente ou escreva para contato@revendawebcar.com.br.";
    demoStatus.classList.add("is-error");
  } finally {
    demoStatus.hidden = false;
    demoSubmit.disabled = false;
    demoSubmit.textContent = submitLabel;
  }
});
