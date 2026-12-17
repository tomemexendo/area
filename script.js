import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const SUPABASE_URL = "https://pxpojetrshxvtaznkxkj.supabase.co"
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4cG9qZXRyc2h4dnRhem5reGtqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1ODgxMDYsImV4cCI6MjA5MzE2NDEwNn0.ClFcL_dtAvdBQdrqZUlDi2CnhGEH_wbATrmxjJhpYYs"

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

/* ---------------- CONFIGURAÇÕES DO TESTE & LINKS FIXOS ---------------- */

const CODIGO_CONVITE_VALIDO = "vip30"
const WHATSAPP_COMERCIAL = "5511948128749"
const WHATSAPP_SUPORTE_INDIVIDUAL = "5511972627812"
const MSG_WHATSAPP_COMERCIAL = "Gostei do plano! Quero saber a condicao especial pra continuar"
const CLINICA_VISUAL_CACHE_KEY = "tmm_clinica_visual_cache_v1"

const LINK_TREINO_CASA_TESTE = "https://youtube.com/playlist?list=PL2maYaQh5mKGNKQfp8tlc90cg2-gTrYWt&si=Xd9SXx3zDzrtioQ6"
const LINK_TREINO_ACADEMIA_TESTE = "https://docs.google.com/spreadsheets/d/1d7nTG0cpl3A1B6OKfMhha-XprzCMTw3PHuVBxHrJd8Y/edit?usp=sharing"

/* ---------------- NORMALIZAÇÃO E CORES ---------------- */

function normalizeText(text = "") {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

function getCorContrasteTexto(hex) {
  if (!hex || !hex.startsWith("#")) return "#ffffff"
  const clean = hex.replace("#", "")
  const r = parseInt(clean.substring(0, 2), 16) || 0
  const g = parseInt(clean.substring(2, 4), 16) || 0
  const b = parseInt(clean.substring(4, 6), 16) || 0
  const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminancia > 0.62 ? "#0b1623" : "#ffffff"
}

function hexParaRgb(hex) {
  if (!hex || !hex.startsWith("#")) return { r: 255, g: 20, b: 147 }
  const clean = hex.replace("#", "")
  return {
    r: parseInt(clean.substring(0, 2), 16) || 0,
    g: parseInt(clean.substring(2, 4), 16) || 0,
    b: parseInt(clean.substring(4, 6), 16) || 0
  }
}

function gerarDegradeInteligente(hex) {
  const { r, g, b } = hexParaRgb(hex)
  const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255

  // Para cores escuras (como preto), cria um degradê grafite mais nítido para não parecer chapado
  if (luminancia < 0.22) {
    const r2 = Math.min(255, r + 64)
    const g2 = Math.min(255, g + 68)
    const b2 = Math.min(255, b + 82)
    return `linear-gradient(135deg, rgb(${r2}, ${g2}, ${b2}) 0%, rgb(${r}, ${g}, ${b}) 100%)`
  }

  // Para cores vibrantes ou claras, mantém o degradê rico que ficou ótimo na cor de destaque
  const r2 = Math.max(0, Math.round(r * 0.74))
  const g2 = Math.max(0, Math.round(g * 0.74))
  const b2 = Math.max(0, Math.round(b * 0.74))
  return `linear-gradient(135deg, rgb(${r}, ${g}, ${b}) 0%, rgb(${r2}, ${g2}, ${b2}) 100%)`
}

/* ---------------- ESTADO ---------------- */

let contentData = {}
let currentUser = null
let clinicaAtivaConfig = null
let showSectionGlobal = null
let origemEscada = "extrasSection"
let urlPlaylistYoutubeAtual = ""

/* ---------------- WHITE-LABEL CLÍNICAS PARCEIRAS ---------------- */

function limparVisualClinica() {
  clinicaAtivaConfig = null
  try {
    localStorage.removeItem(CLINICA_VISUAL_CACHE_KEY)
  } catch {}

  const styleTag = document.getElementById("clinicaDynamicTheme")
  if (styleTag) styleTag.remove()

  document.documentElement.style.removeProperty("--pink")
  document.documentElement.style.removeProperty("--green")
  document.documentElement.style.removeProperty("--cor-primaria")
  document.documentElement.style.removeProperty("--cor-destaque")

  ;["loginLogoImg", "headerLogoImg", "bloqueioLogoImg"].forEach(id => {
    const img = document.getElementById(id)
    if (img) img.src = "logo.png"
  })

  const loginTitulo = document.getElementById("loginTituloPrincipal")
  if (loginTitulo) loginTitulo.innerText = "Tô Me Mexendo"

  const headerTitulo = document.getElementById("headerAppTitulo")
  if (headerTitulo) headerTitulo.innerText = "Tô Me Mexendo"

  const floatNome = document.getElementById("installFloatNomeApp")
  if (floatNome) floatNome.innerText = "Tô Me Mexendo"

  const modalInstTitulo = document.getElementById("modalInstalarTitulo")
  if (modalInstTitulo) modalInstTitulo.innerText = "📲 Instale o App Tô Me Mexendo"

  document.getElementById("clinicaLoginBadge")?.classList.add("hidden")
  document.getElementById("clinicaLoginHelper")?.classList.add("hidden")

  const rodape = document.getElementById("loginRodapeTexto")
  if (rodape) rodape.innerText = "Siga @tomemexendo"

  reajustarGradesDinamicas()
}

function injetarTemaCoresClinica(corPrimaria, corDestaque) {
  const p = corPrimaria || "#ff1493"
  const d = corDestaque || "#39ff14"
  const textoSobreP = getCorContrasteTexto(p)
  const textoSobreD = getCorContrasteTexto(d)
  const rgbP = hexParaRgb(p)
  const rgbD = hexParaRgb(d)
  const gradP = gerarDegradeInteligente(p)
  const gradD = gerarDegradeInteligente(d)

  document.documentElement.style.setProperty("--pink", p)
  document.documentElement.style.setProperty("--green", d)
  document.documentElement.style.setProperty("--cor-primaria", p)
  document.documentElement.style.setProperty("--cor-destaque", d)

  let styleTag = document.getElementById("clinicaDynamicTheme")
  if (!styleTag) {
    styleTag = document.createElement("style")
    styleTag.id = "clinicaDynamicTheme"
    document.head.appendChild(styleTag)
  }

  styleTag.textContent = `
    /* 1. Botões principais e botões internos */
    .btn-login,
    .btn.green,
    .extras-green,
    .treino-dark,
    .desafio-dark,
    .btn.orange,
    .btn-salvar-rotina,
    .btn-salvar-escada,
    .btn-video-escada,
    #btnSalvarPesoSemanalHome {
      background: ${gradP} !important;
      color: ${textoSobreP} !important;
      border: 1.5px solid ${d} !important;
      box-shadow: 0 4px 14px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.28) !important;
    }

    /* 2. Cards da Home (Dieta, Treino, Desafio, Extras) com degradê */
    .home-category {
      background: ${gradP} !important;
      color: ${textoSobreP} !important;
      border: 2px solid ${d} !important;
      box-shadow: 0 8px 20px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
    }

    .home-category .category-title,
    .home-category .category-description {
      color: ${textoSobreP} !important;
    }

    /* 3. Banner ROTINA PERSONALIZADA com degradê da Cor de Destaque (d) */
    .rotina-hero-btn {
      background: ${gradD} !important;
      color: ${textoSobreD} !important;
      border: 2px solid ${p} !important;
      box-shadow: 0 8px 22px rgba(${rgbD.r}, ${rgbD.g}, ${rgbD.b}, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
    }

    .rotina-hero-btn strong,
    .rotina-hero-btn small,
    .rotina-hero-btn > span {
      color: ${textoSobreD} !important;
    }

    /* Tag superior da Rotina Personalizada invertida na Cor Principal (p) para máximo contraste */
    .rotina-hero-btn .rotina-hero-tag {
      background: ${gradP} !important;
      color: ${textoSobreP} !important;
      font-weight: 800 !important;
      padding: 3px 8px !important;
      border-radius: 6px !important;
      display: inline-block !important;
      letter-spacing: 0.4px !important;
    }

    /* 4. PASSO A PASSO, ATIVAR INCENTIVO e PREENCHER MEU DIÁRIO na Cor Principal (p) */
    [onclick*="abrirModalNotificacoes"],
    .dual-card.pink-card,
    #enablePush,
    .dual-card.orange-card,
    #home_diario {
      background: ${gradP} !important;
      color: ${textoSobreP} !important;
      border: 1.5px solid ${d} !important;
      box-shadow: 0 6px 18px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
    }

    [onclick*="abrirModalNotificacoes"] strong,
    [onclick*="abrirModalNotificacoes"] small,
    [onclick*="abrirModalNotificacoes"] span:not(.dual-badge):not(#homeInboxCount),
    .dual-card.pink-card strong,
    .dual-card.pink-card small,
    .dual-card.pink-card span:not(.dual-badge):not(#homeInboxCount),
    #enablePush strong,
    #enablePush small,
    #enablePush span,
    .dual-card.orange-card strong,
    .dual-card.orange-card small,
    .dual-card.orange-card span,
    #home_diario strong,
    #home_diario small,
    #home_diario span {
      color: ${textoSobreP} !important;
    }

    /* 5. Card PRECISO DE AJUDA na Cor de Destaque (d) */
    #home_whatsapp {
      background: ${gradD} !important;
      color: ${textoSobreD} !important;
      border: 1.5px solid ${p} !important;
      box-shadow: 0 6px 18px rgba(${rgbD.r}, ${rgbD.g}, ${rgbD.b}, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22) !important;
    }

    #home_whatsapp strong,
    #home_whatsapp small,
    #home_whatsapp span {
      color: ${textoSobreD} !important;
    }

    /* 6. Botões Voltar e abas ativas */
    .btn.blue,
    .rotina-sub-tab.active,
    .acad-tab-btn.active,
    .turno-btn.active,
    .install-tab.active {
      background: ${gradD} !important;
      color: ${textoSobreD} !important;
      border-color: ${d} !important;
    }

    /* 7. Botões flutuantes */
    .install-float-btn,
    .suporte-rotina-float {
      background: ${gradP} !important;
      color: ${textoSobreP} !important;
      border: 1.5px solid ${d} !important;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3) !important;
    }
    .install-float-btn strong,
    .install-float-btn span,
    .suporte-rotina-float span,
    .suporte-rotina-float strong {
      color: ${textoSobreP} !important;
    }

    /* 8. Badges e número das notificações (contraste garantido em qualquer cor) */
    #bellBadge,
    #homeInboxCount,
    .bell-badge,
    .dual-badge,
    .escada-badge,
    .rotina-meta-badge {
      background: ${d} !important;
      background-color: ${d} !important;
      color: ${textoSobreD} !important;
      font-weight: 900 !important;
      border: 1px solid rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.25) !important;
    }

    .rotina-escada-destaque {
      border-color: ${p} !important;
    }
    .rotina-escada-pill,
    .rotina-escada-link,
    .rotina-escada-label {
      color: ${p} !important;
    }

    /* 9. Badge Acesso Exclusivo no Login com alto contraste */
    .clinica-badge-login {
      background: rgba(${rgbD.r}, ${rgbD.g}, ${rgbD.b}, 0.14) !important;
      border: 1.5px solid ${d} !important;
      color: ${d} !important;
      padding: 8px 12px !important;
      border-radius: 10px !important;
      font-weight: 700 !important;
      font-size: 12.5px !important;
      margin-bottom: 12px !important;
      text-align: center !important;
      line-height: 1.35 !important;
    }
  `
}

function aplicarVisualClinica(clinica) {
  if (!clinica) return
  clinicaAtivaConfig = clinica

  try {
    localStorage.setItem(CLINICA_VISUAL_CACHE_KEY, JSON.stringify(clinica))
  } catch {}

  injetarTemaCoresClinica(clinica.cor_primaria, clinica.cor_destaque)

  if (clinica.logo_url) {
    ;["loginLogoImg", "headerLogoImg", "bloqueioLogoImg"].forEach(id => {
      const img = document.getElementById(id)
      if (img) img.src = clinica.logo_url
    })
  }

  const nomeCli = clinica.nome || "Tô Me Mexendo"
  const loginTitulo = document.getElementById("loginTituloPrincipal")
  if (loginTitulo) loginTitulo.innerText = nomeCli

  const loginSub = document.querySelector("#login .subtitle, #login p")
  if (loginSub && loginSub.innerText.includes("AJUSTADO PARA A SUA REALIDADE")) {
    loginSub.innerText = "Treino, Dieta, Incentivo e Acompanhamento: AJUSTADO PARA A SUA REALIDADE 💪✨"
  }

  const headerTitulo = document.getElementById("headerAppTitulo")
  if (headerTitulo) headerTitulo.innerText = nomeCli

  const floatNome = document.getElementById("installFloatNomeApp")
  if (floatNome) floatNome.innerText = nomeCli

  const modalInstTitulo = document.getElementById("modalInstalarTitulo")
  if (modalInstTitulo) modalInstTitulo.innerText = `📲 Instale o App ${nomeCli}`

  const badge = document.getElementById("clinicaLoginBadge")
  if (badge) {
    badge.innerText = `🏥 Acesso Exclusivo • ${nomeCli}`
    badge.classList.remove("hidden")
  }

  const helper = document.getElementById("clinicaLoginHelper")
  if (helper) helper.classList.remove("hidden")

  const rodape = document.getElementById("loginRodapeTexto")
  if (rodape) rodape.innerText = `${nomeCli} • Tecnologia Tô Me Mexendo`
}

function reajustarGradesDinamicas() {
  /* 1. Linha superior (PASSO A PASSO + ATIVAR INCENTIVO) */
  const topDual = document.getElementById("homeTopDual")
  if (topDual) {
    const botoesVisiveis = Array.from(topDual.children).filter(el => !el.classList.contains("hidden"))
    if (botoesVisiveis.length === 0) {
      topDual.classList.add("hidden")
    } else {
      topDual.classList.remove("hidden")
      topDual.style.gridTemplateColumns = botoesVisiveis.length === 1 ? "1fr" : "1fr 1fr"
    }
  }

  /* 2. Bloco SEU DIA A DIA AQUI (título + botão Rotina Personalizada) */
  const btnRotina = document.getElementById("btn_abrir_rotina")
  const tituloDiaADia = document.getElementById("tituloDiaADiaHome")
  if (tituloDiaADia && btnRotina) {
    tituloDiaADia.classList.toggle("hidden", btnRotina.classList.contains("hidden"))
  }

  /* 3. Grade principal (SUA DIETA, SEU TREINO, DESAFIO, EXTRAS) */
  const mainGrid = document.getElementById("homeMainGrid")
  const tituloConteudo = document.getElementById("tituloConteudoCompletoHome")
  if (mainGrid) {
    const todosCards = Array.from(mainGrid.children)
    todosCards.forEach(c => {
      c.style.gridColumn = ""
    })

    const visiveis = todosCards.filter(el => !el.classList.contains("hidden"))

    if (visiveis.length === 0) {
      mainGrid.classList.add("hidden")
      tituloConteudo?.classList.add("hidden")
    } else {
      mainGrid.classList.remove("hidden")
      tituloConteudo?.classList.remove("hidden")

      if (visiveis.length === 1) {
        mainGrid.style.gridTemplateColumns = "1fr"
      } else {
        mainGrid.style.gridTemplateColumns = "1fr 1fr"
        if (visiveis.length === 3) {
          visiveis[2].style.gridColumn = "1 / -1"
        }
      }
    }
  }

  /* 4. Check-in de treino dentro da Rotina (só exibe se Escada da Constância estiver ativa) */
  const escadaAtiva = !clinicaAtivaConfig || clinicaAtivaConfig.libera_escada !== false
  const boxCheckTreinoRotina = document.querySelector("#rotinaTreinoBody .rotina-treino-check-box")
  if (boxCheckTreinoRotina) {
    boxCheckTreinoRotina.classList.toggle("hidden", !escadaAtiva)
  }
}

function aplicarPermissoesModulosClinica(clinica) {
  if (!clinica) return

  const toggleVisibilidade = (ids, liberado) => {
    ids.forEach(id => {
      const el = document.getElementById(id)
      if (!el) return
      if (liberado === false) el.classList.add("hidden")
      else el.classList.remove("hidden")
    })
  }

  toggleVisibilidade(["menu_dieta", "rotinaDietaAccordion"], clinica.libera_dieta)
  toggleVisibilidade(["menu_treino", "rotinaTreinoAccordion"], clinica.libera_treino)
  toggleVisibilidade(["cardTreinoCasaWrapper", "cardTreino5MinWrapper"], clinica.libera_treino_casa)
  toggleVisibilidade(["cardTreinoAcademiaWrapper"], clinica.libera_treino_academia)
  toggleVisibilidade(["btn_abrir_rotina"], clinica.libera_rotina)
  toggleVisibilidade(["menu_extras"], clinica.libera_extras)
  toggleVisibilidade(["cardEscadaExtrasWrapper", "rotinaEscadaCard"], clinica.libera_escada)
  toggleVisibilidade(["btn_biblioteca_extras"], clinica.libera_biblioteca_extras)
  toggleVisibilidade(["cardAulasExtrasWrapper"], clinica.libera_aulas_extras)
  toggleVisibilidade(["incentive_group", "incentive_group2"], clinica.libera_grupo_interacao)
  toggleVisibilidade(["notice_group"], clinica.libera_grupo_avisos)
  toggleVisibilidade(["menu_desafio"], clinica.libera_desafio)
  toggleVisibilidade(["home_diario", "diario"], clinica.libera_registre_pontos)

  const liberaIncentivo = clinica.libera_incentivo !== false && clinica.libera_notificacoes !== false
  toggleVisibilidade(["enablePush"], liberaIncentivo)

  const cardPeso = document.getElementById("moduloPesoSemanalCard")
  if (cardPeso) {
    if (clinica.modulo_peso_semanal === true) {
      cardPeso.classList.remove("hidden")
      carregarHistoricoPesoSemanal()
    } else {
      cardPeso.classList.add("hidden")
    }
  }

  reajustarGradesDinamicas()
}

async function buscarClinicaPorCodigo(codigo) {
  const cod = (codigo || "").trim().toUpperCase()
  if (!cod) return null
  const { data } = await supabase
    .from("clinicas")
    .select("*")
    .eq("codigo_parceiro", cod)
    .eq("ativa", true)
    .maybeSingle()
  return data || null
}

async function inicializarClinicaUrlOuCache() {
  const params = new URLSearchParams(window.location.search)
  const codigoUrl = (params.get("clinica") || "").trim().toUpperCase()

  if (codigoUrl) {
    const clinica = await buscarClinicaPorCodigo(codigoUrl)
    if (clinica) {
      aplicarVisualClinica(clinica)
      return clinica
    }
  }

  try {
    const salvo = JSON.parse(localStorage.getItem(CLINICA_VISUAL_CACHE_KEY) || "null")
    if (salvo?.codigo_parceiro) {
      aplicarVisualClinica(salvo)
      buscarClinicaPorCodigo(salvo.codigo_parceiro).then(atualizada => {
        if (atualizada) aplicarVisualClinica(atualizada)
      })
      return salvo
    }
  } catch {}

  return null
}

/* ---------------- MÓDULO EXTRA: ACOMPANHAMENTO SEMANAL DE PESO ---------------- */

function getChavePesoSemanal() {
  return `tmm_peso_semanal_${currentUser?.id || "anon"}`
}

function carregarHistoricoPesoSemanal() {
  const listaEl = document.getElementById("listaHistoricoPesoHome")
  if (!listaEl) return
  let registros = []
  try {
    registros = JSON.parse(localStorage.getItem(getChavePesoSemanal()) || "[]")
  } catch {}

  if (!registros.length) {
    listaEl.innerHTML = `<small style="color:#64748b; font-size:11.5px;">Nenhum peso registrado ainda.</small>`
    return
  }

  listaEl.innerHTML = registros
    .slice(0, 6)
    .map((r, i) => {
      const ant = registros[i + 1]
      let diffHtml = ""
      if (ant) {
        const diff = +(r.peso - ant.peso).toFixed(1)
        if (diff < 0) diffHtml = `<span style="color:#16a34a; font-weight:bold;"> (${diff} kg)</span>`
        else if (diff > 0) diffHtml = `<span style="color:#d97706;"> (+${diff} kg)</span>`
      }
      return `<div style="display:flex; justify-content:space-between; font-size:12px; padding:5px 8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; margin-top:4px; color:#0f172a;">
        <span>📅 ${formatarDataBR(r.data)}</span>
        <span><strong>${r.peso} kg</strong>${diffHtml}</span>
      </div>`
    })
    .join("")
}

window.salvarPesoSemanalHome = () => {
  const input = document.getElementById("inputPesoSemanalHome")
  const peso = parseFloat((input?.value || "").replace(",", "."))
  if (!peso || peso < 30 || peso > 300) {
    alert("Digite um peso válido em kg (ex: 68.5).")
    return
  }

  let registros = []
  try {
    registros = JSON.parse(localStorage.getItem(getChavePesoSemanal()) || "[]")
  } catch {}

  const hoje = getDataHojeISO()
  const idxHoje = registros.findIndex(r => r.data === hoje)
  if (idxHoje >= 0) registros[idxHoje].peso = peso
  else registros.unshift({ data: hoje, peso })

  localStorage.setItem(getChavePesoSemanal(), JSON.stringify(registros))
  if (input) input.value = ""
  carregarHistoricoPesoSemanal()
  alert("✅ Peso registrado com sucesso!")
}

/* ---------------- WHATSAPP COMERCIAL ---------------- */

function abrirWhatsappComercial() {
  if (clinicaAtivaConfig?.whatsapp_suporte && currentUser?.origem_clinica) {
    const numCli = clinicaAtivaConfig.whatsapp_suporte.replace(/\D/g, "")
    const msgCli = clinicaAtivaConfig.whatsapp_mensagem ||
      `Oi! Sou paciente da ${clinicaAtivaConfig.nome} e gostaria de renovar/continuar com o app.`
    window.open(`https://wa.me/${numCli}?text=${encodeURIComponent(msgCli)}`, "_blank")
    return
  }
  const url = `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(MSG_WHATSAPP_COMERCIAL)}`
  window.open(url, "_blank")
}
window.abrirWhatsappComercial = abrirWhatsappComercial

/* ---------------- VERIFICAÇÃO DE CONVITE E SESSÃO AO ABRIR ---------------- */

async function inicializarTelaInicial() {
  const clinica = await inicializarClinicaUrlOuCache()
  const params = new URLSearchParams(window.location.search)
  const convite = params.get("convite")

  if (!clinica && convite === CODIGO_CONVITE_VALIDO) {
    document.getElementById("login")?.classList.add("hidden")
    document.getElementById("cadastroTeste")?.classList.remove("hidden")
  }

  try {
    const userSalvo = JSON.parse(localStorage.getItem("user") || "null")
    if (userSalvo?.id) {
      const { data: todosUsers } = await supabase.from("users").select("*").eq("id", userSalvo.id)
      const userAtualizado = todosUsers?.[0]
      if (userAtualizado) {
        if (isTesteExpirado(userAtualizado)) {
          mostrarTelaBloqueio(userAtualizado)
        } else {
          await entrarNoApp(userAtualizado)
        }
      }
    }
  } catch {}
}

function voltarParaLoginNormal() {
  window.history.replaceState({}, document.title, window.location.pathname)
  document.getElementById("cadastroTeste")?.classList.add("hidden")
  document.getElementById("login")?.classList.remove("hidden")
}
window.voltarParaLoginNormal = voltarParaLoginNormal

inicializarTelaInicial()

/* ---------------- VERIFICA EXPIRAÇÃO DO TESTE ---------------- */

function isTesteExpirado(user) {
  if (!user) return false
  if (user.status === "bloqueado") return true
  if (user.data_expiracao && (user.status === "teste" || user.origem_clinica)) {
    return new Date() > new Date(user.data_expiracao)
  }
  return false
}

function mostrarTelaBloqueio(user = currentUser) {
  document.getElementById("login").style.display = "none"
  document.getElementById("cadastroTeste")?.classList.add("hidden")
  document.getElementById("app").classList.add("hidden")
  document.getElementById("telaBloqueio")?.classList.remove("hidden")

  if (clinicaAtivaConfig && user?.origem_clinica) {
    const tit = document.getElementById("bloqueioTitulo")
    if (tit) tit.innerText = `Seu acesso pela ${clinicaAtivaConfig.nome} encerrou 🔒`
  }
}

/* ---------------- AUTOCADASTRO TESTE 30 DIAS ---------------- */

async function cadastrarTeste() {
  if (clinicaAtivaConfig) {
    voltarParaLoginNormal()
    return
  }

  const nomeInput = document.getElementById("cadNome").value.trim()
  const ultimos4 = document.getElementById("cadWhatsapp").value.replace(/\D/g, "")

  if (!nomeInput || nomeInput.length < 2) {
    alert("Digite seu primeiro nome.")
    return
  }

  if (ultimos4.length !== 4) {
    alert("Digite exatamente os 4 últimos dígitos do seu WhatsApp.")
    return
  }

  const btn = document.getElementById("btnCadastrarTeste")
  btn.disabled = true
  btn.innerText = "LIBERANDO ACESSO..."

  try {
    const { data: todosUsers } = await supabase
      .from("users")
      .select("*")

    const userExistente = todosUsers?.find(u =>
      normalizeText(u.name) === normalizeText(nomeInput) &&
      String(u.phone).trim() === ultimos4
    )

    if (userExistente) {
      if (isTesteExpirado(userExistente)) {
        mostrarTelaBloqueio(userExistente)
        return
      } else {
        window.history.replaceState({}, document.title, window.location.pathname)
        await entrarNoApp(userExistente)
        return
      }
    }

    const expiraEm = new Date()
    expiraEm.setDate(expiraEm.getDate() + 30)

    const { data: novoUser, error } = await supabase
      .from("users")
      .insert([{
        name: nomeInput,
        phone: ultimos4,
        status: "teste",
        data_expiracao: expiraEm.toISOString()
      }])
      .select()
      .single()

    if (error || !novoUser) {
      alert("Não foi possível ativar agora. Tente novamente.")
      btn.disabled = false
      btn.innerText = "LIBERAR MEUS 30 DIAS GRÁTIS"
      return
    }

    window.history.replaceState({}, document.title, window.location.pathname)
    await entrarNoApp(novoUser)
  } catch (err) {
    console.error(err)
    alert("Erro de conexão. Tente novamente.")
    btn.disabled = false
    btn.innerText = "LIBERAR MEUS 30 DIAS GRÁTIS"
  }
}
window.cadastrarTeste = cadastrarTeste

/* ---------------- LOGIN NORMAL + CLÍNICAS ---------------- */

async function login() {
  const nomeBruto = document.getElementById("nome").value.trim()
  const nome = normalizeText(nomeBruto)
  const codigo = document.getElementById("codigo").value.replace(/\D/g, "").trim()

  if (!nome || codigo.length !== 4) {
    alert("Digite seu primeiro nome e os 4 últimos dígitos do WhatsApp.")
    return
  }

  const clinicaAtual = clinicaAtivaConfig || (await inicializarClinicaUrlOuCache())

  const { data, error } = await supabase
    .from("users")
    .select("*")

  if (error) {
    alert("Erro de conexão. Tente novamente.")
    return
  }

  let user = data?.find(u =>
    normalizeText(u.name) === nome &&
    String(u.phone).trim() === codigo
  )

  if (!user && clinicaAtual) {
    if (clinicaAtual.modelo_plano === "lote" && (clinicaAtual.creditos_disponiveis || 0) <= 0) {
      alert(`As vagas disponíveis da ${clinicaAtual.nome} esgotaram. Fale com a recepção da clínica.`)
      return
    }

    const diasAcesso = parseInt(clinicaAtual.dias_acesso_paciente, 10) || 30
    const expiraEm = new Date()
    expiraEm.setDate(expiraEm.getDate() + diasAcesso)
    expiraEm.setHours(23, 59, 59, 999)

    const { data: novoUser, error: errInsert } = await supabase
      .from("users")
      .insert([{
        name: nomeBruto,
        phone: codigo,
        status: "ativo",
        origem_clinica: clinicaAtual.codigo_parceiro,
        data_expiracao: expiraEm.toISOString()
      }])
      .select()
      .single()

    if (errInsert || !novoUser) {
      alert("Não foi possível liberar seu acesso agora. Tente novamente.")
      return
    }

    if (clinicaAtual.modelo_plano === "lote") {
      await supabase
        .from("clinicas")
        .update({ creditos_disponiveis: Math.max(0, clinicaAtual.creditos_disponiveis - 1) })
        .eq("id", clinicaAtual.id)
    }

    user = novoUser
  }

  if (!user) {
    alert("Usuário não encontrado")
    return
  }

  if (clinicaAtual && user.status === "teste") {
    const diasAcesso = parseInt(clinicaAtual.dias_acesso_paciente, 10) || 30
    const expiraEm = new Date()
    expiraEm.setDate(expiraEm.getDate() + diasAcesso)
    expiraEm.setHours(23, 59, 59, 999)

    const { data: convertido } = await supabase
      .from("users")
      .update({
        status: "ativo",
        origem_clinica: clinicaAtual.codigo_parceiro,
        data_expiracao: user.data_expiracao || expiraEm.toISOString()
      })
      .eq("id", user.id)
      .select()
      .single()

    if (convertido) user = convertido
  }

  if (isTesteExpirado(user)) {
    mostrarTelaBloqueio(user)
    return
  }

  await entrarNoApp(user)
}

/* ---------------- FLUXO UNIFICADO DE ENTRADA NO APP ---------------- */

async function entrarNoApp(user) {
  if (user.origem_clinica) {
    const cliUser = await buscarClinicaPorCodigo(user.origem_clinica)
    if (cliUser) aplicarVisualClinica(cliUser)
  } else {
    limparVisualClinica()
  }

  currentUser = user
  localStorage.setItem("user", JSON.stringify(user))

  try {
    if (window.OneSignal && user?.id) {
      OneSignal.login(String(user.id))
      syncNotifications(user)
    }
  } catch (e) {
    console.log("OneSignal erro:", e)
  }

  await supabase
    .from("access_logs")
    .insert([{
      user_name: user.name,
      user_phone: user.phone
    }])

  document.getElementById("login").style.display = "none"
  document.getElementById("cadastroTeste")?.classList.add("hidden")
  document.getElementById("telaBloqueio")?.classList.add("hidden")
  document.getElementById("app").classList.remove("hidden")
  document.getElementById("userName").innerText = user.name
  document.getElementById("userName2").innerText = user.name

  await loadContent()
  aplicarRegrasDePlano(user)
  renderDashboard(user)
  setupNavigation(user)
  if (clinicaAtivaConfig && user.origem_clinica) {
    aplicarPermissoesModulosClinica(clinicaAtivaConfig)
  }
  await carregarEscadaConstancia(user)
  inicializarRotinaNaPratica(user)
  await atualizarCentralNotificacoes(user)
}

/* ---------------- REGRAS VISUAIS DE PLANO (TESTE VS ATIVO) ---------------- */

function aplicarRegrasDePlano(user) {
  const isTeste = user.status === "teste" && !user.origem_clinica

  const bannerTeste = document.getElementById("bannerTesteStatus")
  const avisoTreino = document.getElementById("avisoTreinoTeste")
  const badgeCadeado = document.getElementById("badgeCadeadoAulas")
  const cardAulasWrapper = document.getElementById("cardAulasExtrasWrapper")
  const badgeCadeadoDesafio = document.getElementById("badgeCadeadoDesafio")
  const menuDesafioBtn = document.getElementById("menu_desafio")

  if (isTeste) {
    bannerTeste?.classList.remove("hidden")
    avisoTreino?.classList.remove("hidden")
    badgeCadeado?.classList.remove("hidden")
    cardAulasWrapper?.classList.add("vip-locked-card")
    badgeCadeadoDesafio?.classList.remove("hidden")
    menuDesafioBtn?.classList.add("vip-locked-card")

    if (user.data_expiracao) {
      const diasRestantes = Math.max(0, Math.ceil((new Date(user.data_expiracao) - new Date()) / (1000 * 60 * 60 * 24)))
      const textoDias = document.getElementById("textoDiasRestantes")
      if (textoDias) {
        textoDias.innerText = `⏳ Teste grátis: restam ${diasRestantes} dia${diasRestantes === 1 ? "" : "s"}`
      }
    }

    const descCasa = document.getElementById("descTreinoCasa")
    const descAcad = document.getElementById("descTreinoAcademia")
    if (descCasa) descCasa.innerText = "Playlist exclusiva de 30 treinos para fazer em casa"
    if (descAcad) descAcad.innerText = "Ficha base completa para seus treinos na academia"
  } else {
    bannerTeste?.classList.add("hidden")
    avisoTreino?.classList.add("hidden")
    badgeCadeado?.classList.add("hidden")
    cardAulasWrapper?.classList.remove("vip-locked-card")
    badgeCadeadoDesafio?.classList.add("hidden")
    menuDesafioBtn?.classList.remove("vip-locked-card")
  }
}

/* ---------------- CENTRAL DE NOTIFICAÇÕES (SALVA NO USUÁRIO + CAMPANHAS) ---------------- */

let notificacoesAtuais = []

function getNotifConcluidas(user) {
  if (!user || !Array.isArray(user.passos_concluidos)) return []
  return user.passos_concluidos
}

async function marcarNotifConcluida(user, notifId) {
  if (!user?.id) return
  const lista = [...getNotifConcluidas(user)]

  if (!lista.includes(notifId)) {
    lista.push(notifId)
    user.passos_concluidos = lista
    localStorage.setItem("user", JSON.stringify(user))

    await supabase
      .from("users")
      .update({ passos_concluidos: lista })
      .eq("id", user.id)
  }
}

function extrairUltimos4Lista(lista = []) {
  if (!Array.isArray(lista)) return []
  return lista
    .map(item => String(item).replace(/\D/g, "").slice(-4))
    .filter(d => d.length === 4)
}

async function buscarNotificacoesCampanhaUsuario(user) {
  try {
    const agoraIso = new Date().toISOString()
    const { data, error } = await supabase
      .from("notificacoes_site")
      .select("*")
      .eq("ativa", true)
      .lte("data_inicio", agoraIso)
      .gte("data_fim", agoraIso)
      .order("created_at", { ascending: false })

    if (error || !data) return []

    const userIdStr = String(user?.id || "")
    const phoneUser4 = String(user?.phone || "").replace(/\D/g, "").slice(-4)
    const isTeste = user?.status === "teste" && !user?.origem_clinica

    return data.filter(n => {
      const idsExcluir = Array.isArray(n.usuarios_excluir) ? n.usuarios_excluir.map(String) : []
      const idsIncluir = Array.isArray(n.usuarios_incluir) ? n.usuarios_incluir.map(String) : []
      const excluir4 = extrairUltimos4Lista(n.telefones_excluir)
      const incluir4 = extrairUltimos4Lista(n.telefones_incluir)

      if (userIdStr && idsExcluir.includes(userIdStr)) return false
      if (idsExcluir.length === 0 && phoneUser4 && excluir4.includes(phoneUser4)) return false

      if (n.publico === "teste") return isTeste
      if (n.publico === "ativos") return !isTeste

      if (["especificos", "acesso_ativo", "sumidos", "inativos", "nunca"].includes(n.publico)) {
        if (userIdStr && idsIncluir.includes(userIdStr)) return true
        if (n.publico === "especificos" && phoneUser4 && incluir4.includes(phoneUser4)) return true
        return false
      }

      return true
    })
  } catch (err) {
    console.error("Erro ao buscar notificações do site:", err)
    return []
  }
}

async function atualizarCentralNotificacoes(user) {
  const concluidas = getNotifConcluidas(user)
  const lista = []
  const cli = user?.origem_clinica ? clinicaAtivaConfig : null

  const campanhas = await buscarNotificacoesCampanhaUsuario(user)
  campanhas.forEach(camp => {
    const campId = `camp_${camp.id}`
    const jaClicou = concluidas.includes(campId)

    if (camp.sumir_ao_clicar && jaClicou) return

    lista.push({
      id: campId,
      titulo: camp.titulo,
      desc: camp.descricao,
      destaque: Boolean(camp.destaque),
      concluida: jaClicou,
      acao: () => {
        if (!camp.destino) return
        if (camp.tipo_acao === "tela") {
          showSectionGlobal?.(camp.destino)
        } else {
          window.open(camp.destino, "_blank")
        }
      }
    })
  })

  if (user.status === "teste" && !user.origem_clinica && user.data_expiracao) {
    const diasRestantes = Math.ceil((new Date(user.data_expiracao) - new Date()) / (1000 * 60 * 60 * 24))
    if (diasRestantes <= 5) {
      lista.push({
        id: "reta_final_teste",
        titulo: `⏳ Faltam ${Math.max(1, diasRestantes)} dias do seu teste!`,
        desc: "Toque aqui para garantir a condição especial de aluno ativo.",
        destaque: true,
        concluida: concluidas.includes("reta_final_teste"),
        acao: () => abrirWhatsappComercial()
      })
    }
  }

  const passosOnboarding = [
    {
      id: "passo_grupo",
      titulo: "1) Entre no grupo de interação",
      desc: "Receba motivação diária e interaja com a galera",
      liberado: !cli || cli.libera_grupo_interacao !== false,
      acao: () => {
        if (contentData["incentive_group"]?.link) {
          window.open(contentData["incentive_group"].link, "_blank")
        }
      }
    },
    {
      id: "passo_treino",
      titulo: "2) Acesse seu treino",
      desc: "Veja seu treino de casa ou academia agora",
      liberado: !cli || cli.libera_treino !== false,
      acao: () => showSectionGlobal?.("treinoSection")
    },
    {
      id: "passo_dieta",
      titulo: "3) Acesse sua dieta",
      desc: "Escolha seu cardápio calculado pelo seu peso",
      liberado: !cli || cli.libera_dieta !== false,
      acao: () => showSectionGlobal?.("dietaSection")
    },
    {
      id: "passo_notificacoes",
      titulo: "4) Ative as notificações",
      desc: "Receba lembretes diários para não esquecer de cuidar de você",
      liberado: !cli || (cli.libera_incentivo !== false && cli.libera_notificacoes !== false),
      acao: () => enablePush()
    },
    {
      id: "passo_escada",
      titulo: "5) Acesse a Escada da Constância",
      desc: "Marque seu primeiro degrau hoje",
      liberado: !cli || cli.libera_escada !== false,
      acao: () => {
        origemEscada = "homeSection"
        showSectionGlobal?.("escadaSection")
      }
    }
  ]

  passosOnboarding
    .filter(p => p.liberado)
    .forEach(p => {
      lista.push({
        ...p,
        concluida: concluidas.includes(p.id)
      })
    })

  notificacoesAtuais = lista

  const pendentes = lista.filter(n => !n.concluida).length
  const badge = document.getElementById("bellBadge")
  const homeCount = document.getElementById("homeInboxCount")
  const homeSub = document.getElementById("homeInboxSubtitle")

  if (badge) {
    badge.innerText = pendentes
    if (pendentes > 0) badge.classList.remove("hidden")
    else badge.classList.add("hidden")
  }

  if (homeCount) homeCount.innerText = pendentes > 0 ? pendentes : "✓"
  if (homeSub) {
    homeSub.innerText = pendentes > 0
      ? `${pendentes} passo${pendentes > 1 ? "s" : ""} pendente${pendentes > 1 ? "s" : ""}`
      : "Tudo concluído! ✓"
  }
}

function abrirModalNotificacoes() {
  renderizarListaNotificacoes()
  document.getElementById("modalNotificacoes")?.classList.remove("hidden")
}

function fecharModalNotificacoes() {
  document.getElementById("modalNotificacoes")?.classList.add("hidden")
}

function renderizarListaNotificacoes() {
  const container = document.getElementById("listaNotificacoesInternas")
  if (!container) return

  container.innerHTML = notificacoesAtuais.map((item, index) => `
    <button class="notif-item ${item.concluida ? "done" : ""} ${item.destaque ? "alert-item" : ""}" onclick="executarNotificacao(${index})">
      <div class="notif-item-text">
        <strong>${item.titulo}</strong>
        <small>${item.desc}</small>
      </div>
      <span class="notif-item-status">${item.concluida ? "✅" : "›"}</span>
    </button>
  `).join("")
}

async function executarNotificacao(index) {
  const item = notificacoesAtuais[index]
  if (!item || !currentUser) return

  await marcarNotifConcluida(currentUser, item.id)
  fecharModalNotificacoes()
  item.acao()
  await atualizarCentralNotificacoes(currentUser)
}

window.abrirModalNotificacoes = abrirModalNotificacoes
window.fecharModalNotificacoes = fecharModalNotificacoes
window.executarNotificacao = executarNotificacao

function fecharModalVipLock() {
  document.getElementById("modalVipLock")?.classList.add("hidden")
}
window.fecharModalVipLock = fecharModalVipLock

/* ---------------- LOGOUT ---------------- */

function logout() {
  localStorage.removeItem("user")
  localStorage.removeItem(CLINICA_VISUAL_CACHE_KEY)
  location.reload()
}

/* ---------------- CONTENT ---------------- */

async function loadContent() {
  const { data, error } = await supabase
    .from("content")
    .select("*")

  if (error) {
    console.error(error)
    return
  }

  const map = {}
  data.forEach(item => {
    map[item.type] = item
  })

  contentData = map
}

/* ---------------- UTILITÁRIO YOUTUBE PLAYLIST ---------------- */

function extrairPlaylistUrlYoutube(url = "") {
  if (!url) return { embed: "", playlistPage: "" }
  try {
    const u = new URL(url)
    const listId = u.searchParams.get("list")
    if (listId) {
      return {
        embed: `https://www.youtube.com/embed/videoseries?list=${listId}&rel=0&playsinline=1`,
        playlistPage: `https://www.youtube.com/playlist?list=${listId}`
      }
    }
    const videoId = u.searchParams.get("v") || (u.hostname.includes("youtu.be") ? u.pathname.slice(1) : "")
    if (videoId) {
      return {
        embed: `https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1`,
        playlistPage: url
      }
    }
  } catch (e) {
    console.log("Erro URL YouTube:", e)
  }
  return { embed: url, playlistPage: url }
}

function extrairVideoIdYoutube(url = "") {
  if (!url) return ""
  try {
    const u = new URL(url)
    if (u.hostname.includes("youtu.be")) return u.pathname.replace("/", "").split("?")[0]
    if (u.pathname.includes("/shorts/")) return u.pathname.split("/shorts/")[1]?.split("?")[0] || ""
    return u.searchParams.get("v") || ""
  } catch {
    return ""
  }
}

/* ---------------- DASHBOARD ---------------- */

function renderDashboard(user) {
  const isTeste = user?.status === "teste" && !user?.origem_clinica

  const abrirSuporteClinicaOuPadrao = () => {
    if (clinicaAtivaConfig?.whatsapp_suporte && user?.origem_clinica) {
      const num = clinicaAtivaConfig.whatsapp_suporte.replace(/\D/g, "")
      const msg = clinicaAtivaConfig.whatsapp_mensagem ||
        `Oi! Sou ${user.name} (${clinicaAtivaConfig.nome}) e preciso de ajuda.`
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank")
      return
    }
    if (contentData["whatsapp"]?.link) {
      window.open(contentData["whatsapp"].link, "_blank")
    }
  }

  const bind = (id, key) => {
    const el = document.getElementById(id)
    if (!el) return

    el.onclick = () => {
      if (key === "whatsapp") {
        abrirSuporteClinicaOuPadrao()
        return
      }
      if (contentData[key]?.link) {
        window.open(contentData[key].link, "_blank")
      } else {
        console.log("Link não configurado:", key)
      }
    }
  }

  /* DIETA */
  bind("diet_60", "diet_60")
  bind("diet_90", "diet_90")
  bind("diet_120", "diet_120")
  bind("diet_plus", "diet_plus")
  bind("breakfast", "breakfast")
  bind("lunch", "lunch")
  bind("dessert", "dessert")
  bind("afternoon_snack", "afternoon_snack")
  bind("dinner", "dinner")
  bind("binge_eating", "binge_eating")
  bind("rotine", "rotine")
  bind("diet_help", "whatsapp")

  /* TREINO */
  const homeWorkoutBtn = document.getElementById("home_workout")
  if (homeWorkoutBtn) {
    homeWorkoutBtn.onclick = () => {
      const rawLink = isTeste ? LINK_TREINO_CASA_TESTE : contentData["home_workout"]?.link
      if (rawLink) {
        const urls = extrairPlaylistUrlYoutube(rawLink)
        window.open(urls.playlistPage, "_blank")
      }
    }
  }

  const gymWorkoutBtn = document.getElementById("gym_workout")
  if (gymWorkoutBtn) {
    gymWorkoutBtn.onclick = () => {
      const link = isTeste ? LINK_TREINO_ACADEMIA_TESTE : contentData["gym_workout"]?.link
      if (link) window.open(link, "_blank")
    }
  }

  const quickWorkoutBtn = document.getElementById("quick_workouts")
  if (quickWorkoutBtn) {
    quickWorkoutBtn.onclick = () => {
      const rawLink = contentData["quick_workouts"]?.link
      if (rawLink) {
        const urls = extrairPlaylistUrlYoutube(rawLink)
        window.open(urls.playlistPage, "_blank")
      }
    }
  }

  bind("workout_help", "whatsapp")

  /* DESAFIO */
  bind("explication", "explication")
  bind("incentive_group2", "incentive_group")
  bind("challenge", "challenge")
  bind("ranking", "ranking")
  bind("metas", "metas")
  bind("diario", "diario")
  bind("support2", "whatsapp")

  /* EXTRAS */
  bind("incentive_group", "incentive_group")
  bind("notice_group", "notice_group")
  bind("influencer", "influencer")
  bind("support", "whatsapp")
  bind("sac", "sac")

  /* ACESSO RÁPIDO DA HOME */
  bind("home_diario", "diario")
  bind("home_whatsapp", "whatsapp")

  /* NOTIFICAÇÕES PUSH */
  const pushBtn = document.getElementById("enablePush")
  if (pushBtn) {
    pushBtn.onclick = enablePush
  }
}

/* ---------------- NAVEGAÇÃO ---------------- */

function setupNavigation(user) {
  const isTeste = user?.status === "teste" && !user?.origem_clinica

  const sections = [
    "homeSection",
    "rotinaSection",
    "dietaSection",
    "treinoSection",
    "desafioSection",
    "extrasSection",
    "aulasBibliotecaSection",
    "bibliotecaExtrasSection",
    "escadaSection"
  ]

  function showSection(sectionId) {
    sections.forEach(id => {
      const section = document.getElementById(id)
      if (!section) return

      if (id === sectionId) {
        section.classList.remove("hidden")
      } else {
        section.classList.add("hidden")
      }
    })

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    })
  }

  showSectionGlobal = showSection

  /* MENU PRINCIPAL */
  document.getElementById("btn_abrir_rotina")?.addEventListener("click", () => {
    atualizarRotinaUI()
    showSection("rotinaSection")
  })
  document.getElementById("backFromRotina")?.addEventListener("click", () => showSection("homeSection"))

  document.getElementById("menu_dieta")?.addEventListener("click", () => showSection("dietaSection"))
  document.getElementById("menu_treino")?.addEventListener("click", () => showSection("treinoSection"))
  document.getElementById("menu_desafio")?.addEventListener("click", () => {
    if (isTeste) {
      document.getElementById("modalVipLock")?.classList.remove("hidden")
      return
    }
    showSection("desafioSection")
  })
  document.getElementById("menu_extras")?.addEventListener("click", () => showSection("extrasSection"))

  /* AULAS EXTRAS (BLOQUEIA SE FOR TESTE) */
  document.getElementById("extra_classes")?.addEventListener("click", async () => {
    if (isTeste) {
      document.getElementById("modalVipLock")?.classList.remove("hidden")
      return
    }
    showSection("aulasBibliotecaSection")
    await carregarPlanilhaAulas()
    renderizarModalidades()
  })

  document.getElementById("backFromBiblioteca")?.addEventListener("click", () => {
    document.getElementById("searchAulasInput").value = ""
    if (modalidadeSelecionada) {
      renderizarModalidades()
    } else {
      showSection("treinoSection")
    }
  })

  document.getElementById("searchAulasInput")?.addEventListener("input", (e) => {
    if (modalidadeSelecionada) {
      renderizarListaAulas(e.target.value)
    } else {
      renderizarModalidades(e.target.value)
    }
  })

  document.getElementById("btn_biblioteca_extras")?.addEventListener("click", async () => {
    showSection("bibliotecaExtrasSection")
    await carregarPlanilhaExtras()
    renderizarBibliotecaExtras()
  })

  document.getElementById("backFromBibliotecaExtras")?.addEventListener("click", () => {
    document.getElementById("searchBibliotecaExtrasInput").value = ""
    showSection("extrasSection")
  })

  document.getElementById("searchBibliotecaExtrasInput")?.addEventListener("input", (e) => {
    renderizarBibliotecaExtras(e.target.value)
  })

  document.getElementById("btn_abrir_escada")?.addEventListener("click", () => {
    origemEscada = "extrasSection"
    showSection("escadaSection")
  })
  document.getElementById("backFromEscada")?.addEventListener("click", () => {
    showSection(origemEscada)
  })

  document.getElementById("btnToggleVideoEscada")?.addEventListener("click", () => {
    const box = document.getElementById("escadaVideoBox")
    const iframe = document.getElementById("escadaVideoIframe")
    const btn = document.getElementById("btnToggleVideoEscada")
    if (!box || !iframe) return

    const estaFechado = box.classList.contains("hidden")
    if (estaFechado) {
      iframe.src = iframe.dataset.src
      box.classList.remove("hidden")
      btn.innerText = "✖️ Fechar vídeo explicativo"
    } else {
      box.classList.add("hidden")
      iframe.removeAttribute("src")
      btn.innerText = "▶️ VÍDEO: ENTENDA A ESCADA DA CONSTÂNCIA"
    }
  })

  /* VOLTAR */
  document.getElementById("backFromDieta")?.addEventListener("click", () => showSection("homeSection"))
  document.getElementById("backFromTreino")?.addEventListener("click", () => showSection("homeSection"))
  document.getElementById("backFromDesafio")?.addEventListener("click", () => showSection("homeSection"))
  document.getElementById("backFromExtras")?.addEventListener("click", () => showSection("homeSection"))

  showSection("homeSection")
}

/* =========================================================
   SUA ROTINA NA PRÁTICA (HORÁRIOS, CALORIAS, DIETA E TREINO)
========================================================= */

let rotinaTurnoSelecionado = "manha"

function somarMinutosHora(horaStr, minutosAdd) {
  const [h, m] = (horaStr || "06:00").split(":").map(Number)
  let totalMin = (h * 60 + m + minutosAdd) % (24 * 60)
  if (totalMin < 0) totalMin += 24 * 60
  const hh = String(Math.floor(totalMin / 60)).padStart(2, "0")
  const mm = String(totalMin % 60).padStart(2, "0")
  return `${hh}:${mm}`
}

function calcularCaloriasPorPeso(peso) {
  const p = parseFloat(peso)
  if (!p || p <= 0) return null
  if (p < 60) return { kcal: 1400, faixa: "Menos de 60kg", contentKey: "diet_60" }
  if (p < 90) return { kcal: 1700, faixa: "60 a 90kg", contentKey: "diet_90" }
  if (p <= 120) return { kcal: 2000, faixa: "90 a 120kg", contentKey: "diet_120" }
  return { kcal: 2300, faixa: "Mais de 120kg", contentKey: "diet_plus" }
}

const PLANILHA_CARDAPIOS_ID = "1l_WiV62HxMvANDJHYQ31A-OBvrl_PC36wBVmIk3PWIk"
let cardapiosCachePorKcal = {}

function parseCSVCompleto(csvText) {
  const rows = []
  let curRow = []
  let curCell = ""
  let inQuotes = false

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        curCell += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === "," && !inQuotes) {
      curRow.push(curCell.trim())
      curCell = ""
    } else if ((ch === "\n" || ch === "\r") && !inQuotes) {
      if (ch === "\r" && csvText[i + 1] === "\n") i++
      curRow.push(curCell.trim())
      if (curRow.some(c => c !== "")) rows.push(curRow)
      curRow = []
      curCell = ""
    } else {
      curCell += ch
    }
  }
  if (curCell || curRow.length) {
    curRow.push(curCell.trim())
    if (curRow.some(c => c !== "")) rows.push(curRow)
  }
  return rows
}

function identificarChaveRefeicaoPlanilha(textoRefeicao = "") {
  const norm = normalizeText(textoRefeicao)
  if (norm.includes("cafe")) return "cafe"
  if (norm.includes("almoco")) return "almoco"
  if (norm.includes("sobremesa")) return "sobremesa"
  if (norm.includes("lanche")) return "lanche"
  if (norm.includes("jantar") || norm.includes("ceia")) return "jantar"
  return null
}

async function carregarCardapioKcal(kcal) {
  if (!kcal) return null
  if (cardapiosCachePorKcal[kcal]) return cardapiosCachePorKcal[kcal]

  const cacheKey = `cache_cardapio_${kcal}`
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) || "null")
    if (saved && Date.now() - saved.ts < 6 * 3600 * 1000 && saved.data) {
      cardapiosCachePorKcal[kcal] = saved.data
      return saved.data
    }
  } catch {}

  const abaNome = encodeURIComponent(`${kcal} kcal`)
  const url = `https://docs.google.com/spreadsheets/d/${PLANILHA_CARDAPIOS_ID}/gviz/tq?tqx=out:csv&sheet=${abaNome}`

  try {
    const res = await fetch(url)
    const csv = await res.text()
    if (csv.trim().startsWith("<!DOCTYPE") || csv.trim().startsWith("<html")) {
      return null
    }

    const linhas = parseCSVCompleto(csv)
    const agrupado = {
      cafe: { kcalInfo: "", opcoes: [] },
      almoco: { kcalInfo: "", opcoes: [] },
      sobremesa: { kcalInfo: "", opcoes: [] },
      lanche: { kcalInfo: "", opcoes: [] },
      jantar: { kcalInfo: "", opcoes: [] }
    }

    linhas.forEach(cols => {
      const refCol = cols[0] || ""
      const opcaoCol = cols[1] || ""
      const descCol = cols[2] || ""
      const qtdCol = cols[3] || ""

      const chave = identificarChaveRefeicaoPlanilha(refCol)
      if (!chave || !opcaoCol.toLowerCase().includes("op")) return

      const kcalMatch = refCol.match(/\(([^)]+)\)/)
      if (kcalMatch && !agrupado[chave].kcalInfo) {
        agrupado[chave].kcalInfo = kcalMatch[1]
      }

      agrupado[chave].opcoes.push({
        opcao: opcaoCol,
        descricao: descCol,
        quantidades: qtdCol
      })
    })

    cardapiosCachePorKcal[kcal] = agrupado
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: agrupado }))
    } catch {}

    return agrupado
  } catch (err) {
    console.error("Erro ao carregar cardápio:", err)
    return null
  }
}

function inicializarRotinaNaPratica(user) {
  if (!user) return

  const horaInput = document.getElementById("rotinaHoraAcordar")
  const pesoInput = document.getElementById("rotinaPesoAtual")

  if (horaInput) horaInput.value = user.hora_acordar || "06:00"
  if (pesoInput && user.peso_atual) pesoInput.value = user.peso_atual
  rotinaTurnoSelecionado = user.turno_treino || "manha"

  selecionarTurnoTreino(rotinaTurnoSelecionado, false)

  pesoInput?.addEventListener("input", () => atualizarBoxCaloriasRotina())
  horaInput?.addEventListener("change", () => atualizarRotinaUI())

  const btnSalvar = document.getElementById("btnSalvarRotinaPerfil")
  if (btnSalvar) {
    btnSalvar.onclick = () => salvarPerfilRotina(user)
  }

  const isTeste = user.status === "teste" && !user.origem_clinica
  const btnAcad = document.getElementById("btnAbrirLinkAcademiaCompleto")
  if (btnAcad) {
    btnAcad.onclick = () => {
      const link = isTeste ? LINK_TREINO_ACADEMIA_TESTE : contentData["gym_workout"]?.link
      if (link) window.open(link, "_blank")
    }
  }

  if (clinicaAtivaConfig && user.origem_clinica) {
    if (clinicaAtivaConfig.libera_treino_casa === false && clinicaAtivaConfig.libera_treino_academia !== false) {
      selecionarLocalTreinoRotina("academia")
    }
  }

  atualizarResumoDadosDia()
  toggleDadosDiaRotina(user.peso_atual ? "fechar" : "abrir")
  atualizarRotinaUI()
}

function selecionarTurnoTreino(turno, recalcular = true) {
  rotinaTurnoSelecionado = turno
  document.getElementById("btnTurnoManha")?.classList.toggle("active", turno === "manha")
  document.getElementById("btnTurnoNoite")?.classList.toggle("active", turno === "noite")
  if (recalcular) atualizarRotinaUI()
}
window.selecionarTurnoTreino = selecionarTurnoTreino

function atualizarBoxCaloriasRotina() {
  const pesoVal = document.getElementById("rotinaPesoAtual")?.value
  const calc = calcularCaloriasPorPeso(pesoVal)
  const valorEl = document.getElementById("rotinaKcalValor")

  if (!calc) {
    if (valorEl) valorEl.innerText = "Informe seu peso"
    return
  }

  if (valorEl) valorEl.innerText = `${calc.kcal} kcal/dia`
}

async function salvarPerfilRotina(user) {
  const hora = document.getElementById("rotinaHoraAcordar")?.value || "06:00"
  const peso = parseFloat(document.getElementById("rotinaPesoAtual")?.value) || null
  const turno = rotinaTurnoSelecionado

  const btn = document.getElementById("btnSalvarRotinaPerfil")
  const pill = document.getElementById("rotinaStatusSalvo")
  if (btn) {
    btn.disabled = true
    btn.innerText = "SALVANDO..."
  }

  const { error } = await supabase
    .from("users")
    .update({
      hora_acordar: hora,
      peso_atual: peso,
      turno_treino: turno
    })
    .eq("id", user.id)

  if (!error) {
    user.hora_acordar = hora
    user.peso_atual = peso
    user.turno_treino = turno
    currentUser = user
    localStorage.setItem("user", JSON.stringify(user))
    if (pill) pill.innerText = "✓ Salvo agora"
    atualizarResumoDadosDia()
    toggleDadosDiaRotina("fechar")
  } else {
    alert("Não foi possível salvar no momento. Verifique sua conexão.")
  }

  if (btn) {
    btn.disabled = false
    btn.innerText = "💾 SALVAR E CALCULAR MEUS HORÁRIOS"
  }

  atualizarRotinaUI()
}

function toggleOpcaoRefeicao(refIdx, opIdx) {
  const body = document.getElementById(`op-body-${refIdx}-${opIdx}`)
  const card = document.getElementById(`op-card-${refIdx}-${opIdx}`)
  if (!body || !card) return
  body.classList.toggle("hidden")
  card.classList.toggle("open")
}
window.toggleOpcaoRefeicao = toggleOpcaoRefeicao

async function atualizarRotinaUI() {
  atualizarBoxCaloriasRotina()
  atualizarResumoDadosDia()

  const horaAcordar = document.getElementById("rotinaHoraAcordar")?.value || "06:00"
  const pesoVal = document.getElementById("rotinaPesoAtual")?.value
  const calcKcal = calcularCaloriasPorPeso(pesoVal)
  const hojeStr = getDataHojeISO()
  const regHoje = (escadaEstado?.historico_checkins || []).find(item => item.data === hojeStr) || {}
  const escadaAtiva = !clinicaAtivaConfig || clinicaAtivaConfig.libera_escada !== false

  if (escadaEstado && escadaAtiva) {
    const infoNivel = ESCADA_NIVEIS[escadaEstado.nivel_atual - 1]
    const totalRef = [regHoje.cafe, regHoje.almoco, regHoje.lanche, regHoje.jantar].filter(Boolean).length
    const bateuHoje = totalRef >= infoNivel.refeicoesReq

    const titEl = document.getElementById("rotinaEscadaTitulo")
    const metaEl = document.getElementById("rotinaEscadaMetaDestaque")
    const metaResumoEl = document.getElementById("rotinaEscadaMetaResumo")
    const textosResumoPorNivel = {
      1: "Incluir 1 refeição da dieta no seu dia",
      2: "Incluir 2 refeições da dieta no seu dia",
      3: "Incluir 3 refeições da dieta no seu dia",
      4: "Incluir 4 refeições da dieta no seu dia",
      5: "4 refeições/dia + 1 treino na semana",
      6: "4 refeições/dia + 2 treinos na semana"
    }
    if (metaResumoEl) {
      metaResumoEl.innerText = textosResumoPorNivel[escadaEstado.nivel_atual] || infoNivel.metaTexto
    }
    const subEl = document.getElementById("rotinaEscadaSub")
    const badEl = document.getElementById("rotinaEscadaBadge")
    const stepsEl = document.getElementById("rotinaEscadaVisualMini")

    if (titEl) titEl.innerText = `🪜 ESCADA DA CONSTÂNCIA • DEGRAU ${escadaEstado.nivel_atual}/6`
    if (metaEl) metaEl.innerText = infoNivel.metaTexto
    if (subEl) subEl.innerText = `Feito hoje: ${totalRef}/${infoNivel.refeicoesReq} refeições`
    if (badEl) {
      badEl.innerText = bateuHoje ? "✅ Meta cumprida!" : `Falta ${Math.max(0, infoNivel.refeicoesReq - totalRef)}`
      badEl.classList.toggle("ok", bateuHoje)
    }

    if (stepsEl) {
      const rotulosCurtos = [
        "1 REF/DIA",
        "2 REF/DIA",
        "3 REF/DIA",
        "4 REF/DIA",
        "4 REF/DIA + 1 TREINO/<br>SEMANA",
        "4 REF/DIA + 2 TREINOS/<br>SEMANA"
      ]

      stepsEl.innerHTML = rotulosCurtos.map((label, i) => {
        const degrauNum = i + 1
        const isCurrent = degrauNum === escadaEstado.nivel_atual
        const isDone = degrauNum < escadaEstado.nivel_atual
        const isGoal = degrauNum === 6
        const altura = 34 + i * 11

        return `
          <div class="r-step-col">
            ${isCurrent ? `<span class="r-step-tag">SUA META</span>` : ""}
            <div class="r-step-bar ${isCurrent ? "current" : isDone ? "done" : ""} ${isGoal ? "goal-step" : ""}" style="min-height:${altura}px;">
              <span>${label}</span>
            </div>
          </div>
        `
      }).join("")
    }
  }

  const cafeFim = somarMinutosHora(horaAcordar, 180)
  const almocoIni = somarMinutosHora(horaAcordar, 300)
  const almocoFim = somarMinutosHora(horaAcordar, 450)
  const lancheIni = somarMinutosHora(horaAcordar, 540)
  const lancheFim = somarMinutosHora(horaAcordar, 690)
  const jantarIni = somarMinutosHora(horaAcordar, 750)
  const jantarFim = somarMinutosHora(horaAcordar, 900)

  const inicioTreinoNoite = somarMinutosHora(jantarFim, -180)
  const treinoHorario = rotinaTurnoSelecionado === "manha"
    ? `Entre ${horaAcordar} e ${cafeFim}`
    : `Entre ${inicioTreinoNoite} e ${jantarFim}`

  const treinoSugEl = document.getElementById("rotinaHorarioTreinoSugestao")
  if (treinoSugEl) {
    treinoSugEl.innerText = `Sugestão (${rotinaTurnoSelecionado === "manha" ? "Manhã" : "Noite"}): ${treinoHorario}`
  }

  const kcalAlvo = calcKcal ? calcKcal.kcal : 1700
  const dadosCardapio = await carregarCardapioKcal(kcalAlvo)

  const avisoPesoHtml = !calcKcal
    ? `<div style="background:#fef3c7; border:1px solid #f59e0b; color:#92400e; padding:8px 10px; border-radius:10px; font-size:11.5px; margin-bottom:10px;">
        ⚠️ Exibindo porções base de <strong>1700 kcal</strong>. Informe seu <strong>peso atual</strong> acima para calcular as quantidades exatas para você!
       </div>`
    : `<div style="background:#dcfce7; border:1px solid #22c55e; color:#166534; padding:8px 10px; border-radius:10px; font-size:11.5px; margin-bottom:10px;">
        ✅ Porções calculadas de acordo com <strong>O SEU PESO</strong>
       </div>`

  const BLOCO_MONTAR_CAFE_LANCHE = `
    <div class="montar-box">
      <div class="montar-instrucao">Escolha <strong>1 Proteína + 1 Carboidrato</strong>:</div>
      <div class="montar-grupo">
        <span class="montar-tag carb">🥖 Carboidratos</span>
        <div class="montar-chips">
          <span>Pão de forma</span><span>Pão francês</span><span>Tapioca</span>
          <span>Cuscuz</span><span>Wrap</span><span>Torradas</span>
        </div>
      </div>
      <div class="montar-grupo">
        <span class="montar-tag prot">🍳 Proteínas</span>
        <div class="montar-chips">
          <span>Ovo mexido</span><span>Frango desfiado</span><span>Patê de atum</span>
          <span>Whey Protein</span><span>Ovo cozido</span><span>Queijo + Leite</span>
        </div>
      </div>
      <div class="montar-divider">⚡ Ou monte um Lanche Rápido (1 de cada):</div>
      <div class="montar-grupo">
        <span class="montar-tag fruta">🍎 Fruta</span>
        <div class="montar-chips">
          <span>Banana</span><span>Morango</span><span>Maçã</span><span>Melão</span><span>Uva</span>
        </div>
      </div>
      <div class="montar-grupo">
        <span class="montar-tag prot">🥛 Proteína</span>
        <div class="montar-chips">
          <span>Iogurte</span><span>Leite em pó</span><span>Copo de leite</span><span>Whey</span><span>YoPRO</span>
        </div>
      </div>
      <div class="montar-grupo">
        <span class="montar-tag carb">🥣 Carboidrato</span>
        <div class="montar-chips">
          <span>Aveia</span><span>Sucrilhos</span><span>Granola</span><span>Torradas</span><span>Bolacha água e sal</span>
        </div>
      </div>
    </div>
  `

  const BLOCO_MONTAR_ALMOCO_JANTAR = `
    <div class="montar-box">
      <div class="montar-instrucao">Escolha <strong>1 Proteína + 1 Carboidrato</strong> (+ salada à vontade):</div>
      <div class="montar-grupo">
        <span class="montar-tag carb">🍚 Carboidratos</span>
        <div class="montar-chips">
          <span>Arroz e feijão</span><span>Batata</span><span>Macarrão</span>
          <span>Mandioca</span><span>Arroz</span><span>Batata doce</span>
        </div>
      </div>
      <div class="montar-grupo">
        <span class="montar-tag prot">🍗 Proteínas</span>
        <div class="montar-chips">
          <span>Filé de frango</span><span>Filé de peixe</span><span>Bife bovino</span>
          <span>Lombo suíno</span><span>Carne moída</span><span>Omelete</span>
        </div>
      </div>
    </div>
  `

  const refeicoesBase = [
    {
      chave: "cafe",
      nome: "☕ Café da Manhã",
      horario: `Entre ${horaAcordar} e ${cafeFim}`,
      feito: Boolean(regHoje.cafe),
      linkKey: "breakfast",
      montarHtml: BLOCO_MONTAR_CAFE_LANCHE
    },
    {
      chave: "almoco",
      nome: "🍽️ Almoço",
      horario: `Entre ${almocoIni} e ${almocoFim}`,
      feito: Boolean(regHoje.almoco),
      linkKey: "lunch",
      montarHtml: BLOCO_MONTAR_ALMOCO_JANTAR
    },
    {
      chave: "sobremesa",
      nome: "🍫 Sobremesa",
      horario: "Após o almoço",
      feito: null,
      linkKey: "dessert",
      montarHtml: `<div class="montar-box"><div class="montar-instrucao">Escolha uma das opções da sua tabela de sobremesas do plano.</div></div>`
    },
    {
      chave: "lanche",
      nome: "🥪 Lanche da Tarde",
      horario: `Entre ${lancheIni} e ${lancheFim}`,
      feito: Boolean(regHoje.lanche),
      linkKey: "afternoon_snack",
      montarHtml: BLOCO_MONTAR_CAFE_LANCHE
    },
    {
      chave: "jantar",
      nome: "🥗 Jantar",
      horario: `Entre ${jantarIni} e ${jantarFim}`,
      feito: Boolean(regHoje.jantar),
      linkKey: "dinner",
      montarHtml: `${BLOCO_MONTAR_ALMOCO_JANTAR}<div style="font-size:11px; color:#64748b; margin-top:6px;">💡 Se preferir lanche à noite, também pode usar as combinações do Café/Lanche.</div>`
    }
  ]

  const container = document.getElementById("rotinaRefeicoesContainer")
  if (container) {
    container.innerHTML = avisoPesoHtml + refeicoesBase.map((ref, idx) => {
      const temCheckEscada = escadaAtiva && ref.feito !== null
      const statusBadge = temCheckEscada
        ? (ref.feito ? `<span class="meal-status-tag done">✅ Feita</span>` : `<span class="meal-status-tag">Pendente</span>`)
        : (ref.feito === null ? `<span class="meal-status-tag">Opcional</span>` : "")

      const blocoPlanilha = dadosCardapio?.[ref.chave]
      const kcalRefTag = blocoPlanilha?.kcalInfo ? ` • ${blocoPlanilha.kcalInfo}` : ""

      const opcoesHtml = (blocoPlanilha?.opcoes?.length)
        ? blocoPlanilha.opcoes.map((op, opIdx) => {
            const isPrimeira = opIdx === 0
            return `
              <div id="op-card-${idx}-${opIdx}" class="meal-option-acc ${isPrimeira ? "open" : ""}">
                <button type="button" class="meal-option-header" onclick="toggleOpcaoRefeicao(${idx}, ${opIdx})">
                  <span><strong>${op.opcao}:</strong> ${op.descricao}</span>
                  <span class="op-chevron">▾</span>
                </button>
                <div id="op-body-${idx}-${opIdx}" class="meal-option-body ${isPrimeira ? "" : "hidden"}">
                  <div style="color:#334155; white-space:pre-line; font-size:12px; line-height:1.45;">${op.quantidades}</div>
                </div>
              </div>
            `
          }).join("")
        : `<div class="meal-option-box"><strong>Cardápio:</strong> Abra a tabela completa abaixo para ver as quantidades.</div>`

      const checkControls = temCheckEscada
        ? `
          <div class="rotina-check-row">
            <span>Status de hoje:</span>
            <div class="rotina-check-btns">
              <button type="button" class="r-chk-btn sim ${ref.feito ? "active" : ""}" onclick="marcarRefeicaoRotina('${ref.chave}', true)">
                ✅ Fiz
              </button>
              <button type="button" class="r-chk-btn nao" onclick="marcarRefeicaoRotina('${ref.chave}', false)">
                ❌ Não fiz
              </button>
            </div>
          </div>
        `
        : ""

      return `
        <div id="meal-card-${idx}" class="meal-acc-card ${temCheckEscada && ref.feito ? "meal-done" : ""}">
          <button type="button" class="meal-acc-btn" onclick="document.getElementById('meal-body-${idx}').classList.toggle('hidden'); document.getElementById('meal-card-${idx}').classList.toggle('open')">
            <div>
              <span class="meal-time-pill">🕒 ${ref.horario}${kcalRefTag}</span>
              <strong>${ref.nome}</strong>
            </div>
            <div class="meal-right-indicator">
              ${statusBadge}
              <span class="meal-chevron">▾</span>
            </div>
          </button>

          <div id="meal-body-${idx}" class="meal-acc-content hidden">
            ${opcoesHtml}

            <div id="slot-montar-refeicao-${ref.chave}" class="meal-montar-slot">
              <button type="button" class="meal-sub-toggle" onclick="document.getElementById('meal-sub-${idx}').classList.toggle('hidden')">
                🔄 Monte sua própria refeição (ver opções práticas) ▾
              </button>
              <div id="meal-sub-${idx}" class="meal-sub-panel hidden">
                ${ref.montarHtml}
                ${contentData[ref.linkKey]?.link ? `<a href="${contentData[ref.linkKey].link}" target="_blank" style="font-weight:800; color:#ff1493; display:inline-block; margin-top:10px; font-size:12px;">📄 +9 OPÇÕES PRONTAS PRA VOCÊ VARIAR ›</a>` : ""}
              </div>
            </div>

            ${checkControls}
          </div>
        </div>
      `
    }).join("")
  }

  const treinou = Boolean(regHoje.treino)
  document.getElementById("btnTreinoFeitoSim")?.classList.toggle("active", treinou)
  document.getElementById("btnPlaylistTreinoSim")?.classList.toggle("active", treinou)
}

function toggleRotinaAcc(bodyId) {
  const body = document.getElementById(bodyId)
  if (body) body.classList.toggle("hidden")
}
window.toggleRotinaAcc = toggleRotinaAcc

function selecionarLocalTreinoRotina(local) {
  document.getElementById("tabRotinaCasa")?.classList.toggle("active", local === "casa")
  document.getElementById("tabRotinaAcademia")?.classList.toggle("active", local === "academia")
  document.getElementById("painelRotinaCasa")?.classList.toggle("hidden", local !== "casa")
  document.getElementById("painelRotinaAcademia")?.classList.toggle("hidden", local !== "academia")

  if (local === "academia") {
    carregarFichaAcademia()
  }
}
window.selecionarLocalTreinoRotina = selecionarLocalTreinoRotina

/* =========================================================
   TREINOS EM CASA (ABAS TREINOS_SEMANA E TREINOS_5MIN)
========================================================= */

const PLANILHA_TREINOS_CASA_ID = "1Zl8fF-3FM-ONv4wEVUmAYPqynrouOX5AoOKwTws6cBo"
let treinosCasaCache = {}

async function carregarTreinosCasaAba(nomeAba) {
  if (treinosCasaCache[nomeAba]?.length > 0) return treinosCasaCache[nomeAba]

  const cacheKey = `cache_${nomeAba.toLowerCase()}`
  try {
    const cache = JSON.parse(localStorage.getItem(cacheKey) || "null")
    if (cache && Date.now() - cache.ts < 2 * 3600 * 1000 && cache.data?.length) {
      treinosCasaCache[nomeAba] = cache.data
      return cache.data
    }
  } catch {}

  const url = `https://docs.google.com/spreadsheets/d/${PLANILHA_TREINOS_CASA_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(nomeAba)}`

  try {
    const res = await fetch(url)
    const csv = await res.text()
    if (csv.trim().startsWith("<!DOCTYPE") || csv.trim().startsWith("<html")) return []

    const linhas = parseCSVCompleto(csv)
    const lista = []

    for (let i = 0; i < linhas.length; i++) {
      const col0 = linhas[i][0] || ""
      const col1 = linhas[i][1] || ""
      const col2 = linhas[i][2] || ""

      if (normalizeText(col0) === "dia" && normalizeText(col2).includes("link")) continue

      const link = col2.startsWith("http") ? col2 : (col1.startsWith("http") ? col1 : "")
      if (!link) continue

      const dia = col2.startsWith("http") ? col0 : `Treino ${lista.length + 1}`
      const titulo = col2.startsWith("http") ? col1 : col0

      lista.push({
        dia: dia || `Dia ${lista.length + 1}`,
        titulo: titulo || "Treino Tô Me Mexendo",
        link,
        videoId: extrairVideoIdYoutube(link)
      })
    }

    if (lista.length > 0) {
      treinosCasaCache[nomeAba] = lista
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: lista }))
      } catch {}
    }

    return lista
  } catch (e) {
    console.error(`Erro ao carregar aba ${nomeAba}:`, e)
    return []
  }
}

function tocarVideoTreinoNaLista(index, link, tituloTexto) {
  const wrapper = document.getElementById("playerVideoWrapper")
  const iframe = document.getElementById("rotinaVideoIframe")
  const sub = document.getElementById("playerModalSubtitulo")
  if (!wrapper || !iframe) return

  const videoId = extrairVideoIdYoutube(link)
  if (!videoId) {
    window.open(link, "_blank")
    return
  }

  iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`
  wrapper.classList.remove("hidden")
  if (sub) sub.innerText = `▶ Tocando: ${tituloTexto}`

  document.querySelectorAll(".yt-video-card").forEach((el, idx) => {
    el.classList.toggle("active", idx === index)
  })
}
window.tocarVideoTreinoNaLista = tocarVideoTreinoNaLista

async function abrirPlaylistCasaRotina(tipo) {
  const modal = document.getElementById("modalPlayerTreino")
  const wrapper = document.getElementById("playerVideoWrapper")
  const iframe = document.getElementById("rotinaVideoIframe")
  const titulo = document.getElementById("playerModalTitulo")
  const subtitulo = document.getElementById("playerModalSubtitulo")
  const bannerNome = document.getElementById("ytPlaylistNome")
  const listaContainer = document.getElementById("listaTreinosSemanaContainer")
  if (!modal || !listaContainer) return

  if (!Object.keys(contentData).length) {
    await loadContent()
  }

  const hojeStr = getDataHojeISO()
  const regHoje = (escadaEstado?.historico_checkins || []).find(item => item.data === hojeStr) || {}
  document.getElementById("btnPlaylistTreinoSim")?.classList.toggle("active", Boolean(regHoje.treino))

  const isTeste = currentUser?.status === "teste" && !currentUser?.origem_clinica
  const linkFallback = tipo === "completo"
    ? (isTeste ? LINK_TREINO_CASA_TESTE : (contentData["home_workout"]?.link || LINK_TREINO_CASA_TESTE))
    : (contentData["quick_workouts"]?.link || "")

  const urls = extrairPlaylistUrlYoutube(linkFallback)
  urlPlaylistYoutubeAtual = urls.playlistPage

  const nomeAba = tipo === "completo" ? "TREINOS_SEMANA" : "TREINOS_5MIN"
  if (titulo) titulo.innerText = tipo === "completo" ? "💪 Treino Completo pra Casa" : "⚡ Treinos de 5 Minutos"
  if (subtitulo) subtitulo.innerText = "Escolha o treino do dia abaixo"
  if (bannerNome) bannerNome.innerText = tipo === "completo" ? "TREINOS COMPLETOS DA SEMANA" : "TREINOS RÁPIDOS DE 5 MINUTOS"

  wrapper?.classList.add("hidden")
  iframe?.removeAttribute("src")

  listaContainer.innerHTML = `<p style="text-align:center; padding:16px; color:#64748b;">Carregando treinos...</p>`
  modal.classList.remove("hidden")
  document.body.style.overflow = "hidden"

  const treinos = await carregarTreinosCasaAba(nomeAba)

  if (treinos.length > 0) {
    listaContainer.innerHTML = treinos.map((item, idx) => {
      const thumbUrl = item.videoId ? `https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg` : ""
      const labelEscapada = `${item.dia} | ${item.titulo}`.replace(/'/g, "\\'")
      return `
        <button type="button" class="yt-video-card" onclick="tocarVideoTreinoNaLista(${idx}, '${item.link}', '${labelEscapada}')">
          <div class="yt-thumb-box">
            ${thumbUrl
              ? `<img src="${thumbUrl}" alt="${item.dia}" loading="lazy">`
              : `<span class="yt-thumb-fallback">${item.dia}</span>`}
          </div>
          <div class="yt-video-info">
            <span class="yt-video-day">${item.dia}</span>
            <span class="yt-video-title">${item.titulo}</span>
            <span class="yt-video-meta">Tô Me Mexendo • Toque para assistir</span>
          </div>
        </button>
      `
    }).join("")
  } else {
    listaContainer.innerHTML = `
      <div style="text-align:center; padding:24px 16px;">
        <p style="font-size:13px; color:#334155; margin-bottom:14px;">
          Toque no botão abaixo para abrir a playlist completa no YouTube:
        </p>
        <button type="button" class="btn-video-escada" onclick="abrirListaCompletaYoutubeExterno()">
          ▶️ ABRIR PLAYLIST NO YOUTUBE
        </button>
      </div>
    `
  }
}
window.abrirPlaylistCasaRotina = abrirPlaylistCasaRotina

function abrirListaCompletaYoutubeExterno() {
  if (urlPlaylistYoutubeAtual) {
    window.open(urlPlaylistYoutubeAtual, "_blank")
  }
}
window.abrirListaCompletaYoutubeExterno = abrirListaCompletaYoutubeExterno

function fecharPlaylistCasaRotina() {
  const modal = document.getElementById("modalPlayerTreino")
  const wrapper = document.getElementById("playerVideoWrapper")
  const iframe = document.getElementById("rotinaVideoIframe")

  modal?.classList.add("hidden")
  wrapper?.classList.add("hidden")
  iframe?.removeAttribute("src")
  document.body.style.overflow = ""
}
window.fecharPlaylistCasaRotina = fecharPlaylistCasaRotina

/* =========================================================
   FICHA DE ACADEMIA INTERATIVA (A, B, C + HIIT + VÍDEOS)
========================================================= */

const ACADEMIA_SHEET_ID = "1d7nTG0cpl3A1B6OKfMhha-XprzCMTw3PHuVBxHrJd8Y"
const ACADEMIA_ABAS_LISTA = ["TREINO A", "TREINO B", "TREINO C", "EXPLICAÇÕES"]
let academiaAbasCache = {}

function limparUrlGoogleRedirect(href = "") {
  if (!href) return ""
  try {
    const u = new URL(href)
    if (u.hostname.includes("google.com") && u.pathname === "/url") {
      return u.searchParams.get("q") || href
    }
  } catch {}
  return href
}

function extrairUrlsTexto(str = "") {
  const matches = str.match(/https?:\/\/[^\s"'<>]+/g)
  return matches ? [...new Set(matches)] : []
}

async function buscarDadosAbaAcademia(nomeAba) {
  if (academiaAbasCache[nomeAba]) return academiaAbasCache[nomeAba]

  const cacheKey = `cache_acad_v11_${normalizeText(nomeAba)}`
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) || "null")
    if (saved && Date.now() - saved.ts < 3 * 3600 * 1000 && saved.data?.length) {
      academiaAbasCache[nomeAba] = saved.data
      return saved.data
    }
  } catch {}

  const url = `https://docs.google.com/spreadsheets/d/${ACADEMIA_SHEET_ID}/gviz/tq?tqx=out:html&sheet=${encodeURIComponent(nomeAba)}`
  const res = await fetch(url)
  const html = await res.text()

  const doc = new DOMParser().parseFromString(html, "text/html")
  const trs = Array.from(doc.querySelectorAll("table tr"))

  if (!trs.length) {
    throw new Error("Planilha restrita ou vazia")
  }

  const rows = trs.map(tr => {
    const expanded = []
    const cells = Array.from(tr.querySelectorAll("td, th"))
    cells.forEach(td => {
      const colspan = parseInt(td.getAttribute("colspan") || "1", 10)
      const text = (td.innerText || td.textContent || "")
        .replace(/\u00a0/g, " ")
        .split("\n")
        .map(l => l.trim())
        .filter(Boolean)
        .join("\n")

      const aLinks = Array.from(td.querySelectorAll("a"))
        .map(a => limparUrlGoogleRedirect(a.getAttribute("href") || ""))
        .filter(u => u.startsWith("http"))

      const textLinks = extrairUrlsTexto(text)
      const cellObj = {
        text,
        links: [...new Set([...aLinks, ...textLinks])]
      }

      for (let c = 0; c < colspan; c++) {
        expanded.push(cellObj)
      }
    })
    return expanded
  })

  academiaAbasCache[nomeAba] = rows
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: rows }))
  } catch {}

  return rows
}

function estruturarTreinoAcademiaHTML(rows = []) {
  let mesTitulo = "TREINO DO MÊS"
  let treinoTitulo = ""
  let metodoTreino = ""
  let cadencia = ""
  let cadenciaVideo = ""
  let descanso = ""
  const notas = []
  const exercicios = []
  let avisoCircuito = ""
  let blocoHiit = null

  const blocoTopoLinhas = []
  const blocoTopoLinks = []
  let idxPrimeiroExercicio = rows.length

  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i] || []
    const textos = [...new Set(cells.map(c => c.text).filter(Boolean))]
    if (!textos.length) continue

    if (/^EXERC[IÍ]CIO\s*1\b/i.test(textos[0]) || textos.some(t => /^EXERC[IÍ]CIO\s*1\b/i.test(t))) {
      idxPrimeiroExercicio = i
      break
    }

    textos.forEach(t => {
      t.split("\n").forEach(sub => {
        const limpo = sub.trim()
        if (limpo && !blocoTopoLinhas.includes(limpo)) blocoTopoLinhas.push(limpo)
      })
    })
    blocoTopoLinks.push(...cells.flatMap(c => c.links))
  }

  const textoTopoFull = blocoTopoLinhas.join(" \n ")

  const matchMes = textoTopoFull.match(/((?:T[ÔO]\s*ME\s*MEXENDO\s*)?ACADEMIA\s+TREINO\s+DE\s+[A-ZÇÃÕÁÉÍÓÚ]+)/i)
  if (matchMes) mesTitulo = matchMes[1].trim()

  const matchTreino = textoTopoFull.match(/(TREINO\s+[A-Z]\b[^\n]*?)(?=\s+M[ÉE]TODO|\s+CAD[ÊE]NCIA|\s+DESCANSO|\n|$)/i)
  if (matchTreino) {
    treinoTitulo = matchTreino[1].trim()
  }

  const matchMetodoTopo = textoTopoFull.match(/M[ÉE]TODO\s*[:\-]?\s*([A-ZÇÃÕÁÉÍÓÚ0-9 ]+?)(?=\s+CAD[ÊE]NCIA|\n|$)/i)
  if (matchMetodoTopo && !/CAD[ÊE]NCIA/i.test(matchMetodoTopo[1])) {
    metodoTreino = matchMetodoTopo[1].trim()
  }

  const matchCadNum = textoTopoFull.match(/CAD[ÊE]NCIA[\s\S]{0,60}?(\b\d{4}\b|\bCONTROLADA\b|\bCADENCIADA\b|\bLENTA\b)/i)
  if (matchCadNum) {
    cadencia = matchCadNum[1].trim()
  } else {
    const idxCadLinha = blocoTopoLinhas.findIndex(l => /CAD[ÊE]NCIA/i.test(l))
    if (idxCadLinha !== -1) {
      for (let k = idxCadLinha + 1; k < blocoTopoLinhas.length; k++) {
        const cand = blocoTopoLinhas[k]
        if (!/DESCANSO|V[ÍI]DEO|AQUECIMENTO|ALONGAMENTO|CARDIO/i.test(cand)) {
          cadencia = cand
          break
        }
      }
    }
  }

  const matchDesc = textoTopoFull.match(/DESCANSO(?:\s+ENTRE\s+S[ÉE]RIES)?[\s\S]{0,40}?\b((?:De\s+)?\d+[^\n]{3,45}?(?:minutos?|segundos?|seg|min))/i)
  if (matchDesc) {
    descanso = matchDesc[1].trim()
  } else {
    const idxDescLinha = blocoTopoLinhas.findIndex(l => /DESCANSO/i.test(l))
    if (idxDescLinha !== -1) {
      for (let k = idxDescLinha + 1; k < blocoTopoLinhas.length; k++) {
        const cand = blocoTopoLinhas[k]
        if (!/V[ÍI]DEO|AQUECIMENTO|ALONGAMENTO|CARDIO/i.test(cand) && cand !== cadencia) {
          descanso = cand
          break
        }
      }
    }
  }

  cadenciaVideo = [...new Set(blocoTopoLinks)][0] || ""

  blocoTopoLinhas.forEach(l => {
    if (/^(AQUECIMENTO|ALONGAMENTO|CARDIO):/i.test(l) && !notas.includes(l)) {
      notas.push(l)
    }
  })

  for (let i = idxPrimeiroExercicio; i < rows.length; i++) {
    const cells = rows[i] || []
    const textosUnicos = [...new Set(cells.map(c => c.text).filter(Boolean))]
    const linhaUpper = textosUnicos.join(" | ").toUpperCase()

    if (!textosUnicos.length) continue

    if (linhaUpper.includes("VOLTAS DO CIRCUITO") || linhaUpper.includes("VOLTAS NO CIRCUITO")) {
      avisoCircuito = textosUnicos[0].trim()
      continue
    }

    if (linhaUpper.includes("HIIT") && !/^TREINO [A-Z]\b/i.test(textosUnicos[0] || "")) {
      let escolha = ""
      let specsHiit = []
      const extrasHiit = []
      const linksHiit = []

      for (let h = i + 1; h < rows.length; h++) {
        const rH = rows[h] || []
        linksHiit.push(...rH.flatMap(c => c.links))

        const tH = [...new Set(rH.map(c => c.text).filter(Boolean))]
        if (!tH.length) continue
        if (/^EXERC[IÍ]CIO\s*\d+/i.test(tH[0])) break

        const joinedH = tH.join(" ").toUpperCase()
        if (joinedH.includes("ESCOLHA UMA OP")) continue

        if (joinedH.includes("AQUEC") && (joinedH.includes("TIROS") || joinedH.includes("DESCANSO"))) {
          const valsH = [...new Set((rows[h + 1] || []).map(c => c.text).filter(Boolean))]
          specsHiit = tH.map((label, idxSpec) => ({
            label: label.replace(/:$/, "").trim(),
            valor: valsH[idxSpec] || "-"
          }))
          h++
          continue
        }

        const limpo = tH
          .join(" — ")
          .replace(/https?:\/\/\S+/g, "")
          .replace(/▶️\s*V[ÍI]DEO(\s*DE\s*EXECU[ÇC][ÃA]O)?/gi, "")
          .replace(/\s+/g, " ")
          .trim()

        if (!limpo || limpo === "—" || limpo === "-") continue

        if (!escolha && (joinedH.includes("ESTEIRA") || joinedH.includes("BIKE") || joinedH.includes("ELÍPTICO") || joinedH.includes("ELIPTICO"))) {
          escolha = limpo
        } else {
          extrasHiit.push(limpo)
        }
      }

      blocoHiit = {
        titulo: textosUnicos[0].replace(/https?:\/\/\S+/g, "").trim(),
        escolha,
        specs: specsHiit,
        extras: [...new Set(extrasHiit)],
        links: [...new Set(linksHiit)]
      }
      break
    }

    if (/^EXERC[IÍ]CIO\s*\d+/i.test(textosUnicos[0] || "")) {
      const labelEx = textosUnicos[0]
      const metadeHeader = Math.ceil(cells.length / 2)

      let nomeEx = ""
      let nomeSub = ""
      let linhaNomeIdx = i + 1

      for (let k = i + 1; k < Math.min(i + 4, rows.length); k++) {
        const rowCand = rows[k] || []
        const candUnicos = [...new Set(rowCand.map(c => c.text).filter(Boolean))]
        if (candUnicos.length && candUnicos[0] !== labelEx) {
          const esqTextos = [...new Set(rowCand.slice(0, metadeHeader).map(c => c.text).filter(Boolean))]
          const dirTextos = [...new Set(rowCand.slice(metadeHeader).map(c => c.text).filter(t => t && !esqTextos.includes(t)))]

          nomeEx = esqTextos[0] || candUnicos[0] || ""
          nomeSub = dirTextos[0] || (candUnicos.length > 1 ? candUnicos[candUnicos.length - 1] : "")
          linhaNomeIdx = k
          break
        }
      }

      let videosEx = []
      let videosSub = []
      let metodoEx = ""
      let metodoVideo = ""
      let trabalha = ""
      let series = ""
      let reps = ""

      for (let j = linhaNomeIdx + 1; j < Math.min(linhaNomeIdx + 15, rows.length); j++) {
        const r = rows[j] || []
        const rUnicos = [...new Set(r.map(c => c.text).filter(Boolean))]
        const rJoined = rUnicos.join(" ").toUpperCase()

        if (
          /^EXERC[IÍ]CIO\s*\d+/i.test(rUnicos[0] || "") ||
          rJoined.includes("TREINO HIIT") ||
          rJoined.includes("VOLTAS DO CIRCUITO") ||
          rJoined.includes("VOLTAS NO CIRCUITO")
        ) break

        if (rJoined.includes("MÉTODO") || rJoined.includes("METODO")) {
          metodoVideo = r.flatMap(c => c.links)[0] || metodoVideo
          const textoMetodoBruto = rUnicos
            .join("\n")
            .replace(/https?:\/\/\S+/g, "")
            .replace(/▶️\s*V[ÍI]DEO[^\n]*/gi, "")
            .trim()

          const semPrefixo = textoMetodoBruto.replace(/^M[ÉE]TODO\s*[:\-]?\s*/i, "").trim()
          if (semPrefixo.length > 0) {
            metodoEx = `MÉTODO: ${semPrefixo.replace(/\n+/g, " ")}`
          } else {
            const proxM = [...new Set((rows[j + 1] || []).map(c => c.text).filter(Boolean))]
            const valProxM = (proxM[0] || "").replace(/https?:\/\/\S+/g, "").trim()
            if (valProxM) metodoEx = `MÉTODO: ${valProxM}`
          }
          continue
        }

        if (rJoined.includes("VÍDEO") || rJoined.includes("VIDEO") || rJoined.includes("HTTP") || /\d+\s*(SEG|REPETI[ÇC][ÕO]ES|REPS?)/i.test(rJoined)) {
          const metade = Math.ceil(r.length / 2)
          videosEx.push(...r.slice(0, metade).flatMap(c => c.links))
          videosSub.push(...r.slice(metade).flatMap(c => c.links))

          const repCircuitoMatch = r.map(c => c.text).join(" ").match(/(\d+\s*(?:seg(?:undos?)?\s*de\s*execu[çc][ãa]o|repeti[çc][õo]es|reps?))/i)
          if (repCircuitoMatch) reps = repCircuitoMatch[1].trim()
        }

        if (rJoined.includes("TRABALHA")) {
          const valRow = rows[j + 1] || []
          const vals = [...new Set(valRow.map(c => c.text).filter(Boolean))]
          trabalha = vals[0] || "-"
          series = vals[1] || "-"
          reps = vals[2] || reps || "-"
        }
      }

      const videosSubLimpos = [...new Set(videosSub)].filter(link => link !== metodoVideo)

      exercicios.push({
        label: labelEx,
        nome: nomeEx.replace(/https?:\/\/\S+/g, "").trim(),
        substituicao: nomeSub.replace(/https?:\/\/\S+/g, "").trim(),
        videosEx: [...new Set(videosEx)],
        videosSub: videosSubLimpos,
        metodo: metodoEx,
        metodoVideo,
        trabalha,
        series,
        reps
      })
    }
  }

  const ehCircuito = Boolean(avisoCircuito) || normalizeText(metodoTreino).includes("circuito")
  const voltasTexto = avisoCircuito
    ? (avisoCircuito.match(/(\d+\s*voltas?)/i)?.[1] || avisoCircuito)
    : "4 voltas"

  exercicios.forEach(ex => {
    if (!ex.trabalha) ex.trabalha = ehCircuito ? "Abdômen / Core" : "Geral"
    if (!ex.series) ex.series = ehCircuito ? voltasTexto : "-"
    if (!ex.reps) ex.reps = "-"
  })

  return { mesTitulo, treinoTitulo, metodoTreino, cadencia, cadenciaVideo, descanso, notas, exercicios, avisoCircuito, blocoHiit }
}

function selecionarAbaAcademia(nomeAba, btnEl) {
  document.querySelectorAll(".acad-tab-btn").forEach(b => b.classList.remove("active"))
  if (btnEl) btnEl.classList.add("active")
  carregarFichaAcademia(nomeAba)
}
window.selecionarAbaAcademia = selecionarAbaAcademia

function abrirVideoExercicioAcademia(url, tituloEx) {
  const modal = document.getElementById("modalPlayerTreino")
  const wrapper = document.getElementById("playerVideoWrapper")
  const iframe = document.getElementById("rotinaVideoIframe")
  const titulo = document.getElementById("playerModalTitulo")
  const subtitulo = document.getElementById("playerModalSubtitulo")
  const listaContainer = document.getElementById("listaTreinosSemanaContainer")

  const videoId = extrairVideoIdYoutube(url)
  if (!modal || !iframe || !videoId) {
    window.open(url, "_blank")
    return
  }

  urlPlaylistYoutubeAtual = url
  if (titulo) titulo.innerText = "🎬 Execução do Exercício"
  if (subtitulo) subtitulo.innerText = tituloEx || "Assista a execução correta"
  iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`
  wrapper?.classList.remove("hidden")
  if (listaContainer) {
    listaContainer.innerHTML = `
      <div style="text-align:center; padding:14px;">
        <button type="button" class="btn-video-escada" onclick="window.open('${url}', '_blank')">
          ▶️ Abrir vídeo direto no YouTube
        </button>
      </div>
    `
  }
  modal.classList.remove("hidden")
  document.body.style.overflow = "hidden"
}
window.abrirVideoExercicioAcademia = abrirVideoExercicioAcademia

async function carregarFichaAcademia(nomeAbaSolicitada = "TREINO A") {
  const container = document.getElementById("fichaAcademiaContainer")
  const tabsRow = document.getElementById("acadTabsContainer")
  if (!container) return

  const abaAlvo = nomeAbaSolicitada || "TREINO A"

  if (tabsRow) {
    tabsRow.style.gridTemplateColumns = `repeat(${Math.min(ACADEMIA_ABAS_LISTA.length, 3)}, 1fr)`
    tabsRow.innerHTML = ACADEMIA_ABAS_LISTA.map(nome => {
      const isAtiva = normalizeText(nome) === normalizeText(abaAlvo)
      return `
        <button type="button" class="acad-tab-btn ${isAtiva ? "active" : ""}" onclick="selecionarAbaAcademia('${nome}', this)">
          ${nome}
        </button>
      `
    }).join("")
  }

  container.innerHTML = `<p style="text-align:center; font-size:12px; color:#64748b; padding:16px;">Carregando ${abaAlvo}...</p>`

  try {
    const rows = await buscarDadosAbaAcademia(abaAlvo)

    if (normalizeText(abaAlvo).includes("explicac") || normalizeText(abaAlvo).includes("informac")) {
      const paragrafos = [...new Set(
        rows
          .map(r => [...new Set(r.map(c => c.text).filter(Boolean))].join(" • "))
          .filter(Boolean)
      )]
      container.innerHTML = `
        <div class="acad-notas-box">
          ${paragrafos.map(p => `<p>• ${p}</p>`).join("")}
        </div>
      `
      return
    }

    const treino = estruturarTreinoAcademiaHTML(rows)

    const headerHtml = `
      <div class="acad-header-card">
        <small>${treino.mesTitulo}</small>
        <h4>${treino.treinoTitulo || abaAlvo}</h4>
        <div class="acad-meta-grid ${treino.metodoTreino ? "tres-colunas" : ""}">
          ${treino.metodoTreino ? `
            <div>
              <strong>Método</strong>
              <span>${treino.metodoTreino}</span>
            </div>
          ` : ""}
          <div>
            <strong>Cadência</strong>
            <span>${treino.cadencia || "-"}</span>
            ${treino.cadenciaVideo ? `<button type="button" class="acad-btn-video" style="margin-top:6px;" onclick="abrirVideoExercicioAcademia('${treino.cadenciaVideo}', 'Cadência (${treino.cadencia || "Execução"})')">▶️ Vídeo</button>` : ""}
          </div>
          <div>
            <strong>Descanso</strong>
            <span>${treino.descanso || "-"}</span>
          </div>
        </div>
      </div>
    `

    const notasHtml = treino.notas.length
      ? `<div class="acad-notas-box">${treino.notas.map(n => `<p>${n}</p>`).join("")}</div>`
      : ""

    const exerciciosHtml = treino.exercicios.map((ex, idx) => {
      const nomeEsc = ex.nome
        .replace(/[\r\n]+/g, " ")
        .replace(/['"]/g, "")
        .replace(/\s+/g, " ")
        .trim()
      const btnsVideoEx = ex.videosEx.map((v, vIdx) => `
        <button type="button" class="acad-btn-video" onclick="abrirVideoExercicioAcademia('${v}', '${nomeEsc}')">
          ▶️ Vídeo ${ex.videosEx.length > 1 ? vIdx + 1 : "execução"}
        </button>
      `).join("")

      const temSub = ex.substituicao && ex.substituicao.toLowerCase() !== "pedir no suporte"
      const btnsVideoSub = ex.videosSub.map((v, vIdx) => `
        <button type="button" class="acad-btn-video" style="margin-top:6px;" onclick="abrirVideoExercicioAcademia('${v}', 'Substituição: ${nomeEsc}')">
          ▶️ Vídeo substituição ${ex.videosSub.length > 1 ? vIdx + 1 : ""}
        </button>
      `).join("")

      return `
        <div id="acad-ex-card-${idx}" class="acad-ex-card">
          <div class="acad-ex-top">
            <span class="acad-ex-badge">${ex.label}</span>
            <label class="acad-ex-check">
              <input type="checkbox" onchange="document.getElementById('acad-ex-card-${idx}').classList.toggle('feito', this.checked)">
              Feito
            </label>
          </div>

          <div class="acad-ex-nome">${ex.nome}</div>

          <div class="acad-ex-actions">
            ${btnsVideoEx}
            ${temSub ? `<button type="button" class="acad-btn-sub" onclick="document.getElementById('acad-sub-${idx}').classList.toggle('hidden')">🔄 Ver substituição ▾</button>` : ""}
          </div>

          ${temSub ? `
            <div id="acad-sub-${idx}" class="acad-sub-box hidden">
              <strong>Substituição:</strong><br>
              <span>${ex.substituicao}</span><br>
              ${btnsVideoSub}
            </div>
          ` : ""}

          ${ex.metodo ? `
            <div class="acad-metodo-bar">
              <span>⚡ ${ex.metodo}</span>
              ${ex.metodoVideo ? `<button type="button" class="acad-btn-video" onclick="abrirVideoExercicioAcademia('${ex.metodoVideo}', '${ex.metodo}')">▶️ Vídeo método</button>` : ""}
            </div>
          ` : ""}

          <div class="acad-specs-grid">
            <div><strong>Trabalha</strong>${ex.trabalha}</div>
            <div><strong>Séries</strong>${ex.series}</div>
            <div><strong>Repetições</strong>${ex.reps}</div>
          </div>
        </div>
      `
    }).join("")

    const circuitoHtml = treino.avisoCircuito ? `
      <div style="background:#dcfce7; border:1.5px solid #16a34a; color:#14532d; text-align:center; font-weight:800; font-size:13px; padding:11px; border-radius:12px; margin-bottom:12px; letter-spacing:0.4px;">
        🔁 ${treino.avisoCircuito}
      </div>
    ` : ""

    const hiitHtml = treino.blocoHiit ? `
      <div class="acad-hiit-card">
        <div class="acad-hiit-badge">🔥 PROTOCOLO FINAL • ${treino.blocoHiit.titulo}</div>
        ${treino.blocoHiit.escolha ? `
          <p style="margin:6px 0 10px; font-size:13px;">
            <strong>Escolha uma opção:</strong> ${treino.blocoHiit.escolha}
          </p>
        ` : ""}
        ${treino.blocoHiit.specs?.length ? `
          <div style="display:grid; grid-template-columns:repeat(${treino.blocoHiit.specs.length}, 1fr); gap:6px; background:rgba(255,255,255,0.08); padding:9px 6px; border-radius:10px; text-align:center; margin-bottom:10px;">
            ${treino.blocoHiit.specs.map(s => `
              <div>
                <div style="font-size:10px; opacity:0.8; text-transform:uppercase; font-weight:700;">${s.label}</div>
                <div style="font-size:13px; font-weight:800; margin-top:2px;">${s.valor}</div>
              </div>
            `).join("")}
          </div>
        ` : ""}
        ${(treino.blocoHiit.extras || []).map(l => `<p>• ${l}</p>`).join("")}
        ${treino.blocoHiit.links.map((lk, i) => `
          <button type="button" class="acad-btn-video" style="margin-top:8px;" onclick="abrirVideoExercicioAcademia('${lk}', 'Treino HIIT')">
            ▶️ Vídeo explicativo HIIT ${treino.blocoHiit.links.length > 1 ? i + 1 : ""}
          </button>
        `).join("")}
      </div>
    ` : ""

    container.innerHTML = headerHtml + notasHtml + exerciciosHtml + circuitoHtml + hiitHtml
  } catch (err) {
    console.error("Erro ficha academia:", err)
    container.innerHTML = `<p style="text-align:center; font-size:12px; color:#dc2626;">Não foi possível carregar automaticamente. Verifique se a planilha está como "Qualquer pessoa com o link".</p>`
  }
}

function abrirEscadaPelaRotina() {
  origemEscada = "rotinaSection"
  showSectionGlobal?.("escadaSection")
}
window.abrirEscadaPelaRotina = abrirEscadaPelaRotina

async function marcarRefeicaoRotina(chave, fez) {
  if (!currentUser || !escadaEstado) return
  const mapIds = {
    cafe: "chkCafe",
    almoco: "chkAlmoco",
    lanche: "chkLanche",
    jantar: "chkJantar"
  }
  const chk = document.getElementById(mapIds[chave])
  if (chk) chk.checked = fez
  await salvarCheckinEscada(currentUser)
  atualizarRotinaUI()
}
window.marcarRefeicaoRotina = marcarRefeicaoRotina

async function marcarTreinoRotina(fez) {
  if (!currentUser || !escadaEstado) return
  const chk = document.getElementById("escadaTreinouHoje")
  if (chk) chk.checked = fez
  await salvarCheckinEscada(currentUser)
  atualizarRotinaUI()
}
window.marcarTreinoRotina = marcarTreinoRotina

function toggleEscadaRotina() {
  const body = document.getElementById("rotinaEscadaExpandBody")
  const card = document.getElementById("rotinaEscadaCard")
  if (!body || !card) return
  body.classList.toggle("hidden")
  card.classList.toggle("open")
}
window.toggleEscadaRotina = toggleEscadaRotina

function toggleDadosDiaRotina(forcarEstado = null) {
  const body = document.getElementById("rotinaDadosExpandBody")
  const card = document.getElementById("rotinaDadosCard")
  if (!body || !card) return

  if (forcarEstado === "fechar") {
    body.classList.add("hidden")
    card.classList.remove("open")
  } else if (forcarEstado === "abrir") {
    body.classList.remove("hidden")
    card.classList.add("open")
  } else {
    body.classList.toggle("hidden")
    card.classList.toggle("open")
  }
}
window.toggleDadosDiaRotina = toggleDadosDiaRotina

function atualizarResumoDadosDia() {
  const hora = document.getElementById("rotinaHoraAcordar")?.value || "06:00"
  const pesoVal = document.getElementById("rotinaPesoAtual")?.value
  const calc = calcularCaloriasPorPeso(pesoVal)
  const turnoTxt = rotinaTurnoSelecionado === "manha" ? "Manhã" : "Noite"
  const resumoEl = document.getElementById("rotinaDadosResumo")

  if (resumoEl) {
    const pesoParte = calc ? `${pesoVal}kg (${calc.kcal} kcal)` : "Informe seu peso"
    resumoEl.innerText = `⏰ ${hora} • ⚖️ ${pesoParte} • 🏋️ ${turnoTxt}`
  }
}

function abrirSuporteIndividualRotina() {
  if (clinicaAtivaConfig?.whatsapp_suporte && currentUser?.origem_clinica) {
    const numCli = clinicaAtivaConfig.whatsapp_suporte.replace(/\D/g, "")
    const msgCli = clinicaAtivaConfig.whatsapp_mensagem ||
      `Oi! Sou ${currentUser.name} (${clinicaAtivaConfig.nome}) e gostaria de pedir um ajuste individual na minha rotina.`
    window.open(`https://wa.me/${numCli}?text=${encodeURIComponent(msgCli)}`, "_blank")
    return
  }

  const nome = currentUser?.name || "Aluno(a)"
  const peso = document.getElementById("rotinaPesoAtual")?.value || "não informado"
  const hora = document.getElementById("rotinaHoraAcordar")?.value || "06:00"
  const calc = calcularCaloriasPorPeso(peso)
  const kcalTxt = calc ? `${calc.kcal} kcal` : "a definir"

  const texto = `Oi Tainan! Sou ${nome} e estou na tela Sua Rotina na Prática. Gostaria de pedir um ajuste individual (Peso: ${peso}kg | Meta: ${kcalTxt} | Acordo às: ${hora}).`
  window.open(`https://wa.me/${WHATSAPP_SUPORTE_INDIVIDUAL}?text=${encodeURIComponent(texto)}`, "_blank")
}
window.abrirSuporteIndividualRotina = abrirSuporteIndividualRotina

/* ---------------- ONE SIGNAL ---------------- */

async function syncNotifications(user) {
  try {
    if (!window.OneSignal || !user?.id) return

    let playerId = null
    let tentativas = 0

    while (!playerId && tentativas < 5) {
      playerId = OneSignal.User.PushSubscription.id
      if (!playerId) {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
      tentativas++
    }

    const notificationsEnabled = OneSignal.User.PushSubscription.optedIn
    if (!playerId) return

    await supabase
      .from("user_devices")
      .upsert({
        user_id: user.id,
        onesignal_player_id: playerId,
        status: "active",
        notifications_enabled: notificationsEnabled,
        updated_at: new Date()
      })
  } catch (err) {
    console.log("Erro sincronização:", err)
  }
}

async function enablePush() {
  try {
    const permission = await OneSignal.Notifications.requestPermission()

    if (permission === "denied" || Notification.permission === "denied") {
      showBlockedMessage()
      return
    }

    setTimeout(async () => {
      const playerId = OneSignal.User.PushSubscription.id
      const notificationsEnabled = OneSignal.User.PushSubscription.optedIn
      if (!playerId) return

      localStorage.setItem("onesignal_player_id", playerId)
      const user = JSON.parse(localStorage.getItem("user"))
      if (!user) return

      const { error } = await supabase
        .from("user_devices")
        .upsert({
          user_id: user.id,
          onesignal_player_id: playerId,
          status: "active",
          notifications_enabled: notificationsEnabled,
          updated_at: new Date()
        })

      if (!error) alert("INCENTIVO ATIVADO 🔔")
    }, 1500)
  } catch (err) {
    console.error("Erro push:", err)
  }
}

function showBlockedMessage() {
  document.getElementById("pushBlockedMsg")?.classList.remove("hidden")
}

window.login = login
window.logout = logout

/* ---------------- PLANILHA DE AULAS EXTRAS (COM CACHE DE 6H) ---------------- */

const PLANILHA_AULAS_CSV_URL = "https://docs.google.com/spreadsheets/d/1Zl8fF-3FM-ONv4wEVUmAYPqynrouOX5AoOKwTws6cBo/gviz/tq?tqx=out:csv&sheet=BASE_APP"

const ICONES_MODALIDADES = {
  "GLOBAL": "🔥", "SEM IMPACTO": "👟", "HIIT": "⚡", "PERNA+GLUTEO": "🍑",
  "SUPERIORES": "💪", "GAP": "🦵", "CARDIO": "❤️‍🔥", "RITBOX": "👊",
  "ABDÔMEN": "🧱", "ALONGAMENTO": "🧘‍♀️", "PILATES": "🌿", "ZUMBA": "💃",
  "FITDANCE": "🎶", "VACUUM": "🌬️", "YOGA": "🕉️", "STEP": "🪜",
  "GLOBAL MOVE": "🏃‍♀️", "SUPRA MOVE": "🚀", "BALLET FIT": "🩰"
}

let modalidadesData = []
let modalidadeSelecionada = null

async function carregarPlanilhaAulas() {
  if (modalidadesData.length > 0) return

  try {
    const cache = JSON.parse(localStorage.getItem("cache_aulas_extras") || "null")
    if (cache && Date.now() - cache.ts < 6 * 3600 * 1000 && cache.data?.length) {
      modalidadesData = cache.data
      return
    }
  } catch {}

  const container = document.getElementById("modalidadesContainer")
  container.innerHTML = `<p style="grid-column:1/-1; text-align:center;">Carregando aulas...</p>`

  try {
    const res = await fetch(PLANILHA_AULAS_CSV_URL)
    const csv = await res.text()

    if (csv.trim().startsWith("<!DOCTYPE") || csv.trim().startsWith("<html")) {
      container.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#dc2626;">A planilha ainda está restrita.</p>`
      return
    }

    const linhas = csv.split(/\r?\n/).map(l =>
      l.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, "").trim())
    )

    const linhaCabecalhoIdx = linhas.findIndex(l =>
      l.some(cel => cel.toUpperCase() === "GLOBAL")
    )

    if (linhaCabecalhoIdx === -1) return

    const cabecalho = linhas[linhaCabecalhoIdx]
    const resultado = []

    for (let col = 0; col < cabecalho.length; col += 2) {
      const nome = cabecalho[col]
      if (!nome) continue

      const aulas = []
      for (let row = linhaCabecalhoIdx + 1; row < linhas.length; row++) {
        const codigo = linhas[row][col] || ""
        const link = linhas[row][col + 1] || ""
        if (codigo && link.startsWith("http")) {
          aulas.push({ codigo, link })
        }
      }

      resultado.push({
        nome,
        icone: ICONES_MODALIDADES[nome.toUpperCase()] || "🏋️‍♀️",
        aulas
      })
    }

    modalidadesData = resultado
    try {
      localStorage.setItem("cache_aulas_extras", JSON.stringify({ ts: Date.now(), data: resultado }))
    } catch {}
  } catch (err) {
    console.error("Erro planilha:", err)
  }
}

function renderizarModalidades(filtro = "") {
  modalidadeSelecionada = null
  document.getElementById("bibliotecaMainTitle").innerText = "💃🏻🧘🏻 AULAS EXTRAS"
  document.getElementById("backFromBiblioteca").innerText = "← VOLTAR"
  const search = document.getElementById("searchAulasInput")
  search.placeholder = "Buscar modalidade (ex: HIIT, Pilates, Zumba)..."

  const modContainer = document.getElementById("modalidadesContainer")
  const aulasContainer = document.getElementById("aulasListaContainer")
  modContainer.classList.remove("hidden")
  aulasContainer.classList.add("hidden")

  const filtradas = modalidadesData.filter(m =>
    normalizeText(m.nome).includes(normalizeText(filtro))
  )

  modContainer.innerHTML = filtradas.map(m => `
    <button class="modalidade-card" onclick="abrirModalidade('${m.nome}')">
      <span class="modalidade-icon">${m.icone}</span>
      <span class="modalidade-nome">${m.nome}</span>
      <span class="modalidade-count">${m.aulas.length} aulas</span>
    </button>
  `).join("")
}

function abrirModalidade(nome) {
  const mod = modalidadesData.find(m => m.nome === nome)
  if (!mod) return
  modalidadeSelecionada = mod
  document.getElementById("bibliotecaMainTitle").innerText = `${mod.icone} ${mod.nome}`
  document.getElementById("backFromBiblioteca").innerText = "← VOLTAR PARA MODALIDADES"
  const search = document.getElementById("searchAulasInput")
  search.value = ""
  search.placeholder = `Buscar aula em ${mod.nome}...`

  document.getElementById("modalidadesContainer").classList.add("hidden")
  document.getElementById("aulasListaContainer").classList.remove("hidden")
  renderizarListaAulas()
}

function renderizarListaAulas(filtro = "") {
  if (!modalidadeSelecionada) return
  const aulasContainer = document.getElementById("aulasListaContainer")
  const filtradas = modalidadeSelecionada.aulas.filter(a =>
    normalizeText(a.codigo).includes(normalizeText(filtro))
  )

  aulasContainer.innerHTML = filtradas.length
    ? filtradas.map(a => `
        <div class="aula-row">
          <div class="aula-row-info">
            <span class="aula-row-code">Aula ${a.codigo}</span>
            <span class="aula-row-mod">${modalidadeSelecionada.nome}</span>
          </div>
          <a href="${a.link}" target="_blank" rel="noopener noreferrer" class="btn-assistir-aula">▶ ASSISTIR</a>
        </div>
      `).join("")
    : `<p style="text-align:center;">Nenhuma aula com link cadastrado nesta modalidade ainda.</p>`
}

window.abrirModalidade = abrirModalidade

/* ---------------- BIBLIOTECA DE CONTEÚDOS EXTRAS (COM CACHE DE 6H) ---------------- */

const PLANILHA_EXTRAS_CSV_URL = "https://docs.google.com/spreadsheets/d/1Zl8fF-3FM-ONv4wEVUmAYPqynrouOX5AoOKwTws6cBo/gviz/tq?tqx=out:csv&sheet=BIBLIOTECA_EXTRAS"

let bibliotecaExtrasData = []

async function carregarPlanilhaExtras() {
  if (bibliotecaExtrasData.length > 0) return

  try {
    const cache = JSON.parse(localStorage.getItem("cache_bib_extras") || "null")
    if (cache && Date.now() - cache.ts < 6 * 3600 * 1000 && cache.data?.length) {
      bibliotecaExtrasData = cache.data
      return
    }
  } catch {}

  const container = document.getElementById("bibliotecaExtrasListaContainer")
  container.innerHTML = `<p style="text-align:center;">Carregando conteúdos...</p>`

  try {
    const res = await fetch(PLANILHA_EXTRAS_CSV_URL)
    const csv = await res.text()

    if (csv.trim().startsWith("<!DOCTYPE") || csv.trim().startsWith("<html")) return

    const linhas = csv.split(/\r?\n/).map(l =>
      l.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(c => c.replace(/^"|"$/g, "").trim())
    )

    const resultado = []
    for (let row = 1; row < linhas.length; row++) {
      const nome = linhas[row][0] || ""
      const link = linhas[row][1] || ""
      if (nome && link.startsWith("http")) {
        resultado.push({ nome, link })
      }
    }

    bibliotecaExtrasData = resultado
    try {
      localStorage.setItem("cache_bib_extras", JSON.stringify({ ts: Date.now(), data: resultado }))
    } catch {}
  } catch (err) {
    console.error("Erro planilha extras:", err)
  }
}

function renderizarBibliotecaExtras(filtro = "") {
  const container = document.getElementById("bibliotecaExtrasListaContainer")
  const filtrados = bibliotecaExtrasData.filter(item =>
    normalizeText(item.nome).includes(normalizeText(filtro))
  )

  container.innerHTML = filtrados.length
    ? filtrados.map(item => `
        <div class="aula-row">
          <div class="aula-row-info">
            <span class="aula-row-code">${item.nome}</span>
          </div>
          <a href="${item.link}" target="_blank" rel="noopener noreferrer" class="btn-assistir-aula">ver vídeo ▶️</a>
        </div>
      `).join("")
    : `<p style="text-align:center;">Nenhum conteúdo encontrado.</p>`
}

/* ---------------- INSTALAR APP (IPHONE / ANDROID) ---------------- */

function detectarSistemaOperacional() {
  const ua = navigator.userAgent || navigator.vendor || window.opera
  if (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) {
    return "iphone"
  }
  return "android"
}

function selecionarAbaSO(so) {
  const tabIphone = document.getElementById("tabIphone")
  const tabAndroid = document.getElementById("tabAndroid")
  const instIphone = document.getElementById("instrucoesIphone")
  const instAndroid = document.getElementById("instrucoesAndroid")

  if (so === "iphone") {
    tabIphone.classList.add("active")
    tabAndroid.classList.remove("active")
    instIphone.classList.remove("hidden")
    instAndroid.classList.add("hidden")
  } else {
    tabAndroid.classList.add("active")
    tabIphone.classList.remove("active")
    instAndroid.classList.remove("hidden")
    instIphone.classList.add("hidden")
  }
}

function abrirModalInstalarApp() {
  selecionarAbaSO(detectarSistemaOperacional())
  document.getElementById("modalInstalarApp")?.classList.remove("hidden")
}

function fecharModalInstalarApp() {
  document.getElementById("modalInstalarApp")?.classList.add("hidden")
}

if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true) {
  document.getElementById("btnInstalarAppFloat")?.classList.add("hidden")
}

window.abrirModalInstalarApp = abrirModalInstalarApp
window.fecharModalInstalarApp = fecharModalInstalarApp
window.selecionarAbaSO = selecionarAbaSO

/* =========================================================
   ESCADA DA CONSTÂNCIA (EDITÁVEL ATÉ 23H59)
========================================================= */

const ESCADA_NIVEIS = [
  { nivel: 1, titulo: "Degrau 1", metaTexto: "1 refeição do cardápio por dia", refeicoesReq: 1, treinosSemReq: 0, proxMeta: "2 refeições do cardápio/dia" },
  { nivel: 2, titulo: "Degrau 2", metaTexto: "2 refeições do cardápio por dia", refeicoesReq: 2, treinosSemReq: 0, proxMeta: "3 refeições do cardápio/dia" },
  { nivel: 3, titulo: "Degrau 3", metaTexto: "3 refeições do cardápio por dia", refeicoesReq: 3, treinosSemReq: 0, proxMeta: "4 refeições do cardápio/dia" },
  { nivel: 4, titulo: "Degrau 4", metaTexto: "4 refeições do cardápio por dia", refeicoesReq: 4, treinosSemReq: 0, proxMeta: "4 refeições/dia + 1 treino/semana" },
  { nivel: 5, titulo: "Degrau 5", metaTexto: "4 refeições/dia + 1 treino na semana", refeicoesReq: 4, treinosSemReq: 1, proxMeta: "4 refeições/dia + 2 treinos/semana" },
  { nivel: 6, titulo: "Degrau 6", metaTexto: "4 refeições/dia + 2 treinos na semana", refeicoesReq: 4, treinosSemReq: 2, proxMeta: "Constância Master concluída! 🏆" }
]

let escadaEstado = null

function getDataHojeISO() {
  const agora = new Date()
  const offset = agora.getTimezoneOffset() * 60000
  return new Date(agora - offset).toISOString().split("T")[0]
}

function formatarDataBR(isoStr) {
  const [ano, mes, dia] = isoStr.split("-")
  return `${dia}/${mes}/${ano}`
}

function calcularDiffDias(dataInicioStr, dataFimStr) {
  const d1 = new Date(dataInicioStr + "T00:00:00")
  const d2 = new Date(dataFimStr + "T00:00:00")
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24))
}

async function carregarEscadaConstancia(user) {
  if (!user?.id) return
  const hojeStr = getDataHojeISO()

  let { data, error } = await supabase
    .from("escada_constancia")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle()

  if (!data && !error) {
    const novo = {
      user_id: user.id,
      nivel_atual: 1,
      data_inicio_nivel: hojeStr,
      data_inicio_ciclo: hojeStr,
      dias_validos_ciclo: 0,
      treinos_semana_1: 0,
      treinos_semana_2: 0,
      historico_checkins: []
    }
    const res = await supabase.from("escada_constancia").insert(novo).select().single()
    data = res.data
  }

  if (!data) return

  let mudou = false
  let feedback = ""

  const diasNoNivel = calcularDiffDias(data.data_inicio_nivel, hojeStr)
  if (diasNoNivel >= 90 && data.nivel_atual > 1) {
    data.nivel_atual -= 1
    data.data_inicio_nivel = hojeStr
    data.data_inicio_ciclo = hojeStr
    data.dias_validos_ciclo = 0
    data.treinos_semana_1 = 0
    data.treinos_semana_2 = 0
    feedback = "Voltamos 1 degrau para você retomar no seu ritmo com leveza! 💜"
    mudou = true
  }

  const diasNoCiclo = calcularDiffDias(data.data_inicio_ciclo, hojeStr)
  const infoNivel = ESCADA_NIVEIS[data.nivel_atual - 1]
  const bateuTreinos =
    data.treinos_semana_1 >= infoNivel.treinosSemReq &&
    data.treinos_semana_2 >= infoNivel.treinosSemReq

  if (diasNoCiclo >= 14) {
    if (data.dias_validos_ciclo >= 10 && bateuTreinos) {
      if (data.nivel_atual < 6) {
        data.nivel_atual += 1
        data.data_inicio_nivel = hojeStr
        feedback = `🎉 Parabéns! Você subiu para o Degrau ${data.nivel_atual}!`
      } else {
        feedback = "🏆 Você manteve a Constância Master por mais 2 semanas!"
      }
    } else {
      feedback = "Você manteve seu degrau! Vamos repetir essas 2 semanas para consolidar."
    }
    data.data_inicio_ciclo = hojeStr
    data.dias_validos_ciclo = 0
    data.treinos_semana_1 = 0
    data.treinos_semana_2 = 0
    mudou = true
  }

  if (mudou) {
    await supabase.from("escada_constancia").update(data).eq("user_id", user.id)
  }

  escadaEstado = data

  const btnSalvar = document.getElementById("btnSalvarEscada")
  if (btnSalvar) {
    btnSalvar.onclick = () => salvarCheckinEscada(user)
  }

  renderizarEscadaUI(feedback)
}

function renderizarEscadaUI(feedback = "") {
  if (!escadaEstado) return

  const hojeStr = getDataHojeISO()
  const infoNivel = ESCADA_NIVEIS[escadaEstado.nivel_atual - 1]
  const diaAtualCiclo = Math.min(14, calcularDiffDias(escadaEstado.data_inicio_ciclo, hojeStr) + 1)
  const diasRestantesCiclo = Math.max(0, 14 - diaAtualCiclo)
  const diasFaltamSubir = Math.max(0, 10 - escadaEstado.dias_validos_ciclo)

  document.getElementById("escadaDataHoje").innerText = `📅 Hoje: ${formatarDataBR(hojeStr)}`
  document.getElementById("escadaCicloInfo").innerText = `Dia ${diaAtualCiclo} de 14 • Restam ${diasRestantesCiclo} dias neste ciclo`
  document.getElementById("escadaBadgeNivel").innerText = `Degrau ${escadaEstado.nivel_atual}/6`

  const degrausContainer = document.getElementById("escadaDegrausVisual")
  degrausContainer.innerHTML = ESCADA_NIVEIS.map(item => {
    const isAtual = item.nivel === escadaEstado.nivel_atual
    const isConcluido = item.nivel < escadaEstado.nivel_atual
    const classe = isAtual ? "atual" : isConcluido ? "concluido" : "futuro"
    const altura = item.nivel * 13 + 14

    return `
      <div class="escada-degrau-col">
        ${isAtual ? `<span class="escada-voce-tag">VOCÊ</span>` : ""}
        <div class="escada-degrau-bar ${classe}" style="height:${altura}px;">
          ${item.nivel}
        </div>
      </div>
    `
  }).join("")

  document.getElementById("escadaMetaAtualTexto").innerText = infoNivel.metaTexto

  const faltamEl = document.getElementById("escadaFaltamTexto")
  if (diasFaltamSubir > 0) {
    faltamEl.innerText = `⏳ Faltam ${diasFaltamSubir} dias válidos para subir de degrau`
  } else {
    faltamEl.innerText = `🔥 Meta de 10 dias atingida! Continue firme até fechar o ciclo`
  }

  const treinosSemanaAtual = diaAtualCiclo <= 7
    ? escadaEstado.treinos_semana_1
    : escadaEstado.treinos_semana_2

  let progTexto = `Concluídos neste ciclo: ${escadaEstado.dias_validos_ciclo}/10 dias válidos`
  if (infoNivel.treinosSemReq > 0) {
    progTexto += ` • Treinos: Sem 1 (${escadaEstado.treinos_semana_1}/${infoNivel.treinosSemReq}) | Sem 2 (${escadaEstado.treinos_semana_2}/${infoNivel.treinosSemReq})`
  } else {
    progTexto += ` • 💪 Treinos na semana: ${treinosSemanaAtual} (bônus)`
  }
  document.getElementById("escadaProgressoTexto").innerText = progTexto
  document.getElementById("escadaProxMetaTexto").innerHTML = `Próximo degrau: <strong>${infoNivel.proxMeta}</strong>`

  const registroHoje = (escadaEstado.historico_checkins || []).find(item => item.data === hojeStr)
  document.getElementById("chkCafe").checked = registroHoje ? Boolean(registroHoje.cafe) : false
  document.getElementById("chkAlmoco").checked = registroHoje ? Boolean(registroHoje.almoco) : false
  document.getElementById("chkLanche").checked = registroHoje ? Boolean(registroHoje.lanche) : false
  document.getElementById("chkJantar").checked = registroHoje ? Boolean(registroHoje.jantar) : false
  document.getElementById("escadaTreinouHoje").checked = registroHoje ? Boolean(registroHoje.treino) : false

  const btnSalvar = document.getElementById("btnSalvarEscada")
  btnSalvar.innerText = registroHoje ? "ATUALIZAR CHECK-IN DE HOJE" : "SALVAR CHECK-IN DE HOJE"

  const mapaContainer = document.getElementById("escadaMapaNiveis")
  if (mapaContainer) {
    mapaContainer.innerHTML = ESCADA_NIVEIS.map(item => {
      const isAtual = item.nivel === escadaEstado.nivel_atual
      const isConcluido = item.nivel < escadaEstado.nivel_atual
      const classe = isAtual ? "atual" : isConcluido ? "concluido" : ""
      const statusHtml = isAtual
        ? `<span class="escada-mapa-status" style="color:#ff1493;">📍 ATUAL</span>`
        : isConcluido
          ? `<span class="escada-mapa-status" style="color:#39ff14;">✅ FEITO</span>`
          : `<span class="escada-mapa-status" style="color:#64748b;">🔒 Sem. ${(item.nivel - 1) * 2 + 1}-${item.nivel * 2}</span>`

      return `
        <div class="escada-mapa-item ${classe}">
          <div class="escada-mapa-info">
            <strong>Degrau ${item.nivel}</strong>
            <span>${item.metaTexto}</span>
          </div>
          ${statusHtml}
        </div>
      `
    }).join("")
  }

  const histContainer = document.getElementById("escadaHistoricoLista")
  if (histContainer) {
    const ultimos = [...(escadaEstado.historico_checkins || [])].reverse().slice(0, 7)
    histContainer.innerHTML = ultimos.length
      ? ultimos.map(h => `
          <div class="escada-hist-row">
            <span>
              <strong>${formatarDataBR(h.data)}</strong> • ${h.refeicoes}/4 refeições ${h.treino ? "• 💪 Treinou" : ""}
            </span>
            <span class="escada-hist-badge ${h.valido ? "ok" : "parcial"}">
              ${h.valido ? "✅ Meta batida" : "Parcial"}
            </span>
          </div>
        `).join("")
      : `<p style="font-size:12px; color:#94a3b8; margin:0; text-align:center;">Nenhum dia registrado ainda. Comece marcando hoje acima!</p>`
  }

  const feedbackEl = document.getElementById("escadaFeedbackMsg")
  if (feedback) {
    feedbackEl.innerText = feedback
    feedbackEl.classList.remove("hidden")
  }
}

async function salvarCheckinEscada(user) {
  const hojeStr = getDataHojeISO()
  if (!escadaEstado) return

  const infoNivel = ESCADA_NIVEIS[escadaEstado.nivel_atual - 1]
  const cafe = document.getElementById("chkCafe").checked
  const almoco = document.getElementById("chkAlmoco").checked
  const lanche = document.getElementById("chkLanche").checked
  const jantar = document.getElementById("chkJantar").checked
  const treinouHoje = document.getElementById("escadaTreinouHoje").checked

  const totalRefeicoes = [cafe, almoco, lanche, jantar].filter(Boolean).length
  const diaValido = totalRefeicoes >= infoNivel.refeicoesReq
  const diaDoCiclo = calcularDiffDias(escadaEstado.data_inicio_ciclo, hojeStr)

  const historicoAtual = Array.isArray(escadaEstado.historico_checkins)
    ? escadaEstado.historico_checkins
    : []

  const historicoSemHoje = historicoAtual.filter(item => item.data !== hojeStr)
  const registroAnteriorHoje = historicoAtual.find(item => item.data === hojeStr)

  let diasValidos = escadaEstado.dias_validos_ciclo
  if (registroAnteriorHoje?.valido) diasValidos -= 1
  if (diaValido) diasValidos += 1
  diasValidos = Math.max(0, diasValidos)

  let tSem1 = escadaEstado.treinos_semana_1
  let tSem2 = escadaEstado.treinos_semana_2

  if (registroAnteriorHoje?.treino) {
    if (diaDoCiclo < 7) tSem1 = Math.max(0, tSem1 - 1)
    else tSem2 = Math.max(0, tSem2 - 1)
  }
  if (treinouHoje) {
    if (diaDoCiclo < 7) tSem1 += 1
    else tSem2 += 1
  }

  const bateuTreinos = tSem1 >= infoNivel.treinosSemReq && tSem2 >= infoNivel.treinosSemReq

  let novoNivel = escadaEstado.nivel_atual
  let novaDataNivel = escadaEstado.data_inicio_nivel
  let novaDataCiclo = escadaEstado.data_inicio_ciclo
  let msg = ""

  if (diasValidos >= 10 && bateuTreinos && diaDoCiclo >= 9) {
    if (novoNivel < 6) {
      novoNivel += 1
      novaDataNivel = hojeStr
      msg = `🎉 Meta batida! Você subiu para o Degrau ${novoNivel}!`
    } else {
      msg = "🏆 Constância Master mantida!"
    }
    novaDataCiclo = hojeStr
    diasValidos = 0
    tSem1 = 0
    tSem2 = 0
  } else {
    msg = diaValido
      ? `✅ Salvo! (${totalRefeicoes}/4 refeições) — Dia válido contado na escada!`
      : `✅ Salvo! (${totalRefeicoes}/4 refeições) — Você pode atualizar até 23h59 se fizer mais refeições hoje.`
  }

  const novoRegistroHoje = {
    data: hojeStr,
    cafe,
    almoco,
    lanche,
    jantar,
    refeicoes: totalRefeicoes,
    treino: treinouHoje,
    valido: diaValido
  }

  const novoHistoricoCompleto = [...historicoSemHoje, novoRegistroHoje].sort((a, b) =>
    a.data.localeCompare(b.data)
  )

  const payload = {
    nivel_atual: novoNivel,
    data_inicio_nivel: novaDataNivel,
    data_inicio_ciclo: novaDataCiclo,
    dias_validos_ciclo: diasValidos,
    treinos_semana_1: tSem1,
    treinos_semana_2: tSem2,
    ultimo_checkin: hojeStr,
    historico_checkins: novoHistoricoCompleto
  }

  const { data, error } = await supabase
    .from("escada_constancia")
    .update(payload)
    .eq("user_id", user.id)
    .select()
    .single()

  if (!error && data) {
    escadaEstado = {
      ...data,
      historico_checkins: novoHistoricoCompleto
    }
    renderizarEscadaUI(msg)
    atualizarRotinaUI()
  } else {
    alert("Erro ao salvar check-in. Tente novamente.")
  }
}
