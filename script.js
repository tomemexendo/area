const SUPABASE_URL = "https://pxpojetrshxvtaznkxkj.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4cG9qZXRyc2h4dnRhem5reGtqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1ODgxMDYsImV4cCI6MjA5MzE2NDEwNn0.ClFcL_dtAvdBQdrqZUlDi2CnhGEH_wbATrmxjJhpYYs";

let navigationHistory = [];
let currentScreen = "homeScreen";
let currentUser = null;
let clinicaAtual = null;
let deferredPrompt = null;
let notificacoesAtivasCache = [];

const DEGRAUS_ESCADA = [
  { nivel: 1, nome: "Degrau 1 — Começando", tituloHome: "Começando a Subir", medalha: "🥉", desc: "Foco total em construir o ritmo base da semana." },
  { nivel: 2, nome: "Degrau 2 — No Ritmo", tituloHome: "Entrando no Ritmo", medalha: "🔥", desc: "Você já venceu a inércia inicial. Mantenha a constância!" },
  { nivel: 3, nome: "Degrau 3 — Consistente", tituloHome: "Consistência Ativa", medalha: "⚡", desc: "Metade da escada! Seu corpo já responde aos novos hábitos." },
  { nivel: 4, nome: "Degrau 4 — Imparável", tituloHome: "Ritmo Imparável", medalha: "🚀", desc: "Disciplina acima da média. Continue firme!" },
  { nivel: 5, nome: "Degrau 5 — Elite TMM", tituloHome: "Nível Elite", medalha: "💎", desc: "Quase no topo! Você domina sua rotina na prática." },
  { nivel: 6, nome: "Degrau 6 — Topo da Constância", tituloHome: "Topo da Constância", medalha: "👑", desc: "Nível máximo atingido! Você transformou hábito em estilo de vida." }
];

let escadaState = {
  nivel_atual: 1,
  dias_validos_ciclo: 0,
  treinos_semana_1: 0,
  treinos_semana_2: 0,
  ultimo_checkin: null,
  historico_checkins: []
};

/* ---------- HELPER FETCH SUPABASE ---------- */
async function sbFetch(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Erro HTTP ${res.status}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/* ---------- INSTALAÇÃO DO APP (PWA) ---------- */
function isStandalonePWA() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

function atualizarVisibilidadeBotaoInstalar() {
  const btn = document.getElementById("btnInstalarApp");
  if (!btn) return;
  if (isStandalonePWA()) {
    btn.classList.remove("visible");
    return;
  }
  if (currentScreen === "loginScreen" || currentScreen === "homeScreen") {
    btn.classList.add("visible");
  } else {
    btn.classList.remove("visible");
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  atualizarVisibilidadeBotaoInstalar();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = null;
  const btn = document.getElementById("btnInstalarApp");
  if (btn) btn.classList.remove("visible");
});

function instalarAppPWA() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.finally(() => {
      deferredPrompt = null;
    });
    return;
  }

  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const nomeApp = clinicaAtual?.nome || "Tô Me Mexendo";
  if (isIOS) {
    alert(`Para instalar o ${nomeApp} no iPhone:\n\n1. Toque no ícone Compartilhar (quadrado com seta para cima) na barra do Safari\n2. Role para baixo e toque em "Adicionar à Tela de Início"`);
  } else {
    alert(`Para instalar o ${nomeApp} no celular:\n\n1. Toque nos 3 pontinhos (⋮) no canto superior do navegador\n2. Toque em "Instalar aplicativo" ou "Adicionar à tela inicial"`);
  }
}

/* ---------- WHITE-LABEL: TEMA, LOGO E PERMISSÕES DA CLÍNICA / PARCEIRO ---------- */
const CACHE_CLINICA_VISUAL_KEY = "tmm_clinica_visual_cache_v1";

function salvarCacheVisualClinica(clinica) {
  try {
    if (!clinica) {
      localStorage.removeItem(CACHE_CLINICA_VISUAL_KEY);
      return;
    }
    localStorage.setItem(CACHE_CLINICA_VISUAL_KEY, JSON.stringify({
      nome: clinica.nome || "",
      codigo_parceiro: clinica.codigo_parceiro || "",
      cor_primaria: clinica.cor_primaria || "#ff1493",
      cor_destaque: clinica.cor_destaque || "#39ff14",
      logo_url: clinica.logo_url || "",
      whatsapp_suporte: clinica.whatsapp_suporte || "",
      whatsapp_mensagem: clinica.whatsapp_mensagem || "",
      libera_dieta: clinica.libera_dieta !== false,
      libera_treino: clinica.libera_treino !== false,
      libera_treino_casa: clinica.libera_treino_casa !== false,
      libera_treino_academia: clinica.libera_treino_academia !== false,
      libera_rotina: clinica.libera_rotina !== false,
      libera_extras: clinica.libera_extras !== false,
      libera_escada: clinica.libera_escada !== false,
      libera_biblioteca_extras: clinica.libera_biblioteca_extras !== false,
      libera_aulas_extras: clinica.libera_aulas_extras !== false,
      libera_grupo_interacao: clinica.libera_grupo_interacao !== false,
      libera_grupo_avisos: clinica.libera_grupo_avisos !== false,
      libera_desafio: clinica.libera_desafio !== false,
      libera_registre_pontos: clinica.libera_registre_pontos !== false,
      modulo_peso_semanal: Boolean(clinica.modulo_peso_semanal)
    }));
  } catch (e) {}
}

function carregarCacheVisualClinica() {
  try {
    const raw = localStorage.getItem(CACHE_CLINICA_VISUAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function hexParaRgb(hex) {
  const clean = (hex || "").replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return null;
}

function injetarTemaCoresClinica(p, d) {
  const pRgb = hexParaRgb(p) || "255, 20, 147";
  const dRgb = hexParaRgb(d) || "57, 255, 20";

  let styleTag = document.getElementById("temaClinicaOverride");
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = "temaClinicaOverride";
    document.head.appendChild(styleTag);
  }

  styleTag.textContent = `
    :root {
      --cor-primaria: ${p} !important;
      --cor-destaque: ${d} !important;
      --cor-primaria-rgb: ${pRgb} !important;
      --cor-destaque-rgb: ${dRgb} !important;
    }

    .login-card button,
    .btn-salvar-escada,
    .rotina-form button,
    .btn-modal-whats {
      background: ${p} !important;
      color: #ffffff !important;
      box-shadow: 0 4px 16px rgba(${pRgb}, 0.35) !important;
    }

    .login-card input:focus,
    .rotina-form input:focus,
    .rotina-form select:focus {
      border-color: ${p} !important;
      box-shadow: 0 0 0 2px rgba(${pRgb}, 0.25) !important;
    }

    .big-btn {
      border-color: rgba(${pRgb}, 0.45) !important;
    }
    .big-btn:hover,
    .big-btn:active {
      border-color: ${p} !important;
      box-shadow: 0 0 16px rgba(${pRgb}, 0.35) !important;
    }

    .sec-btn {
      border-color: rgba(${dRgb}, 0.35) !important;
    }
    .sec-btn:hover,
    .sec-btn:active {
      border-color: ${d} !important;
    }

    .escada-home-card {
      border-color: rgba(${pRgb}, 0.5) !important;
      background: linear-gradient(135deg, rgba(${pRgb}, 0.14), rgba(14, 31, 51, 0.96)) !important;
    }

    .escada-badge-pill,
    .escada-nivel-tag,
    .escada-home-cta,
    .parceiro-modo-pill {
      color: ${d} !important;
    }
    .escada-badge-pill {
      background: rgba(${dRgb}, 0.14) !important;
      border: 1px solid rgba(${dRgb}, 0.32) !important;
    }

    .escada-progress-fill {
      background: linear-gradient(90deg, ${p}, ${d}) !important;
    }

    .step-node.active,
    .step-node.done {
      background: ${p} !important;
      border-color: ${d} !important;
      color: #ffffff !important;
    }

    .tab-btn.active,
    .tabs button.active {
      background: ${p} !important;
      border-color: ${p} !important;
      color: #ffffff !important;
    }

    .card-btn {
      border-left: 3px solid ${p} !important;
    }
    .card-btn:hover {
      border-color: ${d} !important;
    }

    .checkin-pill input:checked + span,
    .checkin-pill:has(input:checked) {
      border-color: ${d} !important;
      background: rgba(${dRgb}, 0.12) !important;
    }

    .notif-badge {
      background: ${p} !important;
    }

    .push-banner {
      border-color: rgba(${dRgb}, 0.4) !important;
    }
    .push-banner button {
      background: ${d} !important;
      color: #081421 !important;
    }

    .login-clinica-badge {
      border-color: rgba(${dRgb}, 0.45) !important;
      color: ${d} !important;
      background: rgba(${dRgb}, 0.12) !important;
    }
  `;
}

function aplicarVisualClinica(clinica) {
  const root = document.documentElement;
  const p = clinica?.cor_primaria || "#ff1493";
  const d = clinica?.cor_destaque || "#39ff14";

  root.style.setProperty("--cor-primaria", p);
  root.style.setProperty("--cor-destaque", d);
  injetarTemaCoresClinica(p, d);

  const logoSrc = (clinica?.logo_url && clinica.logo_url.trim()) ? clinica.logo_url.trim() : "logo.png";
  const loginImg = document.getElementById("loginLogoImg");
  const headerImg = document.getElementById("headerLogoImg");
  if (loginImg) {
    loginImg.src = logoSrc;
    loginImg.onerror = () => { loginImg.src = "logo.png"; };
  }
  if (headerImg) {
    headerImg.src = logoSrc;
    headerImg.onerror = () => { headerImg.src = "logo.png"; };
  }

  const badge = document.getElementById("loginClinicaBadge");
  const loginTitulo = document.getElementById("loginTitulo");
  const menuTitulo = document.getElementById("menuTituloApp");
  const btnQueroAcesso = document.getElementById("loginBtnQueroAcesso");

  if (clinica) {
    document.title = clinica.nome || "Tô Me Mexendo";
    if (badge) {
      badge.style.display = "inline-block";
      badge.innerText = `🏥 ${clinica.nome}`;
    }
    if (loginTitulo) loginTitulo.innerText = `Acesso — ${clinica.nome}`;
    if (menuTitulo) menuTitulo.innerText = clinica.nome;
    if (btnQueroAcesso) btnQueroAcesso.style.display = "none";
  } else {
    document.title = "Tô Me Mexendo";
    if (badge) badge.style.display = "none";
    if (loginTitulo) loginTitulo.innerText = "Área do Aluno";
    if (menuTitulo) menuTitulo.innerText = "Menu";
    if (btnQueroAcesso) btnQueroAcesso.style.display = "inline-block";
  }
}

function getWhatsAppSuporteUrl(textoPadrao) {
  const num = (clinicaAtual?.whatsapp_suporte || "5511942829387").replace(/\D/g, "");
  const msg = clinicaAtual?.whatsapp_mensagem || textoPadrao || "Oi! Preciso de suporte no app.";
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
}

function abrirSuporteWhatsApp() {
  window.open(getWhatsAppSuporteUrl("Oi! Preciso de suporte no app."), "_blank");
}

function moduloPermitido(flagName) {
  if (!clinicaAtual) return true;
  return clinicaAtual[flagName] !== false;
}

function aplicarPermissoesClinica() {
  const c = clinicaAtual;

  const setVis = (id, visivel, displayMode = "") => {
    const el = document.getElementById(id);
    if (el) el.style.display = visivel ? displayMode : "none";
  };

  const liberaDieta = !c || c.libera_dieta !== false;
  const liberaTreino = !c || c.libera_treino !== false;
  const liberaCasa = liberaTreino && (!c || c.libera_treino_casa !== false);
  const liberaAcad = liberaTreino && (!c || c.libera_treino_academia !== false);
  const liberaRotina = !c || c.libera_rotina !== false;
  const liberaExtras = !c || c.libera_extras !== false;
  const liberaEscada = !c || c.libera_escada !== false;
  const liberaBibExtras = liberaExtras && (!c || c.libera_biblioteca_extras !== false);
  const liberaAulasExtras = liberaExtras && (!c || c.libera_aulas_extras !== false);
  const liberaGrupoInt = !c || c.libera_grupo_interacao !== false;
  const liberaGrupoAv = !c || c.libera_grupo_avisos !== false;
  const liberaDesafio = !c || c.libera_desafio !== false;
  const liberaPontos = !c || c.libera_registre_pontos !== false;
  const liberaPeso = Boolean(c && c.modulo_peso_semanal);

  setVis("btnHomeDieta", liberaDieta);
  setVis("menuBtnDieta", liberaDieta, "block");

  setVis("btnHomeTreino", liberaTreino);
  setVis("menuBtnTreino", liberaTreino, "block");
  setVis("btnTreinoCasaCard", liberaCasa);
  setVis("btnTreinoAcademiaCard", liberaAcad);

  setVis("btnHomeRotina", liberaRotina);
  setVis("menuBtnRotina", liberaRotina, "block");

  setVis("btnHomeExtras", liberaExtras);
  setVis("menuBtnExtras", liberaExtras, "block");
  setVis("btnExtrasBiblioteca", liberaBibExtras);
  setVis("btnAulasExtras", liberaAulasExtras);

  setVis("cardHomeEscada", liberaEscada);
  setVis("menuBtnEscada", liberaEscada, "block");

  setVis("grupoInteracao", liberaGrupoInt);
  setVis("grupoAvisos", liberaGrupoAv);
  setVis("btnDesafio14", liberaDesafio);
  setVis("menuBtnDesafio", liberaDesafio, "block");
  setVis("registrePontos", liberaPontos);

  setVis("cardHomePeso", liberaPeso);
  setVis("menuBtnPeso", liberaPeso, "block");

  /* Banner informativo sutil para planos segmentados (Nutricionista ou Academia) */
  const bannerSeg = document.getElementById("bannerParceiroInfo");
  if (bannerSeg) {
    if (c && !liberaDieta && liberaTreino) {
      bannerSeg.style.display = "inline-block";
      bannerSeg.innerText = "💪 Programa de Treinos & Constância";
    } else if (c && liberaDieta && !liberaTreino) {
      bannerSeg.style.display = "inline-block";
      bannerSeg.innerText = "🥗 Programa Alimentar & Constância";
    } else {
      bannerSeg.style.display = "none";
    }
  }

  /* Adaptação da Escada da Constância quando só Treino ou só Dieta */
  const escadaRefBox = document.getElementById("escadaRefeicoesBox");
  const escadaTreinoBox = document.getElementById("escadaTreinoBox");
  const escadaRegraTxt = document.getElementById("escadaRegraHoje");
  if (escadaRefBox) escadaRefBox.style.display = liberaDieta ? "" : "none";
  if (escadaTreinoBox) escadaTreinoBox.style.display = liberaTreino ? "" : "none";
  if (escadaRegraTxt) {
    if (!liberaDieta && liberaTreino) {
      escadaRegraTxt.innerHTML = `Para validar seu dia: marque seu treino e mantenha a meta de <strong>3 treinos na semana</strong>.`;
    } else if (liberaDieta && !liberaTreino) {
      escadaRegraTxt.innerHTML = `Para validar o dia de hoje: faça pelo menos <strong>3 das 4 refeições</strong> do seu plano.`;
    } else {
      escadaRegraTxt.innerHTML = `Para validar o dia de hoje: faça pelo menos <strong>3 das 4 refeições</strong> e mantenha <strong>3 treinos na semana</strong>.`;
    }
  }

  /* Adaptação da Rotina na Prática quando só Treino ou só Dieta */
  const blocoAlim = document.getElementById("blocoRotinaAlimentar");
  const blocoHidSolo = document.getElementById("blocoRotinaHidratacaoSolo");
  const blocoTreino = document.getElementById("blocoRotinaTreino");
  const rotinaSub = document.getElementById("rotinaSubtitulo");
  const textoPratica = document.getElementById("textoRotinaPratica");

  if (blocoAlim) blocoAlim.style.display = liberaDieta ? "block" : "none";
  if (blocoHidSolo) blocoHidSolo.style.display = (!liberaDieta && liberaTreino) ? "block" : "none";
  if (blocoTreino) blocoTreino.style.display = liberaTreino ? "block" : "none";

  if (rotinaSub && textoPratica) {
    if (!liberaDieta && liberaTreino) {
      rotinaSub.innerText = "Organize seus horários, sua hidratação e seus 3 treinos da semana";
      textoPratica.innerHTML = `
        • Siga o plano alimentar passado pela sua nutricionista<br>
        • Garanta pelo menos 3 treinos na semana<br>
        • Beba sua meta de água ao longo do dia<br>
        • Não precisa ser perfeito, precisa ser constante
      `;
    } else if (liberaDieta && !liberaTreino) {
      rotinaSub.innerText = "Descubra seus horários de refeições, calorias e meta de água";
      textoPratica.innerHTML = `
        • Siga os horários como guia, não como prisão<br>
        • Mantenha os treinos prescritos pela sua academia<br>
        • Beba sua meta de água ao longo do dia<br>
        • Não precisa ser perfeito, precisa ser constante
      `;
    } else {
      rotinaSub.innerText = "Descubra seus horários, sua meta e como organizar seu dia";
      textoPratica.innerHTML = `
        • Siga os horários como guia, não como prisão<br>
        • Faça pelo menos 3 treinos na semana<br>
        • Beba sua meta de água ao longo do dia<br>
        • Não precisa ser perfeito, precisa ser constante
      `;
    }
  }

  /* Ajuste simétrico do grid de botões da Home */
  const mainGrid = document.getElementById("homeMainButtons");
  if (mainGrid) {
    const botoesVisiveis = [liberaRotina, liberaDieta, liberaTreino, liberaExtras].filter(Boolean).length;
    mainGrid.classList.toggle("single-col", botoesVisiveis <= 2);
  }
}

async function carregarDadosClinicaPorCodigo(codigo) {
  if (!codigo) return null;
  const cod = String(codigo).trim().toUpperCase();
  const res = await sbFetch(`clinicas?codigo_parceiro=eq.${encodeURIComponent(cod)}&select=*&limit=1`);
  return res && res.length > 0 ? res[0] : null;
}

/* ---------- CONVITES & IDENTIFICAÇÃO DE CLÍNICA NA URL ---------- */
function capturarParametrosUrl() {
  const params = new URLSearchParams(window.location.search);
  let alterouUrl = false;

  const convite = params.get("convite");
  if (convite && convite.toLowerCase() === "vip30") {
    localStorage.setItem("tmm_convite_vip30", "true");
    params.delete("convite");
    alterouUrl = true;
  }

  const clinicaParam = params.get("clinica") || params.get("parceiro");
  if (clinicaParam) {
    const cod = clinicaParam.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (cod) {
      localStorage.setItem("tmm_clinica_codigo", cod);
    }
    params.delete("clinica");
    params.delete("parceiro");
    alterouUrl = true;
  }

  if (alterouUrl) {
    const novaQuery = params.toString();
    const novaUrl = window.location.pathname + (novaQuery ? `?${novaQuery}` : "") + window.location.hash;
    window.history.replaceState({}, document.title, novaUrl);
  }
}

function temConviteAtivo() {
  return localStorage.getItem("tmm_convite_vip30") === "true";
}

function getCodigoClinicaPendente() {
  return localStorage.getItem("tmm_clinica_codigo") || "";
}

/* ---------- VERIFICAÇÃO DE PLANO / TESTE / BLOQUEIO ---------- */
function isUsuarioTesteAtivo(user = currentUser) {
  if (!user) return false;
  if (user.status !== "teste") return false;
  if (!user.data_expiracao) return true;
  return new Date() <= new Date(user.data_expiracao);
}

function atualizarBloqueiosVipUI() {
  const bloquearVip = isUsuarioTesteAtivo();

  const badgeDesafio = document.getElementById("badgeLockDesafio");
  const tagMenuDesafio = document.getElementById("tagLockMenuDesafio");
  const badgeAulas = document.getElementById("badgeLockAulas");
  const btnDesafio = document.getElementById("btnDesafio14");
  const btnAulas = document.getElementById("btnAulasExtras");

  if (badgeDesafio) badgeDesafio.style.display = bloquearVip ? "inline-block" : "none";
  if (tagMenuDesafio) tagMenuDesafio.style.display = bloquearVip ? "inline-block" : "none";
  if (badgeAulas) badgeAulas.style.display = bloquearVip ? "inline-block" : "none";

  if (btnDesafio) btnDesafio.classList.toggle("vip-locked-btn", bloquearVip);
  if (btnAulas) btnAulas.classList.toggle("vip-locked-btn", bloquearVip);
}

function abrirModalVipLock(titulo, texto) {
  const modal = document.getElementById("modalVipLockOverlay");
  const titEl = document.getElementById("modalVipLockTitulo");
  const txtEl = document.getElementById("modalVipLockTexto");
  const btnWhats = document.getElementById("modalVipLockBtnWhats");
  if (!modal) return;

  if (titEl) titEl.innerText = titulo;
  if (txtEl) txtEl.innerText = texto;
  if (btnWhats) {
    btnWhats.href = getWhatsAppSuporteUrl("Oi! Estou no teste grátis e quero ativar meu plano completo!");
  }
  modal.style.display = "flex";
}

function fecharModalVipLock() {
  const modal = document.getElementById("modalVipLockOverlay");
  if (modal) modal.style.display = "none";
}

function abrirDesafio14Dias() {
  if (!moduloPermitido("libera_desafio")) return;
  closeMenu();
  if (isUsuarioTesteAtivo()) {
    abrirModalVipLock(
      "🏆 Desafio 14 Dias exclusivo para Alunos Ativos",
      "O Desafio 14 Dias com acompanhamento e premiação é liberado assim que você ativa seu plano completo!"
    );
    return;
  }
  const url = document.getElementById("btnDesafio14")?.dataset?.url;
  if (url) {
    window.open(url, "_blank");
  } else {
    alert("Link do Desafio 14 Dias em breve!");
  }
}

function abrirAulasExtras() {
  if (!moduloPermitido("libera_aulas_extras")) return;
  if (isUsuarioTesteAtivo()) {
    abrirModalVipLock(
      "💃 Aulas Extras exclusivas para Alunos Ativos",
      "As aulas completas de Treino, FitDance, Mobilidade e Pilates são liberadas no Plano Completo!"
    );
    return;
  }
  navigate("aulasExtrasSection");
  carregarAulasExtras();
}

function avaliarStatusAcesso(user) {
  const agora = new Date();
  const status = user.status || "ativo";
  const exp = user.data_expiracao ? new Date(user.data_expiracao) : null;
  const isClinica = Boolean(user.origem_clinica);

  if (status === "bloqueado") {
    return {
      permitido: false,
      tipo: "bloqueado",
      badge: "🔒 Acesso Bloqueado",
      titulo: "Seu acesso está bloqueado",
      texto: isClinica
        ? `Seu acesso vinculado a ${clinicaAtual?.nome || user.origem_clinica} foi pausado ou encerrado. Fale com o suporte para renovar.`
        : "Seu acesso ao aplicativo está temporariamente bloqueado. Fale no WhatsApp para reativar.",
      pill: ""
    };
  }

  if (status === "teste") {
    if (exp && agora > exp) {
      return {
        permitido: false,
        tipo: "teste_expirado",
        badge: "⏳ Teste Finalizado",
        titulo: "Seus 30 dias grátis terminaram!",
        texto: "Que bom ter você com a gente! Para continuar usando sua dieta, treinos e a Escada da Constância, ative seu plano completo.",
        pill: ""
      };
    }

    const diasRestantes = exp ? Math.max(1, Math.ceil((exp - agora) / 86400000)) : 30;
    return {
      permitido: true,
      tipo: "teste_ativo",
      diasRestantes,
      badge: "🎁 Teste Grátis 30 Dias",
      titulo: `Você tem ${diasRestantes} ${diasRestantes === 1 ? "dia restante" : "dias restantes"}!`,
      texto: "Aproveite seu acesso gratuito! Se quiser ativar o acompanhamento completo com Desafio 14 Dias e Aulas Extras, clique abaixo.",
      pill: `🎁 Teste grátis • ${diasRestantes}d restantes`
    };
  }

  if (exp && agora > exp) {
    return {
      permitido: false,
      tipo: "plano_vencido",
      badge: "📅 Plano Vencido",
      titulo: "Seu período de acesso encerrou",
      texto: isClinica
        ? `Seu período de acesso pelo parceiro ${clinicaAtual?.nome || user.origem_clinica} encerrou. Clique abaixo para renovar seu acesso!`
        : "Seu plano chegou ao fim do período contratado. Clique abaixo para renovar e continuar evoluindo!",
      pill: ""
    };
  }

  if (exp) {
    const diasRestantes = Math.max(1, Math.ceil((exp - agora) / 86400000));
    const prefixo = isClinica ? `🏥 ${clinicaAtual?.nome || user.origem_clinica}` : "💎 Plano ativo";
    return {
      permitido: true,
      tipo: "plano_ativo",
      pill: `${prefixo} • ${diasRestantes}d restantes`
    };
  }

  return {
    permitido: true,
    tipo: "plano_ativo",
    pill: isClinica ? `🏥 ${clinicaAtual?.nome || user.origem_clinica}` : ""
  };
}

function mostrarModalPlano(info, user) {
  const overlay = document.getElementById("modalPlanoOverlay");
  const badge = document.getElementById("modalPlanoBadge");
  const titulo = document.getElementById("modalPlanoTitulo");
  const texto = document.getElementById("modalPlanoTexto");
  const btnWhats = document.getElementById("modalPlanoBtnWhats");
  const btnContinuar = document.getElementById("modalPlanoBtnContinuar");

  badge.innerText = info.badge;
  titulo.innerText = info.titulo;
  texto.innerText = info.texto;

  const textoZap = info.permitido
    ? `Oi! Sou ${user.name} (${user.phone}), estou no teste grátis e quero ativar meu plano completo!`
    : `Oi! Sou ${user.name} (${user.phone}) e quero renovar meu acesso no aplicativo!`;
  btnWhats.href = getWhatsAppSuporteUrl(textoZap);

  if (info.permitido) {
    badge.className = "modal-plano-badge teste";
    btnContinuar.style.display = "block";
    btnWhats.innerText = "💎 Quero ativar plano completo";
  } else {
    badge.className = "modal-plano-badge bloqueado";
    btnContinuar.style.display = "none";
    btnWhats.innerText = "💬 Renovar meu acesso agora";
  }

  overlay.style.display = "flex";
}

function fecharModalPlano() {
  document.getElementById("modalPlanoOverlay").style.display = "none";
}

/* ---------- INICIALIZAÇÃO ---------- */
window.addEventListener("DOMContentLoaded", async () => {
  capturarParametrosUrl();

  const cacheVisual = carregarCacheVisualClinica();
  if (cacheVisual) {
    clinicaAtual = cacheVisual;
    aplicarVisualClinica(cacheVisual);
  }

  const savedUser = localStorage.getItem("user");

  if (!savedUser) {
    const codPendente = getCodigoClinicaPendente();
    if (codPendente) {
      const cli = await carregarDadosClinicaPorCodigo(codPendente);
      if (cli && cli.ativa) {
        clinicaAtual = cli;
        salvarCacheVisualClinica(cli);
        aplicarVisualClinica(cli);
      } else {
        clinicaAtual = null;
        salvarCacheVisualClinica(null);
        aplicarVisualClinica(null);
      }
    } else if (cacheVisual) {
      clinicaAtual = null;
      salvarCacheVisualClinica(null);
      aplicarVisualClinica(null);
    }
  }

  if (temConviteAtivo() && !clinicaAtual) {
    const aviso = document.getElementById("loginAvisoConvite");
    if (aviso) aviso.style.display = "block";
  }

  if (savedUser) {
    try {
      const parsed = JSON.parse(savedUser);
      const refreshed = await sbFetch(
        `users?id=eq.${encodeURIComponent(parsed.id)}&select=*`
      );
      if (refreshed && refreshed.length > 0) {
        currentUser = refreshed[0];
        localStorage.setItem("user", JSON.stringify(currentUser));
      } else {
        currentUser = parsed;
      }

      if (currentUser.origem_clinica) {
        const cli = await carregarDadosClinicaPorCodigo(currentUser.origem_clinica);
        clinicaAtual = cli;
        salvarCacheVisualClinica(cli);
        aplicarVisualClinica(cli);
      } else {
        clinicaAtual = null;
        salvarCacheVisualClinica(null);
        aplicarVisualClinica(null);
      }

      const avaliacao = avaliarStatusAcesso(currentUser);
      if (!avaliacao.permitido) {
        showScreen("loginScreen", false);
        mostrarModalPlano(avaliacao, currentUser);
        return;
      }

      showApp(avaliacao);
      logAccess(currentUser);
      return;
    } catch (e) {
      console.error("Erro ao restaurar sessão:", e);
      localStorage.removeItem("user");
    }
  }

  showScreen("loginScreen", false);
});

/* ---------- TELAS & NAVEGAÇÃO ---------- */
function showScreen(screenId, addHistory = true) {
  const bloqueiosPorTela = {
    dietaSection: "libera_dieta",
    planoSection: "libera_dieta",
    cardapioSection: "libera_dieta",
    substituicoesSection: "libera_dieta",
    checklistSection: "libera_dieta",
    treinoSection: "libera_treino",
    treinoCasaSection: "libera_treino_casa",
    treinoAcademiaSection: "libera_treino_academia",
    rotinaSection: "libera_rotina",
    extrasSection: "libera_extras",
    bibliotecaExtrasSection: "libera_biblioteca_extras",
    aulasExtrasSection: "libera_aulas_extras",
    escadaSection: "libera_escada"
  };

  if (screenId === "pesoSection" && (!clinicaAtual || !clinicaAtual.modulo_peso_semanal)) {
    return;
  }

  const flagExigida = bloqueiosPorTela[screenId];
  if (flagExigida && !moduloPermitido(flagExigida)) {
    return;
  }

  if (screenId === "aulasExtrasSection" && isUsuarioTesteAtivo()) {
    abrirModalVipLock(
      "💃 Aulas Extras exclusivas para Alunos Ativos",
      "As aulas completas de Treino, FitDance, Mobilidade e Pilates são liberadas no Plano Completo!"
    );
    return;
  }

  if (addHistory && currentScreen && currentScreen !== screenId) {
    navigationHistory.push(currentScreen);
  }

  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const target = document.getElementById(screenId);
  if (target) target.classList.add("active");

  currentScreen = screenId;

  const header = document.getElementById("appHeader");
  const backBtn = document.getElementById("backBtn");

  if (screenId === "loginScreen") {
    header.style.display = "none";
  } else {
    header.style.display = "flex";
    backBtn.style.visibility = screenId === "homeScreen" ? "hidden" : "visible";
  }

  atualizarVisibilidadeBotaoInstalar();
  window.scrollTo(0, 0);
}

function navigate(screenId) {
  closeMenu();
  showScreen(screenId, true);
  if (screenId === "escadaSection") renderEscadaUI();
  if (screenId === "pesoSection") carregarHistoricoPeso();
}

function goBack() {
  if (navigationHistory.length > 0) {
    const prev = navigationHistory.pop();
    showScreen(prev, false);
    if (prev === "escadaSection") renderEscadaUI();
  } else {
    showScreen("homeScreen", false);
  }
}

/* ---------- MENU LATERAL ---------- */
function openMenu() {
  document.getElementById("sideMenu").classList.add("open");
}

function closeMenu() {
  document.getElementById("sideMenu").classList.remove("open");
}

/* ---------- LOGIN ---------- */
async function login() {
  const rawName = document.getElementById("loginName").value.trim();
  const firstName = rawName.split(/\s+/)[0] || "";
  const phone = document.getElementById("loginPhone").value.replace(/\D/g, "");
  const errorEl = document.getElementById("loginError");
  const btn = document.getElementById("loginBtn");

  errorEl.innerText = "";

  if (!firstName || phone.length !== 4) {
    errorEl.innerText = "Digite seu primeiro nome e os 4 últimos dígitos do WhatsApp.";
    return;
  }

  btn.disabled = true;
  btn.innerText = "Entrando...";

  try {
    const users = await sbFetch(
      `users?phone=eq.${encodeURIComponent(phone)}&select=*`
    );

    const normalize = (str) =>
      str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    let matched = (users || []).find((u) => {
      const dbFirst = normalize((u.name || "").trim().split(/\s+/)[0] || "");
      return dbFirst === normalize(firstName);
    });

    if (!matched) {
      const codClinica = getCodigoClinicaPendente();
      if (codClinica) {
        const clinica = await carregarDadosClinicaPorCodigo(codClinica);
        if (!clinica) {
          errorEl.innerText = "Código de parceiro inválido ou não encontrado.";
          return;
        }
        if (!clinica.ativa) {
          errorEl.innerText = `O cadastro pela ${clinica.nome} está pausado no momento.`;
          return;
        }
        if (clinica.modelo_plano === "lote" && (clinica.creditos_disponiveis || 0) <= 0) {
          errorEl.innerText = `As vagas deste lote da ${clinica.nome} já foram preenchidas. Fale com o suporte.`;
          return;
        }

        const diasAcesso = clinica.dias_acesso_paciente || 30;
        const expiraEm = new Date();
        expiraEm.setDate(expiraEm.getDate() + diasAcesso);
        expiraEm.setHours(23, 59, 59, 999);

        const nomeFormatado = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
        const criados = await sbFetch("users", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            name: nomeFormatado,
            phone: phone,
            status: "ativo",
            data_expiracao: expiraEm.toISOString(),
            origem_clinica: clinica.codigo_parceiro.toUpperCase()
          })
        });

        if (criados && criados.length > 0) {
          matched = criados[0];
          if (clinica.modelo_plano === "lote") {
            const novasVagas = Math.max(0, (clinica.creditos_disponiveis || 1) - 1);
            await sbFetch(`clinicas?id=eq.${clinica.id}`, {
              method: "PATCH",
              body: JSON.stringify({ creditos_disponiveis: novasVagas })
            });
          }
          localStorage.removeItem("tmm_clinica_codigo");
        }
      }
    }

    if (!matched && temConviteAtivo()) {
      const expiraEm = new Date();
      expiraEm.setDate(expiraEm.getDate() + 30);
      const nomeFormatado = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();

      const criados = await sbFetch("users", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          name: nomeFormatado,
          phone: phone,
          status: "teste",
          data_expiracao: expiraEm.toISOString()
        })
      });

      if (criados && criados.length > 0) {
        matched = criados[0];
        localStorage.removeItem("tmm_convite_vip30");
      }
    }

    if (!matched) {
      errorEl.innerText = "Nome ou dígitos não encontrados. Verifique e tente novamente.";
      return;
    }

    if (matched.origem_clinica) {
      const cli = await carregarDadosClinicaPorCodigo(matched.origem_clinica);
      clinicaAtual = cli;
      salvarCacheVisualClinica(cli);
      aplicarVisualClinica(cli);
    } else {
      clinicaAtual = null;
      salvarCacheVisualClinica(null);
      aplicarVisualClinica(null);
    }

    const avaliacao = avaliarStatusAcesso(matched);
    if (!avaliacao.permitido) {
      mostrarModalPlano(avaliacao, matched);
      return;
    }

    currentUser = matched;
    localStorage.setItem("user", JSON.stringify(matched));
    showApp(avaliacao);
    logAccess(matched);

    if (avaliacao.tipo === "teste_ativo") {
      const hojeKey = `tmm_aviso_teste_${getDataLocalISO()}`;
      if (!localStorage.getItem(hojeKey)) {
        localStorage.setItem(hojeKey, "1");
        mostrarModalPlano(avaliacao, matched);
      }
    }
  } catch (err) {
    console.error("Erro no login:", err);
    errorEl.innerText = "Erro de conexão. Tente novamente.";
  } finally {
    btn.disabled = false;
    btn.innerText = "Entrar";
  }
}

function logout() {
  closeMenu();
  localStorage.removeItem("user");
  currentUser = null;
  clinicaAtual = null;
  salvarCacheVisualClinica(null);
  aplicarVisualClinica(null);
  navigationHistory = [];
  showScreen("loginScreen", false);
}

/* ---------- INICIALIZA APP LOGADO ---------- */
function showApp(avaliacao = null) {
  const firstName = (currentUser?.name || "Aluno").split(/\s+/)[0];
  document.getElementById("welcomeText").innerText = `Olá, ${firstName}! 👋`;

  aplicarVisualClinica(clinicaAtual);
  aplicarPermissoesClinica();

  const pill = document.getElementById("statusPlanoHome");
  if (pill) {
    if (avaliacao && avaliacao.pill) {
      pill.innerText = avaliacao.pill;
      pill.style.display = "inline-block";
    } else {
      pill.style.display = "none";
    }
  }

  atualizarBloqueiosVipUI();
  showScreen("homeScreen", false);
  loadLinks();
  verificarBannerPush();
  carregarEscada();
  carregarNotificacoesSite();
  if (clinicaAtual?.modulo_peso_semanal) {
    carregarHistoricoPeso();
  }
}

/* ---------- REGISTRO DE ACESSO ---------- */
async function logAccess(user) {
  try {
    await sbFetch("access_logs", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        user_name: user.name,
        user_phone: user.phone
      })
    });
  } catch (e) {
    console.warn("Falha ao registrar acesso:", e);
  }
}

/* ---------- LINKS DINÂMICOS (SUPA CONTENT) ---------- */
async function loadLinks() {
  try {
    const data = await sbFetch("content?select=*");
    if (!data) return;

    data.forEach((item) => {
      if (item.type === "grupo_interacao") {
        const el = document.getElementById("grupoInteracao");
        if (el) el.href = item.link;
      }
      if (item.type === "grupo_avisos") {
        const el = document.getElementById("grupoAvisos");
        if (el) el.href = item.link;
      }
      if (item.type === "desafio") {
        const el = document.getElementById("btnDesafio14");
        if (el) el.dataset.url = item.link;
      }
      if (item.type === "pontos") {
        const el = document.getElementById("registrePontos");
        if (el) el.href = item.link;
      }
    });
  } catch (e) {
    console.warn("Erro ao carregar links:", e);
  }
}

/* ---------- NOTIFICAÇÕES INTERNAS (SININHO) ---------- */
function getNotifStorageKey(prefixo) {
  return `tmm_${prefixo}_${currentUser?.id || "anon"}`;
}

function getListaLocalNotif(prefixo) {
  try {
    return JSON.parse(localStorage.getItem(getNotifStorageKey(prefixo)) || "[]");
  } catch (e) {
    return [];
  }
}

function salvarListaLocalNotif(prefixo, arr) {
  try {
    localStorage.setItem(getNotifStorageKey(prefixo), JSON.stringify([...new Set(arr)]));
  } catch (e) {}
}

function usuarioElegivelNotificacao(n, user) {
  if (!user || !n || n.ativa === false) return false;

  const agora = new Date();
  if (n.data_inicio && new Date(n.data_inicio) > agora) return false;
  if (n.data_fim && new Date(n.data_fim) < agora) return false;

  const uid = String(user.id || "").trim();
  const uphone = String(user.phone || "").replace(/\D/g, "");

  const idsExcluir = Array.isArray(n.usuarios_excluir) ? n.usuarios_excluir.map(String) : [];
  const telsExcluir = Array.isArray(n.telefones_excluir)
    ? n.telefones_excluir.map((t) => String(t).replace(/\D/g, ""))
    : [];

  if (idsExcluir.includes(uid)) return false;
  if (uphone && telsExcluir.some((t) => t && (t === uphone || uphone.endsWith(t) || t.endsWith(uphone)))) {
    return false;
  }

  const idsIncluir = Array.isArray(n.usuarios_incluir) ? n.usuarios_incluir.map(String) : [];
  const telsIncluir = Array.isArray(n.telefones_incluir)
    ? n.telefones_incluir.map((t) => String(t).replace(/\D/g, ""))
    : [];

  const temListaEspecifica = idsIncluir.length > 0 || telsIncluir.length > 0;
  const publico = (n.publico || "todos").toLowerCase();

  if (publico === "especificos" || temListaEspecifica) {
    const bateId = idsIncluir.includes(uid);
    const bateTel = uphone && telsIncluir.some((t) => t && (t === uphone || uphone.endsWith(t) || t.endsWith(uphone)));
    return Boolean(bateId || bateTel);
  }

  if (publico === "ativos") {
    return (user.status || "ativo") === "ativo";
  }
  if (publico === "teste") {
    return user.status === "teste";
  }

  return true;
}

async function carregarNotificacoesSite() {
  if (!currentUser) return;
  try {
    const lista = await sbFetch("notificacoes_site?ativa=eq.true&order=destaque.desc,created_at.desc");
    const ocultas = getListaLocalNotif("notif_ocultas");

    notificacoesAtivasCache = (lista || []).filter((n) => {
      if (ocultas.includes(String(n.id))) return false;
      return usuarioElegivelNotificacao(n, currentUser);
    });

    atualizarBadgeSininho();
  } catch (e) {
    console.warn("Aviso ao carregar notificações do sininho:", e);
  }
}

function atualizarBadgeSininho() {
  const badge = document.getElementById("notifBadge");
  if (!badge) return;

  const lidas = getListaLocalNotif("notif_lidas");
  const naoLidas = notificacoesAtivasCache.filter((n) => !lidas.includes(String(n.id))).length;

  if (naoLidas > 0) {
    badge.innerText = naoLidas > 9 ? "9+" : String(naoLidas);
    badge.style.display = "flex";
  } else {
    badge.style.display = "none";
  }
}

function abrirModalNotificacoes() {
  const overlay = document.getElementById("modalNotifOverlay");
  const container = document.getElementById("listaNotifModal");
  if (!overlay || !container) return;

  const lidas = getListaLocalNotif("notif_lidas");

  if (!notificacoesAtivasCache || notificacoesAtivasCache.length === 0) {
    container.innerHTML = `<p class="notif-vazio">Nenhum aviso no momento. Tudo em dia por aqui! ✨</p>`;
  } else {
    container.innerHTML = notificacoesAtivasCache.map((n) => {
      const isNaoLida = !lidas.includes(String(n.id));
      const temAcao = n.destino && n.destino.trim() !== "";
      const labelBotao = n.tipo_acao === "tela" ? "Abrir no app →" : "Acessar agora →";

      return `
        <div class="notif-item-card ${isNaoLida ? "nao-lida" : ""}" onclick="clicarNotificacaoItem('${n.id}')">
          <div class="notif-item-top">
            <strong>${n.titulo}</strong>
            ${isNaoLida ? `<span class="notif-dot-nova">Nova</span>` : ""}
          </div>
          <p>${n.descricao}</p>
          ${temAcao ? `<span class="notif-item-cta">${labelBotao}</span>` : ""}
        </div>
      `;
    }).join("");

    const todosIds = notificacoesAtivasCache.map((n) => String(n.id));
    salvarListaLocalNotif("notif_lidas", [...lidas, ...todosIds]);
    atualizarBadgeSininho();
  }

  overlay.style.display = "flex";
}

function fecharModalNotificacoes() {
  const overlay = document.getElementById("modalNotifOverlay");
  if (overlay) overlay.style.display = "none";
}

function clicarNotificacaoItem(id) {
  const notif = notificacoesAtivasCache.find((n) => String(n.id) === String(id));
  if (!notif) return;

  const lidas = getListaLocalNotif("notif_lidas");
  salvarListaLocalNotif("notif_lidas", [...lidas, String(notif.id)]);

  if (notif.sumir_ao_clicar) {
    const ocultas = getListaLocalNotif("notif_ocultas");
    salvarListaLocalNotif("notif_ocultas", [...ocultas, String(notif.id)]);
    notificacoesAtivasCache = notificacoesAtivasCache.filter((n) => String(n.id) !== String(notif.id));
  }

  atualizarBadgeSininho();
  fecharModalNotificacoes();

  const destino = (notif.destino || "").trim();
  if (!destino) return;

  if (notif.tipo_acao === "tela") {
    if (destino === "desafioSection") {
      abrirDesafio14Dias();
    } else if (destino === "aulasExtrasSection") {
      abrirAulasExtras();
    } else if (destino === "dietaSection") {
      navigate("dietaSection");
    } else if (destino === "treinoSection") {
      navigate("treinoSection");
    } else if (destino === "extrasSection") {
      navigate("extrasSection");
    } else {
      navigate(destino);
    }
  } else {
    window.open(destino, "_blank");
  }
}

/* ---------- PUSH NOTIFICATIONS (ONESIGNAL) ---------- */
function verificarBannerPush() {
  const banner = document.getElementById("pushBanner");
  if (!banner) return;

  if ("Notification" in window && Notification.permission === "granted") {
    banner.style.display = "none";
    sincronizarDeviceOneSignal(true);
  } else {
    banner.style.display = "flex";
  }
}

function ativarNotificacoes(manual = false) {
  closeMenu();
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function(OneSignal) {
    try {
      await OneSignal.Notifications.requestPermission();
      const granted = OneSignal.Notifications.permission;
      if (granted) {
        document.getElementById("pushBanner").style.display = "none";
        await sincronizarDeviceOneSignal(true);
        if (manual) alert("🔔 Lembretes ativados com sucesso!");
      } else if (manual) {
        alert("Permissão bloqueada no navegador. Libere nas configurações do site.");
      }
    } catch (e) {
      console.warn("Erro OneSignal:", e);
    }
  });
}

function sincronizarDeviceOneSignal(enabled) {
  if (!currentUser) return;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function(OneSignal) {
    try {
      await OneSignal.login(String(currentUser.id));
      const playerId = OneSignal.User?.PushSubscription?.id || null;

      await sbFetch("user_devices", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({
          user_id: currentUser.id,
          onesignal_player_id: playerId,
          notifications_enabled: enabled,
          status: enabled ? "active" : "inactive",
          updated_at: new Date().toISOString()
        })
      });
    } catch (e) {
      console.warn("Erro ao sincronizar device:", e);
    }
  });
}

/* ---------- ESCADA DA CONSTÂNCIA ---------- */
function getDataLocalISO(dateObj = new Date()) {
  const offset = dateObj.getTimezoneOffset() * 60000;
  return new Date(dateObj.getTime() - offset).toISOString().split("T")[0];
}

function formatarDataBR(isoStr) {
  if (!isoStr) return "--/--";
  const [ano, mes, dia] = isoStr.split("-");
  return `${dia}/${mes}`;
}

function getInicioSemanaISO(dateObj = new Date()) {
  const d = new Date(dateObj);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return getDataLocalISO(d);
}

async function carregarEscada() {
  if (!currentUser || !moduloPermitido("libera_escada")) return;

  try {
    const rows = await sbFetch(
      `escada_constancia?user_id=eq.${encodeURIComponent(currentUser.id)}&select=*`
    );

    if (rows && rows.length > 0) {
      const reg = rows[0];
      escadaState = {
        nivel_atual: reg.nivel_atual || 1,
        dias_validos_ciclo: reg.dias_validos_ciclo || 0,
        treinos_semana_1: reg.treinos_semana_1 || 0,
        treinos_semana_2: reg.treinos_semana_2 || 0,
        ultimo_checkin: reg.ultimo_checkin || null,
        historico_checkins: Array.isArray(reg.historico_checkins) ? reg.historico_checkins : []
      };
    } else {
      const novo = {
        user_id: currentUser.id,
        nivel_atual: 1,
        dias_validos_ciclo: 0,
        treinos_semana_1: 0,
        treinos_semana_2: 0,
        ultimo_checkin: null,
        historico_checkins: []
      };
      await sbFetch("escada_constancia", {
        method: "POST",
        body: JSON.stringify(novo)
      });
      escadaState = novo;
    }

    renderEscadaUI();
  } catch (e) {
    console.error("Erro ao carregar Escada:", e);
  }
}

function contarTreinosNaSemana(historico, inicioSemanaISO) {
  return historico.filter((item) => item.treino && item.data >= inicioSemanaISO).length;
}

function renderEscadaUI() {
  const degrau = DEGRAUS_ESCADA.find((d) => d.nivel === escadaState.nivel_atual) || DEGRAUS_ESCADA[0];
  const pct = Math.min(100, Math.round((escadaState.dias_validos_ciclo / 10) * 100));

  const homeNivel = document.getElementById("homeEscadaNivel");
  const homeTitulo = document.getElementById("homeEscadaTitulo");
  const homeSub = document.getElementById("homeEscadaSub");
  const homeBar = document.getElementById("homeEscadaBar");

  if (homeNivel) homeNivel.innerText = `Degrau ${degrau.nivel}/6`;
  if (homeTitulo) homeTitulo.innerText = degrau.tituloHome;
  if (homeSub) homeSub.innerText = `${escadaState.dias_validos_ciclo} de 10 dias válidos neste ciclo`;
  if (homeBar) homeBar.style.width = `${pct}%`;

  const secNome = document.getElementById("escadaNivelNome");
  const secMedalha = document.getElementById("escadaMedalha");
  const secDesc = document.getElementById("escadaNivelDesc");
  const secCont = document.getElementById("escadaContadorDias");
  const secBar = document.getElementById("escadaSectionBar");

  if (secNome) secNome.innerText = degrau.nome;
  if (secMedalha) secMedalha.innerText = degrau.medalha;
  if (secDesc) secDesc.innerText = degrau.desc;
  if (secCont) secCont.innerText = `${escadaState.dias_validos_ciclo} / 10 dias válidos`;
  if (secBar) secBar.style.width = `${pct}%`;

  document.querySelectorAll("#escadaVisualSteps .step-node").forEach((node) => {
    const stepNum = Number(node.dataset.step);
    node.classList.remove("active", "done");
    if (stepNum < degrau.nivel) node.classList.add("done");
    if (stepNum === degrau.nivel) node.classList.add("active");
  });

  const inicioSemAtual = getInicioSemanaISO();
  const treinosSemanaAtual = contarTreinosNaSemana(escadaState.historico_checkins, inicioSemAtual);

  const elSem1 = document.getElementById("escadaTreinosSem1");
  const elSem2 = document.getElementById("escadaTreinosSem2");
  if (elSem1) elSem1.innerText = `${Math.min(3, treinosSemanaAtual)}/3`;
  if (elSem2) elSem2.innerText = `${escadaState.treinos_semana_2}/3`;

  const hojeISO = getDataLocalISO();
  const dataHojeEl = document.getElementById("escadaDataHoje");
  if (dataHojeEl) dataHojeEl.innerText = formatarDataBR(hojeISO);

  const regHoje = escadaState.historico_checkins.find((h) => h.data === hojeISO);
  if (regHoje) {
    document.getElementById("chkRef1").checked = Boolean(regHoje.r1);
    document.getElementById("chkRef2").checked = Boolean(regHoje.r2);
    document.getElementById("chkRef3").checked = Boolean(regHoje.r3);
    document.getElementById("chkRef4").checked = Boolean(regHoje.r4);
    document.getElementById("chkTreinoHoje").checked = Boolean(regHoje.treino);
  } else {
    document.getElementById("chkRef1").checked = false;
    document.getElementById("chkRef2").checked = false;
    document.getElementById("chkRef3").checked = false;
    document.getElementById("chkRef4").checked = false;
    document.getElementById("chkTreinoHoje").checked = false;
  }

  atualizarPreviewCheckin();
  renderHistoricoEscada();
}

function atualizarPreviewCheckin() {
  const liberaDieta = moduloPermitido("libera_dieta");
  const liberaTreino = moduloPermitido("libera_treino");

  const r1 = document.getElementById("chkRef1")?.checked ? 1 : 0;
  const r2 = document.getElementById("chkRef2")?.checked ? 1 : 0;
  const r3 = document.getElementById("chkRef3")?.checked ? 1 : 0;
  const r4 = document.getElementById("chkRef4")?.checked ? 1 : 0;
  const treino = document.getElementById("chkTreinoHoje")?.checked;
  const totalRef = r1 + r2 + r3 + r4;

  const preview = document.getElementById("escadaPreviewStatus");
  if (!preview) return;

  if (!liberaDieta && liberaTreino) {
    if (treino) {
      preview.innerHTML = `<span style="color:#4ade80;">✅ Dia válido! Treino concluído hoje.</span>`;
    } else {
      preview.innerHTML = `Marque quando concluir seu treino de hoje para validar o dia.`;
    }
    return;
  }

  if (totalRef >= 3) {
    preview.innerHTML = `<span style="color:#4ade80;">✅ Dia válido! (${totalRef}/4 refeições${treino && liberaTreino ? " + Treino 💪" : ""})</span>`;
  } else {
    preview.innerHTML = `Você marcou <strong>${totalRef}/4 refeições</strong>. Faltam ${3 - totalRef} para validar o dia.`;
  }
}

async function salvarCheckinEscada() {
  if (!currentUser) return;
  const btn = document.getElementById("btnSalvarCheckinEscada");
  btn.disabled = true;
  btn.innerText = "Salvando...";

  try {
    const liberaDieta = moduloPermitido("libera_dieta");
    const liberaTreino = moduloPermitido("libera_treino");

    const hojeISO = getDataLocalISO();
    const r1 = document.getElementById("chkRef1").checked;
    const r2 = document.getElementById("chkRef2").checked;
    const r3 = document.getElementById("chkRef3").checked;
    const r4 = document.getElementById("chkRef4").checked;
    const treino = document.getElementById("chkTreinoHoje").checked;

    const totalRef = (r1 ? 1 : 0) + (r2 ? 1 : 0) + (r3 ? 1 : 0) + (r4 ? 1 : 0);
    const diaValido = (!liberaDieta && liberaTreino) ? Boolean(treino) : (totalRef >= 3);

    let historico = [...escadaState.historico_checkins];
    const idxExistente = historico.findIndex((h) => h.data === hojeISO);
    const jaEraValido = idxExistente >= 0 ? Boolean(historico[idxExistente].valido) : false;

    const registroHoje = {
      data: hojeISO,
      r1,
      r2,
      r3,
      r4,
      refeicoes: totalRef,
      treino,
      valido: diaValido
    };

    if (idxExistente >= 0) {
      historico[idxExistente] = registroHoje;
    } else {
      historico.push(registroHoje);
    }

    historico.sort((a, b) => a.data.localeCompare(b.data));
    if (historico.length > 45) historico = historico.slice(-45);

    let diasValidos = escadaState.dias_validos_ciclo;
    let nivelAtual = escadaState.nivel_atual;

    if (diaValido && !jaEraValido) {
      diasValidos += 1;
    } else if (!diaValido && jaEraValido && diasValidos > 0) {
      diasValidos -= 1;
    }

    let subiuDegrau = false;
    if (diasValidos >= 10) {
      if (nivelAtual < 6) {
        nivelAtual += 1;
        diasValidos = 0;
        subiuDegrau = true;
      } else {
        diasValidos = 10;
      }
    }

    const inicioSemAtual = getInicioSemanaISO();
    const treinosSemAtual = contarTreinosNaSemana(historico, inicioSemAtual);

    const payload = {
      nivel_atual: nivelAtual,
      dias_validos_ciclo: diasValidos,
      treinos_semana_1: Math.min(3, treinosSemAtual),
      ultimo_checkin: hojeISO,
      historico_checkins: historico,
      updated_at: new Date().toISOString()
    };

    await sbFetch(`escada_constancia?user_id=eq.${encodeURIComponent(currentUser.id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });

    escadaState = {
      ...escadaState,
      ...payload
    };

    renderEscadaUI();

    if (subiuDegrau) {
      alert(`🎉 PARABÉNS! Você completou 10 dias válidos e subiu para o Degrau ${nivelAtual}/6!`);
    } else {
      alert(diaValido ? "✅ Check-in salvo! Mais 1 dia válido na sua Escada!" : "💾 Check-in atualizado!");
    }
  } catch (e) {
    console.error("Erro ao salvar check-in:", e);
    alert("Erro ao salvar check-in. Tente novamente.");
  } finally {
    btn.disabled = false;
    btn.innerText = "💾 Salvar Check-in de Hoje";
  }
}

function renderHistoricoEscada() {
  const container = document.getElementById("escadaHistoricoLista");
  if (!container) return;

  const lista = [...escadaState.historico_checkins].reverse().slice(0, 7);
  if (lista.length === 0) {
    container.innerHTML = `<p class="subtitle">Nenhum check-in registrado ainda.</p>`;
    return;
  }

  const liberaDieta = moduloPermitido("libera_dieta");

  container.innerHTML = lista
    .map((h) => `
      <div class="hist-row">
        <span>
          <strong>${formatarDataBR(h.data)}</strong>
          ${liberaDieta ? `• ${h.refeicoes}/4 refeições` : ""}
          ${h.treino ? "• 💪 Treinou" : ""}
        </span>
        <span class="hist-badge ${h.valido ? "ok" : "parcial"}">
          ${h.valido ? "✅ Válido" : "Parcial"}
        </span>
      </div>
    `)
    .join("");
}

/* ---------- ACOMPANHAMENTO SEMANAL DE PESO ---------- */
function getChavePesoLocal() {
  return `tmm_peso_semanal_${currentUser?.id || "anon"}`;
}

function carregarHistoricoPeso() {
  let registros = [];
  try {
    registros = JSON.parse(localStorage.getItem(getChavePesoLocal()) || "[]");
  } catch (e) {
    registros = [];
  }

  const homeTag = document.getElementById("homePesoUltimoTag");
  const homeSub = document.getElementById("homePesoSub");
  const resumoBox = document.getElementById("resumoEvolucaoPeso");
  const listaBox = document.getElementById("listaHistoricoPeso");

  if (registros.length === 0) {
    if (homeTag) homeTag.innerText = "Registrar";
    if (homeSub) homeSub.innerText = "Registre seu peso 1x por semana";
    if (resumoBox) resumoBox.style.display = "none";
    if (listaBox) listaBox.innerHTML = `<p class="subtitle">Nenhum peso registrado ainda.</p>`;
    return;
  }

  const ultimo = registros[registros.length - 1];
  const primeiro = registros[0];
  const diff = +(ultimo.peso - primeiro.peso).toFixed(1);
  const sinal = diff > 0 ? `+${diff}` : `${diff}`;

  if (homeTag) homeTag.innerText = `${ultimo.peso} kg`;
  if (homeSub) homeSub.innerText = `Último em ${formatarDataBR(ultimo.data)} (${sinal} kg)`;

  if (resumoBox) {
    resumoBox.style.display = "block";
    resumoBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span class="escada-label-mini">PESO ATUAL</span>
          <h3 style="margin:2px 0;">${ultimo.peso} kg</h3>
        </div>
        <div style="text-align:right;">
          <span class="escada-label-mini">VARIAÇÃO TOTAL</span>
          <strong style="font-size:16px; color:${diff <= 0 ? "#4ade80" : "#facc15"};">${sinal} kg</strong>
        </div>
      </div>
    `;
  }

  if (listaBox) {
    listaBox.innerHTML = [...registros].reverse().map((r, i, arr) => {
      const ant = arr[i + 1];
      let varTxt = "";
      if (ant) {
        const d = +(r.peso - ant.peso).toFixed(1);
        varTxt = ` (${d > 0 ? `+${d}` : d} kg)`;
      }
      return `
        <div class="hist-row">
          <span>
            <strong>${formatarDataBR(r.data)}</strong> • ${r.peso} kg${varTxt}
            ${r.obs ? `<br><small style="color:#94a3b8;">${r.obs}</small>` : ""}
          </span>
          <span class="hist-badge ok">⚖️</span>
        </div>
      `;
    }).join("");
  }
}

function salvarPesoSemanal() {
  const inputPeso = document.getElementById("inputPesoSemanal");
  const inputObs = document.getElementById("inputObsPeso");
  const peso = parseFloat((inputPeso?.value || "").replace(",", "."));
  const obs = (inputObs?.value || "").trim();

  if (!peso || peso < 25 || peso > 350) {
    alert("Digite um peso válido em kg (ex: 72.4).");
    return;
  }

  let registros = [];
  try {
    registros = JSON.parse(localStorage.getItem(getChavePesoLocal()) || "[]");
  } catch (e) {
    registros = [];
  }

  const hojeISO = getDataLocalISO();
  const idx = registros.findIndex((r) => r.data === hojeISO);
  if (idx >= 0) {
    registros[idx] = { data: hojeISO, peso, obs };
  } else {
    registros.push({ data: hojeISO, peso, obs });
  }

  localStorage.setItem(getChavePesoLocal(), JSON.stringify(registros));
  inputPeso.value = "";
  inputObs.value = "";
  carregarHistoricoPeso();
  alert("✅ Peso semanal registrado!");
}

/* ---------- ROTINA NA PRÁTICA ---------- */
function gerarRotina() {
  const acordar = document.getElementById("acordar").value || "07:00";
  const peso = parseFloat(document.getElementById("peso").value);
  const objetivo = document.getElementById("objetivo").value;

  if (!peso || peso < 30 || peso > 300) {
    alert("Digite seu peso em kg (ex: 68)");
    return;
  }

  let fator = 24;
  if (objetivo === "manter") fator = 29;
  if (objetivo === "ganhar") fator = 34;

  const kcal = Math.round((peso * fator) / 100) * 100;
  const aguaLitros = ((peso * 35) / 1000).toFixed(1);

  const [hStr, mStr] = acordar.split(":");
  const baseMin = parseInt(hStr, 10) * 60 + parseInt(mStr, 10);

  const fmtHora = (addMin) => {
    const total = (baseMin + addMin) % 1440;
    const hh = String(Math.floor(total / 60)).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  document.getElementById("calorias").innerHTML = `🎯 Meta estimada: <strong>${kcal} kcal/dia</strong>`;
  document.getElementById("agua").innerHTML = `💧 Meta de água: <strong>${aguaLitros} litros/dia</strong>`;
  const aguaSoloEl = document.getElementById("aguaSolo");
  if (aguaSoloEl) {
    aguaSoloEl.innerHTML = `💧 Beba pelo menos <strong>${aguaLitros} litros de água por dia</strong> (35ml por kg de peso).`;
  }

  document.getElementById("horarios").innerHTML = `
    ☕ <strong>Café da manhã:</strong> ${fmtHora(45)}<br>
    🍽️ <strong>Almoço:</strong> ${fmtHora(315)}<br>
    🥪 <strong>Café da tarde:</strong> ${fmtHora(540)}<br>
    🌙 <strong>Jantar:</strong> ${fmtHora(750)}
  `;

  document.getElementById("resultadoRotina").style.display = "block";
}

function resetarRotina() {
  document.getElementById("resultadoRotina").style.display = "none";
}

document.addEventListener("change", (e) => {
  if (e.target && e.target.closest(".dias-semana")) {
    const marcados = Array.from(document.querySelectorAll(".dias-semana input:checked")).map((i) => i.value);
    const fb = document.getElementById("diasSelecionados");
    if (fb) {
      fb.innerText =
        marcados.length > 0
          ? `✅ Seus dias escolhidos: ${marcados.join(" • ")} (${marcados.length}/3)`
          : "";
    }
  }
});

/* ---------- PARSER CSV ROBUSTO (GOOGLE SHEETS) ---------- */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cur.trim());
        cur = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cur.trim());
        rows.push(row);
        row = [];
        cur = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cur.trim());
        rows.push(row);
        row = [];
        cur = "";
      } else {
        cur += ch;
      }
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur.trim());
    rows.push(row);
  }
  return rows;
}

async function fetchSheetCSV(sheetId, gid = "0") {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}&t=${Date.now()}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Erro ao ler planilha");
  const text = await res.text();
  return parseCSV(text);
}

function getYoutubeEmbed(url) {
  if (!url) return null;
  const reg = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/;
  const match = url.match(reg);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

/* ---------- PLANO ALIMENTAR & CARDÁPIO DO DIA ---------- */
const SHEET_DIETA_ID = "1sZ1n6g2U3n0xL8yB6v9P0mQ4rW7tY5kH2jF8dG1cV9A";
let cachePlano = null;
let cacheCardapio = null;

function abrirPlano() {
  navigate("planoSection");
  carregarPlanoAlimentar();
}

function abrirCardapioDia() {
  navigate("cardapioSection");
  carregarCardapioDia();
}

async function carregarPlanoAlimentar() {
  const tabs = document.getElementById("planoTabs");
  const lista = document.getElementById("planoLista");
  lista.innerHTML = `<p class="subtitle">Carregando plano alimentar...</p>`;

  try {
    if (!cachePlano) {
      const rows = await fetchSheetCSV(SHEET_DIETA_ID, "0");
      cachePlano = rows.slice(1).filter((r) => r[0] && r[1]);
    }
    renderTabelaPorFaixa(cachePlano, tabs, lista);
  } catch (e) {
    renderFallbackPlano(tabs, lista);
  }
}

async function carregarCardapioDia() {
  const tabs = document.getElementById("cardapioTabs");
  const lista = document.getElementById("cardapioLista");
  lista.innerHTML = `<p class="subtitle">Carregando cardápios...</p>`;

  try {
    if (!cacheCardapio) {
      const rows = await fetchSheetCSV(SHEET_DIETA_ID, "1498201932");
      cacheCardapio = rows.slice(1).filter((r) => r[0] && r[1]);
    }
    renderTabelaPorFaixa(cacheCardapio, tabs, lista);
  } catch (e) {
    renderFallbackCardapio(tabs, lista);
  }
}

function renderTabelaPorFaixa(rows, tabsEl, listaEl) {
  const faixas = [...new Set(rows.map((r) => r[0]))];
  if (faixas.length === 0) {
    listaEl.innerHTML = `<p class="subtitle">Nenhum item cadastrado ainda.</p>`;
    return;
  }

  const mostrarFaixa = (faixa) => {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === faixa));
    const itens = rows.filter((r) => r[0] === faixa);
    listaEl.innerHTML = itens
      .map(
        (r) => `
        <div class="dieta-card">
          <h4>${r[1]}</h4>
          <p>${(r[2] || "").replace(/\n/g, "<br>")}</p>
        </div>
      `
      )
      .join("");
  };

  tabsEl.innerHTML = faixas.map((f) => `<button type="button">${f}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((btn) => {
    btn.onclick = () => mostrarFaixa(btn.innerText);
  });
  mostrarFaixa(faixas[0]);
}

function renderFallbackPlano(tabsEl, listaEl) {
  const dados = {
    "1400 kcal": [
      ["☕ Café da manhã", "2 ovos mexidos + 1 fatia de pão integral + café sem açúcar + 1 fruta"],
      ["🍽️ Almoço", "100g arroz + 1 concha pequena feijão + 120g frango grelhado + salada à vontade"],
      ["🥪 Café da tarde", "1 iogurte natural desnatado + 1 colher de aveia + morangos"],
      ["🌙 Jantar", "120g carne magra ou frango + legumes refogados + 80g batata ou arroz"],
      ["🍫 Sobremesa", "1 quadradinho (10g) de chocolate 70% ou 1 gelatina zero"]
    ],
    "1600 kcal": [
      ["☕ Café da manhã", "2 ovos + 2 fatias de pão integral + 1 fatia queijo minas + café"],
      ["🍽️ Almoço", "130g arroz + 1 concha feijão + 140g frango/patinho + salada + 1 fio azeite"],
      ["🥪 Café da tarde", "1 iogurte natural + 1 banana + 15g pasta de amendoim ou aveia"],
      ["🌙 Jantar", "140g proteína grelhada + 100g arroz ou purê + legumes variados"],
      ["🍫 Sobremesa", "15g chocolate meio amargo ou doce de leite zero (1 colher)"]
    ],
    "1800 kcal": [
      ["☕ Café da manhã", "3 ovos mexidos + 2 fatias pão integral + 1 fruta + café"],
      ["🍽️ Almoço", "160g arroz + 1 concha cheia feijão + 150g carne/frango + salada + azeite"],
      ["🥪 Café da tarde", "Sanduíche natural de frango (2 fatias pão) ou vitamina com aveia"],
      ["🌙 Jantar", "150g proteína + 130g carboidrato (arroz/mandioca) + legumes"],
      ["🍫 Sobremesa", "20g chocolate ou 1 picolé de fruta"]
    ]
  };
  const faixas = Object.keys(dados);
  const mostrar = (f) => {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === f));
    listaEl.innerHTML = dados[f]
      .map((i) => `<div class="dieta-card"><h4>${i[0]}</h4><p>${i[1]}</p></div>`)
      .join("");
  };
  tabsEl.innerHTML = faixas.map((f) => `<button type="button">${f}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(faixas[0]);
}

function renderFallbackCardapio(tabsEl, listaEl) {
  const dados = {
    "Opção Prática": [
      ["☕ Café", "Pão na chapa com 2 ovos + mamão picado"],
      ["🍽️ Almoço", "Prato feito brasileiro: arroz, feijão, filé de frango e salada de tomate"],
      ["🥪 Tarde", "Iogurte proteico + 1 maçã"],
      ["🌙 Jantar", "Omelete de 3 ovos com queijo e legumes + 1 fatia de pão"]
    ],
    "Dia Corrido": [
      ["☕ Café", "Vitamina rápida: leite + banana + aveia + whey"],
      ["🍽️ Almoço", "Marmita fit: carne moída magra + arroz + brócolis"],
      ["🥪 Tarde", "1 barra de proteína ou mix de castanhas (20g) + fruta"],
      ["🌙 Jantar", "Wrap de rap10 integral com frango desfiado e requeijão light"]
    ]
  };
  const faixas = Object.keys(dados);
  const mostrar = (f) => {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === f));
    listaEl.innerHTML = dados[f]
      .map((i) => `<div class="dieta-card"><h4>${i[0]}</h4><p>${i[1]}</p></div>`)
      .join("");
  };
  tabsEl.innerHTML = faixas.map((f) => `<button type="button">${f}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(faixas[0]);
}

/* ---------- GUIA DE SUBSTITUIÇÕES ---------- */
function abrirGuiaSubstituicoes() {
  navigate("substituicoesSection");
  const tabs = document.getElementById("subsTabs");
  const lista = document.getElementById("subsLista");

  const grupos = {
    "🍚 Carboidratos": [
      ["100g de Arroz cozido", "100g batata inglesa cozida • 80g batata-doce • 80g mandioca • 2 fatias de pão de forma • 1 pão francês sem miolo"]
    ],
    "🍗 Proteínas": [
      ["100g de Peito de frango grelhado", "100g patinho moído • 100g tilápia/merluza • 3 ovos inteiros • 120g lombo suíno magro • 1 dose de whey (30g)"]
    ],
    "🫘 Leguminosas": [
      ["1 concha de Feijão cozido (80g)", "80g lentilha • 80g grão-de-bico • 80g ervilha • 60g soja cozida"]
    ],
    "🥑 Gorduras Boas": [
      ["1 colher de sopa de Azeite (10ml)", "15g pasta de amendoim • 20g castanhas/nozes • 60g abacate • 1 colher de manteiga/requeijão"]
    ],
    "🍎 Frutas": [
      ["1 Banana prata média", "1 maçã • 1 pera • 1 fatia média de mamão • 10 morangos • 1 laranja • 1 fatia de melancia"]
    ]
  };

  const nomes = Object.keys(grupos);
  const mostrar = (g) => {
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === g));
    lista.innerHTML = grupos[g]
      .map((item) => `<div class="dieta-card"><h4>Base: ${item[0]}</h4><p><strong>Troque por:</strong><br>${item[1]}</p></div>`)
      .join("");
  };

  tabs.innerHTML = nomes.map((n) => `<button type="button">${n}</button>`).join("");
  tabs.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(nomes[0]);
}

/* ---------- CHECKLIST DIÁRIO ---------- */
function abrirChecklist() {
  navigate("checklistSection");
  const container = document.getElementById("checklistItems");
  const hoje = getDataLocalISO();
  const key = `tmm_checklist_${currentUser?.id || "anon"}_${hoje}`;
  const saved = JSON.parse(localStorage.getItem(key) || "{}");

  const itens = [
    { id: "agua", label: "💧 Bati minha meta de água hoje" },
    { id: "cafe", label: "☕ Fiz meu café da manhã dentro do plano" },
    { id: "almoco", label: "🍽️ Fiz meu almoço equilibrado" },
    { id: "tarde", label: "🥪 Fiz meu lanche da tarde sem beliscar" },
    { id: "jantar", label: "🌙 Fiz meu jantar dentro do plano" },
    { id: "treino", label: "💪 Treinei ou fiz 30 min de movimento" }
  ];

  container.innerHTML = itens
    .map(
      (it) => `
      <label class="checklist-row">
        <input type="checkbox" data-id="${it.id}" ${saved[it.id] ? "checked" : ""} />
        <span>${it.label}</span>
      </label>
    `
    )
    .join("");

  container.querySelectorAll("input").forEach((inp) => {
    inp.onchange = () => {
      saved[inp.dataset.id] = inp.checked;
      localStorage.setItem(key, JSON.stringify(saved));
    };
  });
}

/* ---------- TREINOS (CASA & ACADEMIA) ---------- */
const SHEET_TREINO_CASA_ID = "1sZ1n6g2U3n0xL8yB6v9P0mQ4rW7tY5kH2jF8dG1cV9A";
let cacheTreinoCasa = null;

function abrirTreinoCasa() {
  if (!moduloPermitido("libera_treino_casa")) return;
  navigate("treinoCasaSection");
  carregarTreinoCasa();
}

async function carregarTreinoCasa() {
  const tabs = document.getElementById("treinoCasaTabs");
  const lista = document.getElementById("treinoCasaLista");
  lista.innerHTML = `<p class="subtitle">Carregando treinos em casa...</p>`;

  try {
    if (!cacheTreinoCasa) {
      const rows = await fetchSheetCSV(SHEET_TREINO_CASA_ID, "983412091");
      cacheTreinoCasa = rows.slice(1).filter((r) => r[0] && r[1]);
    }
    renderTreinosComVideo(cacheTreinoCasa, tabs, lista);
  } catch (e) {
    renderFallbackTreinoCasa(tabs, lista);
  }
}

function renderTreinosComVideo(rows, tabsEl, listaEl) {
  const cats = [...new Set(rows.map((r) => r[0]))];
  const mostrar = (cat) => {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === cat));
    const itens = rows.filter((r) => r[0] === cat);
    listaEl.innerHTML = itens
      .map((r) => {
        const embed = getYoutubeEmbed(r[3] || r[2]);
        return `
          <div class="treino-card">
            <h4>${r[1]}</h4>
            <p>${(r[2] || "").replace(/\n/g, "<br>")}</p>
            ${embed ? `<div class="video-wrap"><iframe src="${embed}" allowfullscreen></iframe></div>` : ""}
          </div>
        `;
      })
      .join("");
  };
  tabsEl.innerHTML = cats.map((c) => `<button type="button">${c}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(cats[0]);
}

function renderFallbackTreinoCasa(tabsEl, listaEl) {
  const treinos = {
    "⚡ Express 5-15 min": [
      ["Circuito Queima Rápida", "3 voltas de:\n• 30s Polichinelo\n• 12 Agachamentos livres\n• 10 Flexões (joelho apoiado)\n• 20s Prancha isométrica"]
    ],
    "🍑 Pernas & Glúteos": [
      ["Treino Inferior Completo", "3 séries de:\n• 15 Agachamento sumô\n• 12 Afundo alternado (cada perna)\n• 15 Elevação pélvica no chão\n• 20 Panturrilha em pé"]
    ],
    "💪 Superiores & Abdômen": [
      ["Postura & Definição", "3 séries de:\n• 12 Flexão inclinada no sofá/parede\n• 15 Remada curvada (com mochila)\n• 15 Abdominal supra\n• 30s Prancha"]
    ]
  };
  const cats = Object.keys(treinos);
  const mostrar = (c) => {
    tabsEl.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === c));
    listaEl.innerHTML = treinos[c]
      .map((t) => `<div class="treino-card"><h4>${t[0]}</h4><p>${t[1].replace(/\n/g, "<br>")}</p></div>`)
      .join("");
  };
  tabsEl.innerHTML = cats.map((c) => `<button type="button">${c}</button>`).join("");
  tabsEl.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(cats[0]);
}

/* ---------- TREINO NA ACADEMIA ---------- */
function abrirTreinoAcademia() {
  if (!moduloPermitido("libera_treino_academia")) return;
  navigate("treinoAcademiaSection");
  const tabs = document.getElementById("treinoAcademiaTabs");
  const lista = document.getElementById("treinoAcademiaLista");

  const fichas = {
    "Treino A (Inferiores)": [
      ["Agachamento Livre ou Smith", "3 séries de 10–12 reps • Descanso 60s"],
      ["Leg Press 45°", "3 séries de 12 reps • Descanso 60s"],
      ["Cadeira Extensora", "3 séries de 12–15 reps • Descanso 45s"],
      ["Mesa Flexora", "3 séries de 12 reps • Descanso 45s"],
      ["Panturrilha em Pé", "3 séries de 15 reps • Descanso 45s"]
    ],
    "Treino B (Superiores)": [
      ["Puxada Frontal na Polia", "3 séries de 12 reps • Descanso 60s"],
      ["Remada Baixa Sentada", "3 séries de 12 reps • Descanso 60s"],
      ["Supino Reto Máquina ou Halter", "3 séries de 10–12 reps • Descanso 60s"],
      ["Desenvolvimento com Halteres", "3 séries de 12 reps • Descanso 45s"],
      ["Tríceps Corda + Rosca Direta", "3 séries de 12 reps • Descanso 45s"]
    ],
    "Treino C (Glúteo & Core)": [
      ["Elevação Pélvica Máquina/Barra", "4 séries de 10–12 reps • Descanso 60s"],
      ["Cadeira Abdutora", "3 séries de 15 reps • Descanso 45s"],
      ["Stiff com Halteres", "3 séries de 12 reps • Descanso 60s"],
      ["Abdominal Infra + Prancha", "3 séries de 15 reps + 30s prancha"]
    ]
  };

  const nomes = Object.keys(fichas);
  const mostrar = (f) => {
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === f));
    lista.innerHTML = fichas[f]
      .map(
        (ex, idx) => `
        <label class="treino-card exercicio-check">
          <div class="ex-header">
            <input type="checkbox" />
            <h4>${idx + 1}. ${ex[0]}</h4>
          </div>
          <p>${ex[1]}</p>
        </label>
      `
      )
      .join("");
  };

  tabs.innerHTML = nomes.map((n) => `<button type="button">${n}</button>`).join("");
  tabs.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(nomes[0]);
}

/* ---------- BIBLIOTECA & AULAS EXTRAS ---------- */
function abrirBibliotecaExtras() {
  if (!moduloPermitido("libera_biblioteca_extras")) return;
  navigate("bibliotecaExtrasSection");
  const tabs = document.getElementById("bibliotecaTabs");
  const lista = document.getElementById("bibliotecaLista");

  const conteudos = {
    "📖 E-books & Guias": [
      ["Guia Anti-Compulsão", "Estratégias práticas para controlar a vontade de doce no fim da tarde sem cortar o que você gosta."],
      ["Receitas Práticas Fit", "15 opções doces e salgadas rápidas para variar sua dieta sem sair das calorias."]
    ],
    "🧠 Mentalidade": [
      ["Regra do 80/20 na Prática", "Como encaixar suas refeições livres no fim de semana sem perder o resultado da semana."],
      ["Como Retomar Após um Deslize", "Errou uma refeição? Volte na próxima imediatamente — nunca na segunda-feira."]
    ]
  };

  const cats = Object.keys(conteudos);
  const mostrar = (c) => {
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === c));
    lista.innerHTML = conteudos[c]
      .map((item) => `<div class="dieta-card"><h4>${item[0]}</h4><p>${item[1]}</p></div>`)
      .join("");
  };

  tabs.innerHTML = cats.map((c) => `<button type="button">${c}</button>`).join("");
  tabs.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(cats[0]);
}

function carregarAulasExtras() {
  const tabs = document.getElementById("aulasTabs");
  const lista = document.getElementById("aulasLista");

  const aulas = {
    "💃 FitDance": [
      ["Aula Ritmos Queima Calórica (20 min)", "Coreografias fáceis e animadas para suar em casa."]
    ],
    "🧘 Mobilidade & Pilates": [
      ["Alongamento & Alívio Lombar (15 min)", "Ideal para fazer ao acordar ou antes de dormir."]
    ]
  };

  const cats = Object.keys(aulas);
  const mostrar = (c) => {
    tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.innerText === c));
    lista.innerHTML = aulas[c]
      .map((item) => `<div class="treino-card"><h4>${item[0]}</h4><p>${item[1]}</p></div>`)
      .join("");
  };

  tabs.innerHTML = cats.map((c) => `<button type="button">${c}</button>`).join("");
  tabs.querySelectorAll("button").forEach((b) => (b.onclick = () => mostrar(b.innerText)));
  mostrar(cats[0]);
}
