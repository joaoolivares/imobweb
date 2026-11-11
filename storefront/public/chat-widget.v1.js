(() => {
  const script = document.currentScript;
  const merchant = script?.getAttribute('data-merchant')?.trim();
  const apiBase = script?.getAttribute('data-api-base')?.trim().replace(/\/+$/, '');
  if (!merchant || !apiBase) {
    console.error('RevendaWebCar chat: data-merchant and data-api-base are required.');
    return;
  }

  const key = `autocarro-chat:${merchant}`;
  const endpoint = `${apiBase}/public/merchants/${encodeURIComponent(merchant)}/chat`;
  const requestedColor = script?.getAttribute('data-color') || '';
  const primary = /^#[\da-f]{6}$/i.test(requestedColor) ? requestedColor : '#1264a3';
  const style = document.createElement('style');
  style.textContent = `
    .rwc-chat-root{position:fixed;right:20px;bottom:20px;z-index:2147483000;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#202632}
    .rwc-chat-button{height:52px;padding:0 18px;border:0;border-radius:28px;background:${primary};color:white;font-weight:700;box-shadow:0 8px 24px #0f172a3d;cursor:pointer}
    .rwc-chat-panel{position:absolute;right:0;bottom:64px;display:none;width:min(380px,calc(100vw - 32px));height:min(570px,calc(100dvh - 110px));min-height:350px;overflow:hidden;border:1px solid #e3e7ed;border-radius:16px;background:white;box-shadow:0 18px 60px #0f172a3d}
    .rwc-chat-panel[data-open=true]{display:flex;flex-direction:column}
    .rwc-chat-head{display:flex;align-items:center;gap:12px;padding:15px;background:${primary};color:white}
    .rwc-chat-title{flex:1;font-weight:700}.rwc-chat-subtitle{display:block;font-size:11px;opacity:.8}
    .rwc-chat-close{border:0;background:transparent;color:inherit;font-size:22px;cursor:pointer}
    .rwc-chat-log{display:flex;flex:1;flex-direction:column;gap:10px;overflow:auto;padding:14px;background:#f7f9fb}
    .rwc-chat-message{max-width:88%;align-self:flex-start;padding:10px 12px;border-radius:12px 12px 12px 3px;background:white;box-shadow:0 1px 3px #10182814;white-space:pre-wrap;overflow-wrap:anywhere}
    .rwc-chat-message[data-author=CLIENT]{align-self:flex-end;background:${primary};color:white;border-radius:12px 12px 3px 12px}
    .rwc-chat-card{display:flex;gap:9px;margin-top:8px;padding:8px;border:1px solid #e3e7ed;border-radius:9px;background:white;color:#202632;text-decoration:none}
    .rwc-chat-card img{width:72px;height:65px;object-fit:cover;border-radius:6px}.rwc-chat-card b,.rwc-chat-card small{display:block;margin:3px}
    .rwc-chat-form{display:flex;gap:8px;padding:10px;border-top:1px solid #e8ebf0}.rwc-chat-form textarea{flex:1;min-width:0;resize:vertical;border:1px solid #dfe4eb;border-radius:8px;padding:10px;font:inherit}.rwc-chat-form button{width:42px;border:0;border-radius:8px;background:${primary};color:white;font-weight:700;cursor:pointer}
    .rwc-chat-status{padding:7px 10px;color:#a32721;font-size:12px}.rwc-chat-delete{align-self:center;margin:0 0 8px;border:0;background:transparent;color:#7a8492;font-size:10px;text-decoration:underline;cursor:pointer}
    @media(max-width:520px){.rwc-chat-root{right:12px;bottom:12px}.rwc-chat-panel{position:fixed;right:12px;bottom:76px;width:calc(100vw - 24px);height:min(570px,calc(100dvh - 100px))}}
  `;
  document.head.append(style);

  const root = document.createElement('div');
  root.className = 'rwc-chat-root';
  const button = document.createElement('button');
  button.className = 'rwc-chat-button';
  button.type = 'button';
  button.textContent = '💬 Chat';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', 'Conversar com a revenda');
  const panel = document.createElement('section');
  panel.className = 'rwc-chat-panel';
  panel.setAttribute('aria-label', 'Chat da revenda');
  const head = document.createElement('header');
  head.className = 'rwc-chat-head';
  const title = document.createElement('div');
  title.className = 'rwc-chat-title';
  title.textContent = 'Atendimento';
  const subtitle = document.createElement('span');
  subtitle.className = 'rwc-chat-subtitle';
  subtitle.textContent = 'Assistente virtual';
  title.append(subtitle);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'rwc-chat-close';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar chat');
  head.append(title, close);
  const log = document.createElement('div');
  log.className = 'rwc-chat-log';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  const status = document.createElement('div');
  status.className = 'rwc-chat-status';
  status.setAttribute('role', 'alert');
  const retryButton = document.createElement('button');
  retryButton.type = 'button';
  retryButton.textContent = 'Tentar novamente';
  retryButton.style.cssText = 'margin-left:8px;border:0;background:transparent;color:inherit;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer';
  const form = document.createElement('form');
  form.className = 'rwc-chat-form';
  const input = document.createElement('textarea');
  input.rows = 1;
  input.maxLength = 2000;
  input.placeholder = 'Escreva sua mensagem';
  input.setAttribute('aria-label', 'Mensagem para o assistente');
  const send = document.createElement('button');
  send.type = 'submit';
  send.textContent = '➤';
  send.setAttribute('aria-label', 'Enviar mensagem');
  form.append(input, send);
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'rwc-chat-delete';
  remove.textContent = 'Excluir histórico';
  const privacy = document.createElement('p');
  privacy.style.cssText = 'margin:0;padding:0 10px 8px;background:#fff;color:#8a93a1;font-size:10px;text-align:center';
  privacy.textContent = 'A conversa e os dados enviados serão usados pela loja para atender seu contato.';
  panel.append(head, log, status, form, privacy, remove);
  root.append(panel, button);
  document.body.append(root);

  let token = localStorage.getItem(key);
  let chatStatus = 'ACTIVE';
  let busy = false;
  let pendingMessage = null;
  const setError = message => {
    status.replaceChildren();
    if (!message) return;
    const text = document.createElement('span');
    text.textContent = message;
    status.append(text);
    if (pendingMessage) status.append(retryButton);
  };
  const renderMessage = message => {
    const item = document.createElement('div');
    item.className = 'rwc-chat-message';
    item.dataset.author = message.author;
    item.textContent = message.content;
    (message.vehicles || []).forEach(vehicle => {
      const card = document.createElement('a');
      card.className = 'rwc-chat-card';
      card.href = vehicle.publicUrl || `${location.origin}/veiculos/${encodeURIComponent(vehicle.slug)}`;
      card.target = '_blank';
      card.rel = 'noreferrer';
      const photoUrl = vehicle.photos?.[0]?.url;
      if (photoUrl && /^https:\/\//i.test(photoUrl)) {
        const image = document.createElement('img');
        image.src = photoUrl;
        image.alt = `${vehicle.brand} ${vehicle.model}`;
        card.append(image);
      }
      const text = document.createElement('span');
      const name = document.createElement('b');
      name.textContent = `${vehicle.brand} ${vehicle.model}`;
      const spec = document.createElement('small');
      spec.textContent = `${vehicle.version ? `${vehicle.version} · ` : ''}${vehicle.year}/${vehicle.modelYear} · ${Number(vehicle.mileage).toLocaleString('pt-BR')} km`;
      const price = document.createElement('b');
      price.textContent = (Number(vehicle.price) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
      text.append(name, spec, price);
      card.append(text);
      item.append(card);
    });
    log.append(item);
    log.scrollTop = log.scrollHeight;
  };
  const request = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${endpoint}/${path}`, { ...options, headers, cache: 'no-store' });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(result?.message || 'O chat está temporariamente indisponível.');
      error.status = response.status;
      throw error;
    }
    return result;
  };
  const start = async () => {
    busy = true;
    setError('');
    log.replaceChildren();
    try {
      if (token) {
        try {
          const history = await request('messages');
          chatStatus = history.status;
          history.messages.forEach(message => renderMessage(message));
          busy = false;
          return;
        } catch (error) {
          if (error.status !== 401 && error.status !== 404) throw error;
          localStorage.removeItem(key);
          token = null;
          pendingMessage = null;
        }
      }
      const session = await request('sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      token = session.sessionToken;
      chatStatus = session.status;
      localStorage.setItem(key, token);
      renderMessage({ author: 'SYSTEM', content: session.welcomeMessage });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível iniciar o atendimento.');
    } finally {
      busy = false;
      input.disabled = chatStatus !== 'ACTIVE';
    }
  };

  button.addEventListener('click', () => {
    const isOpen = panel.dataset.open === 'true';
    panel.dataset.open = String(!isOpen);
    button.setAttribute('aria-expanded', String(!isOpen));
    if (!isOpen && !log.childElementCount) void start();
  });
  close.addEventListener('click', () => {
    panel.dataset.open = 'false';
    button.setAttribute('aria-expanded', 'false');
  });
  const sendMessage = async (content, id, renderClientMessage) => {
    if (busy || !token || chatStatus !== 'ACTIVE') return;
    busy = true;
    setError('');
    if (renderClientMessage) renderMessage({ author: 'CLIENT', content });
    input.value = '';
    try {
      const result = await request('messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientMessageId: id, content }),
      });
      chatStatus = result.status;
      pendingMessage = null;
      renderMessage({ author: 'AGENT', content: result.reply, vehicles: result.vehicles });
      setError('');
    } catch (error) {
      pendingMessage = { id, content };
      input.value = content;
      setError(error instanceof Error ? error.message : 'Não foi possível enviar a mensagem.');
    } finally {
      busy = false;
      input.disabled = chatStatus !== 'ACTIVE';
    }
  };
  retryButton.addEventListener('click', () => {
    if (pendingMessage) void sendMessage(pendingMessage.content, pendingMessage.id, false);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || busy || !token || chatStatus !== 'ACTIVE') return;
    const isRetry = pendingMessage?.content === content;
    const id = isRetry ? pendingMessage.id : crypto.randomUUID();
    void sendMessage(content, id, !isRetry);
  });
  remove.addEventListener('click', async () => {
    if (!token || !window.confirm('Excluir permanentemente o histórico deste atendimento?')) return;
    try {
      await request('sessions', { method: 'DELETE' });
      localStorage.removeItem(key);
      token = null;
      chatStatus = 'ACTIVE';
      log.replaceChildren();
      panel.dataset.open = 'false';
      button.setAttribute('aria-expanded', 'false');
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Não foi possível excluir o histórico.');
    }
  });
})();
