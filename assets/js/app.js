(() => {
  "use strict";

  const form = document.getElementById("login-form");
  const button = document.getElementById("login-button");
  const message = document.getElementById("form-message");
  const username = document.getElementById("username");
  const accessCode = document.getElementById("access-code");
  const config = window.MODPACKHUB_CONFIG;

  if (!form || !button || !message || !username || !accessCode) return;

  const configured = Boolean(
    config &&
    typeof config.supabaseUrl === "string" &&
    /^https:\/\/[^\s]+$/.test(config.supabaseUrl) &&
    typeof config.supabaseAnonKey === "string" &&
    config.supabaseAnonKey.length > 0
  );

  // Login remains disabled until the custom-auth Edge Function is deployed and tested.
  button.disabled = true;
  message.textContent = configured
    ? "A autenticação será habilitada após a validação do serviço seguro."
    : "Configuração pública do Supabase pendente. Nenhuma credencial privada deve ser adicionada aqui.";

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    message.textContent = "A autenticação ainda não está disponível.";
  });

  accessCode.addEventListener("input", () => {
    accessCode.value = accessCode.value.replace(/\D/g, "").slice(0, 20);
  });
})();