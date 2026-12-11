const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Abrir menu" : "Fechar menu");
    navigation.classList.toggle("is-open", !isOpen);
  });
}

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());

const whatsappButton = document.createElement("a");
whatsappButton.className = "floating-whatsapp";
whatsappButton.href = "https://wa.me/5551981808241";
whatsappButton.target = "_blank";
whatsappButton.rel = "noopener noreferrer";
whatsappButton.setAttribute("aria-label", "Conversar com a equipe pelo WhatsApp");
whatsappButton.title = "Fale com a equipe pelo WhatsApp";
whatsappButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 3.1a12.55 12.55 0 0 0-10.8 18.95L3.5 28.5l6.62-1.73A12.55 12.55 0 1 0 16 3.1Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.05 9.2c-.38-.84-.77-.86-1.13-.88l-.96-.02c-.34 0-.89.13-1.35.64-.47.5-1.78 1.74-1.78 4.25s1.82 4.93 2.08 5.27c.25.34 3.52 5.64 8.7 7.68 4.3 1.7 5.18 1.36 6.11 1.28.93-.09 3-1.23 3.43-2.42.42-1.19.42-2.21.3-2.42-.13-.21-.47-.34-.98-.6-.51-.25-3.01-1.49-3.48-1.66-.47-.17-.8-.25-1.14.26-.34.51-1.31 1.66-1.61 2-.3.34-.6.38-1.1.13-.51-.26-2.15-.8-4.1-2.55-1.51-1.35-2.54-3.01-2.84-3.52-.3-.51-.03-.79.23-1.04.23-.23.51-.6.76-.9.25-.3.34-.51.51-.85.17-.34.09-.64-.04-.9-.13-.25-1.12-2.78-1.57-3.75Z" fill="currentColor" transform="translate(3 0) scale(.78 .78)"/></svg><span>WhatsApp</span>';
document.body.append(whatsappButton);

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

cnpjInput?.addEventListener("input", () => {
  cnpjInput.value = formatCnpj(cnpjInput.value);
});

demoForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!demoForm.reportValidity()) return;

  const submitLabel = demoSubmit.textContent;
  const formData = new FormData(demoForm);
  const payload = {
    companyName: String(formData.get("companyName") || "").trim(),
    cnpj: String(formData.get("cnpj") || "").replace(/\D/g, ""),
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

const modelContext = navigator.modelContext;
if (modelContext && typeof modelContext.registerTool === "function") {
  modelContext.registerTool({
    name: "get_revendawebcar_business_information",
    description: "Retorna informações públicas e canais de contato da RevendaWebCar Gestão.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    execute: () => ({
      name: "RevendaWebCar Gestão",
      description: "Sistema web de gestão para revendas e concessionárias de veículos.",
      url: "https://revendawebcar.com.br/",
      email: "contato@revendawebcar.com.br",
      pages: {
        features: "https://revendawebcar.com.br/recursos.html",
        plans: "https://revendawebcar.com.br/planos.html",
        integrations: "https://revendawebcar.com.br/integracoes.html",
      },
    }),
  });
}
