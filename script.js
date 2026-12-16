import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabase = createClient(
  "https://pxpojetrshxvtaznkxkj.supabase.co",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4cG9qZXRyc2h4dnRhem5reGtqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1ODgxMDYsImV4cCI6MjA5MzE2NDEwNn0.ClFcL_dtAvdBQdrqZUlDi2CnhGEH_wbATrmxjJhpYYs"
)

const WHATSAPP_COMERCIAL_PADRAO = "5511942829387"
const CLINICA_VISUAL_CACHE_KEY = "tmm_clinica_visual_cache_v1"

let currentUser = null
let clinicaAtivaConfig = null
let contentMap = {}
let escadaState = null
let rotinaState = null
let playlistTipoAtual = "completo"

/* =========================================================
   UTILITÁRIOS DE DATA, HORÁRIO E CORES
========================================================= */
function getHojeLocalISO() {
  const agora = new Date()
  const offset = agora.getTimezoneOffset() * 60000
  return new Date(agora - offset).toISOString().split("T")[0]
}

function formatarDataBR(iso) {
  if (!iso) return "--/--/----"
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

function isUsuarioTeste(user = currentUser) {
  if (!user) return false
  if (user.origem_clinica) return false
  return user.status === "teste"
}

function getDiasRestantes(user = currentUser) {
  if (!user?.data_expiracao) return null
  const diff = new Date(user.data_expiracao) - new Date()
  return Math.max(0, Math.ceil(diff / 86400000))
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

/* =========================================================
   WHITE-LABEL CLÍNICAS PARCEIRAS (PALETA COMPLETA + LOGO)
========================================================= */
function limparVisualClinica() {
  clinicaAtivaConfig = null
  try {
    localStorage.removeItem(CLINICA_VISUAL_CACHE_KEY)
  } catch {}

  const styleTag = document.getElementById("clinicaDynamicTheme")
  if (styleTag) styleTag.remove()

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
}

function injetarTemaCoresClinica(corPrimaria, corDestaque) {
  const p = corPrimaria || "#ff1493"
  const d = corDestaque || "#39ff14"
  const textoSobreP = getCorContrasteTexto(p)
  const textoSobreD = getCorContrasteTexto(d)
  const rgbP = hexParaRgb(p)
  const rgbD = hexParaRgb(d)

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
    /* 1. Botões principais e categorias da Home */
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
      background: ${p} !important;
      background-color: ${p} !important;
      color: ${textoSobreP} !important;
      border: 1px solid ${d}55 !important;
      box-shadow: 0 4px 14px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.28) !important;
    }

    /* Mantém textos internos dos cards de categoria legíveis na cor de contraste */
    .home-category .category-title,
    .home-category .category-description {
      color: ${textoSobreP} !important;
    }

    /* 2. Botões Voltar e abas ativas */
    .btn.blue,
    .rotina-sub-tab.active,
    .acad-tab-btn.active,
    .turno-btn.active,
    .install-tab.active {
      background: ${d} !important;
      background-color: ${d} !important;
      color: ${textoSobreD} !important;
      border-color: ${d} !important;
    }

    /* 3. Cards de destaque da Home (Rotina, Passo a Passo, Push, Acesso Rápido) */
    .rotina-hero-btn {
      background: linear-gradient(135deg, rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.24), rgba(15, 23, 42, 0.96)) !important;
      border: 2px solid ${p} !important;
      box-shadow: 0 4px 18px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.25) !important;
    }
    .rotina-hero-tag {
      background: ${p} !important;
      color: ${textoSobreP} !important;
    }
    .rotina-hero-arrow,
    .dual-arrow,
    .quick-arrow {
      color: ${d} !important;
    }

    .dual-steps,
    .dual-push,
    .quick-card,
    .quick-purple,
    .quick-red {
      background: linear-gradient(135deg, rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.14), rgba(15, 23, 42, 0.95)) !important;
      border: 1.5px solid ${d} !important;
      color: #ffffff !important;
    }
    .quick-card strong,
    .quick-card small,
    .dual-card strong,
    .dual-card small {
      color: #ffffff !important;
    }

    /* 4. Botões de Suporte (Dieta, Treino, Desafio, Extras) */
    .btn.support-red {
      background: rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.18) !important;
      border: 1.5px solid ${p} !important;
      color: #ffffff !important;
    }
    .btn.support-red strong {
      color: ${d} !important;
    }

    /* 5. Cabeçalho, Cards internos, Login e Escada */
    .header {
      border-bottom: 2px solid ${p} !important;
      background: linear-gradient(180deg, rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.16), rgba(11, 22, 35, 0.98)) !important;
    }

    .card-login,
    .welcome-card,
    .internal-section.dark-section,
    .card-peso-semanal,
    .rotina-escada-destaque,
    .rotina-dados-card,
    .rotina-accordion,
    .escada-card,
    .escada-how-box {
      border: 1px solid rgba(${rgbD.r}, ${rgbD.g}, ${rgbD.b}, 0.45) !important;
      box-shadow: 0 4px 16px rgba(${rgbP.r}, ${rgbP.g}, ${rgbP.b}, 0.12) !important;
    }

    /* 6. Badges, Pílulas e Degraus Ativos */
    .bell-badge,
    .dual-badge,
    .escada-badge,
    .rotina-meta-badge,
    .escada-step-pill.active,
    .escada-step-pill.done {
      background: ${d} !important;
      color: ${textoSobreD} !important;
    }

    /* 7. Botões Flutuantes (Baixar App e Suporte Rotina) */
    .install-float-btn,
    .suporte-rotina-float {
      background: ${p} !important;
      color: ${textoSobreP} !important;
      border: 1.5px solid ${d} !important;
    }
    .install-float-btn strong,
    .install-float-btn span,
    .suporte-rotina-float span,
    .suporte-rotina-float strong {
      color: ${textoSobreP} !important;
    }

    /* 8. Badge da Clínica na Tela de Login */
    .clinica-badge-login {
      background: rgba(${rgbD.r}, ${rgbD.g}, ${rgbD.b}, 0.14) !important;
      border: 1px solid ${d} !important;
      color: ${d} !important;
      padding: 8px 12px !important;
      border-radius: 10px !important;
      font-weight: 700 !important;
      font-size: 12.5px !important;
      margin-bottom: 12px !important;
      text-align: center !important;
      line-height: 1.35 !important;
    }

    /* 9. Checkboxes e Inputs em foco */
    input[type="checkbox"] {
      accent-color: ${p} !important;
    }
    input:focus, select:focus {
      outline: none !important;
      border-color: ${d} !important;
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

  toggleVisibilidade(["menu_dieta"], clinica.libera_dieta)
  toggleVisibilidade(["menu_treino"], clinica.libera_treino)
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

  const cardPeso = document.getElementById("moduloPesoSemanalCard")
  if (cardPeso) {
    if (clinica.modulo_peso_semanal === true) {
      cardPeso.classList.remove("hidden")
      carregarHistoricoPesoSemanal()
    } else {
      cardPeso.classList.add("hidden")
    }
  }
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

/* =========================================================
   MÓDULO EXTRA: ACOMPANHAMENTO SEMANAL DE PESO (CLÍNICA)
========================================================= */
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
    listaEl.innerHTML = `<small style="color:#94a3b8; font-size:11.5px;">Nenhum peso registrado ainda.</small>`
    return
  }

  listaEl.innerHTML = registros
    .slice(0, 6)
    .map((r, i) => {
      const ant = registros[i + 1]
      let diffHtml = ""
      if (ant) {
        const diff = +(r.peso - ant.peso).toFixed(1)
        if (diff < 0) diffHtml = `<span style="color:#4ade80; font-weight:bold;"> (${diff} kg)</span>`
        else if (diff > 0) diffHtml = `<span style="color:#facc15;"> (+${diff} kg)</span>`
      }
      return `<div style="display:flex; justify-content:space-between; font-size:12px; padding:5px 8px; background:rgba(15,23,42,0.6); border-radius:6px; margin-top:4px;">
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

  const hoje = getHojeLocalISO()
  const idxHoje = registros.findIndex(r => r.data === hoje)
  if (idxHoje >= 0) registros[idxHoje].peso = peso
  else registros.unshift({ data: hoje, peso })

  localStorage.setItem(getChavePesoSemanal(), JSON.stringify(registros))
  if (input) input.value = ""
  carregarHistoricoPesoSemanal()
  alert("✅ Peso registrado com sucesso!")
}

/* =========================================================
   LOGIN, CONVITE TESTE E BLOQUEIO
========================================================= */
window.voltarParaLoginNormal = () => {
  document.getElementById("cadastroTeste")?.classList.add("hidden")
  document.getElementById("login")?.classList.remove("hidden")
}

window.cadastrarTeste = async () => {
  if (clinicaAtivaConfig) {
    voltarParaLoginNormal()
    return
  }

  const nome = document.getElementById("cadNome")?.value.trim()
  const phone = (document.getElementById("cadWhatsapp")?.value || "").replace(/\D/g, "")
  if (!nome || phone.length !== 4) {
    alert("Digite seu primeiro nome e os 4 últimos dígitos do WhatsApp.")
    return
  }

  const { data: existentes } = await supabase
    .from("users")
    .select("*")
    .ilike("name", nome)
    .eq("phone", phone)

  if (existentes && existentes.length > 0) {
    currentUser = existentes[0]
    localStorage.setItem("user", JSON.stringify(currentUser))
    await iniciarSessaoApp(currentUser)
    return
  }

  const dtExp = new Date()
  dtExp.setDate(dtExp.getDate() + 30)
  dtExp.setHours(23, 59, 59, 999)

  const { data: novo, error } = await supabase
    .from("users")
    .insert([{
      name: nome,
      phone,
      status: "teste",
      data_expiracao: dtExp.toISOString()
    }])
    .select()
    .single()

  if (error || !novo) {
    alert("Erro ao ativar passe livre. Tente novamente.")
    return
  }

  currentUser = novo
  localStorage.setItem("user", JSON.stringify(novo))
  await iniciarSessaoApp(novo)
}

window.login = async () => {
  const nomeInput = document.getElementById("nome")?.value.trim()
  const codigoInput = (document.getElementById("codigo")?.value || "").replace(/\D/g, "")

  if (!nomeInput || codigoInput.length !== 4) {
    alert("Digite seu primeiro nome e os 4 últimos dígitos do WhatsApp.")
    return
  }

  const clinicaAtual = clinicaAtivaConfig || (await inicializarClinicaUrlOuCache())

  const { data: existentes, error: errBusca } = await supabase
    .from("users")
    .select("*")
    .ilike("name", nomeInput)
    .eq("phone", codigoInput)

  if (errBusca) {
    alert("Erro de conexão. Tente novamente.")
    return
  }

  let user = existentes?.[0] || null

  // 1. Se NÃO existe e entrou pelo link de uma clínica -> cria novo paciente vinculado à clínica
  if (!user && clinicaAtual) {
    if (clinicaAtual.modelo_plano === "lote" && (clinicaAtual.creditos_disponiveis || 0) <= 0) {
      alert(`As vagas disponíveis da ${clinicaAtual.nome} esgotaram. Fale com a recepção da clínica.`)
      return
    }

    const diasAcesso = parseInt(clinicaAtual.dias_acesso_paciente, 10) || 30
    const dtExp = new Date()
    dtExp.setDate(dtExp.getDate() + diasAcesso)
    dtExp.setHours(23, 59, 59, 999)

    const { data: novoUser, error: errInsert } = await supabase
      .from("users")
      .insert([{
        name: nomeInput,
        phone: codigoInput,
        status: "ativo",
        origem_clinica: clinicaAtual.codigo_parceiro,
        data_expiracao: dtExp.toISOString()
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
    alert("Acesso não encontrado! Confira seu primeiro nome e os 4 últimos dígitos do WhatsApp.")
    return
  }

  // 2. Se o usuário JÁ existe e estava apenas no "teste", converte para paciente da clínica.
  //    Se ele já é "ativo" (plano completo próprio ou de outra clínica), NÃO mexe no cadastro dele!
  if (clinicaAtual && user.status === "teste") {
    const diasAcesso = parseInt(clinicaAtual.dias_acesso_paciente, 10) || 30
    const dtExp = new Date()
    dtExp.setDate(dtExp.getDate() + diasAcesso)
    dtExp.setHours(23, 59, 59, 999)

    const { data: convertido } = await supabase
      .from("users")
      .update({
        status: "ativo",
        origem_clinica: clinicaAtual.codigo_parceiro,
        data_expiracao: user.data_expiracao || dtExp.toISOString()
      })
      .eq("id", user.id)
      .select()
      .single()

    if (convertido) user = convertido
  }

  // 3. Ajusta o visual de acordo com o cadastro REAL do usuário:
  //    - Se ele é aluno direto (sem origem_clinica), limpa o visual da clínica e mostra o app completo
  //    - Se ele tem origem_clinica, aplica o visual da clínica dele
  if (user.origem_clinica) {
    const cliDoCadastro = await buscarClinicaPorCodigo(user.origem_clinica)
    if (cliDoCadastro) aplicarVisualClinica(cliDoCadastro)
  } else {
    limparVisualClinica()
  }

  currentUser = user
  localStorage.setItem("user", JSON.stringify(user))
  await iniciarSessaoApp(user)
}

async function iniciarSessaoApp(user) {
  const agora = new Date()
  const exp = user.data_expiracao ? new Date(user.data_expiracao) : null

  if (user.status === "bloqueado" || (exp && agora > exp)) {
    document.getElementById("login")?.classList.add("hidden")
    document.getElementById("cadastroTeste")?.classList.add("hidden")
    document.getElementById("app")?.classList.add("hidden")
    document.getElementById("telaBloqueio")?.classList.remove("hidden")

    if (clinicaAtivaConfig && user.origem_clinica) {
      const tit = document.getElementById("bloqueioTitulo")
      if (tit) tit.innerText = `Seu acesso pela ${clinicaAtivaConfig.nome} encerrou 🔒`
    }
    return
  }

  try {
    await supabase.from("access_logs").insert([{
      user_name: user.name,
      user_phone: user.phone
    }])
  } catch {}

  document.getElementById("login")?.classList.add("hidden")
  document.getElementById("cadastroTeste")?.classList.add("hidden")
  document.getElementById("telaBloqueio")?.classList.add("hidden")
  document.getElementById("app")?.classList.remove("hidden")

  document.getElementById("userName").innerText = user.name
  document.getElementById("userName2").innerText = user.name

  const bannerTeste = document.getElementById("bannerTesteStatus")
  const avisoTreinoTeste = document.getElementById("avisoTreinoTeste")
  const cadDesafio = document.getElementById("badgeCadeadoDesafio")
  const cadAulas = document.getElementById("badgeCadeadoAulas")

  if (isUsuarioTeste(user)) {
    const dias = getDiasRestantes(user) ?? 30
    if (bannerTeste) {
      bannerTeste.classList.remove("hidden")
      const txtDias = document.getElementById("textoDiasRestantes")
      if (txtDias) txtDias.innerText = `⏳ Teste grátis: ${dias} dia(s) restante(s)`
    }
    avisoTreinoTeste?.classList.remove("hidden")
    cadDesafio?.classList.remove("hidden")
    cadAulas?.classList.remove("hidden")
  } else {
    bannerTeste?.classList.add("hidden")
    avisoTreinoTeste?.classList.add("hidden")
    cadDesafio?.classList.add("hidden")
    cadAulas?.classList.add("hidden")
  }

  if (clinicaAtivaConfig && user.origem_clinica) {
    aplicarPermissoesModulosClinica(clinicaAtivaConfig)
  }

  await carregarConteudosBase()
  await carregarEscadaUsuario()
  await carregarRotinaUsuario()
  await atualizarCentralNotificacoes()
}

window.logout = () => {
  localStorage.removeItem("user")
  localStorage.removeItem(CLINICA_VISUAL_CACHE_KEY)
  currentUser = null
  location.reload()
}

/* =========================================================
   WHATSAPP / SUPORTE / COMERCIAL
========================================================= */
function abrirLinkWhatsApp(numero, mensagem) {
  const numLimpo = (numero || WHATSAPP_COMERCIAL_PADRAO).replace(/\D/g, "")
  const url = `https://wa.me/${numLimpo}?text=${encodeURIComponent(mensagem)}`
  window.open(url, "_blank")
}

window.abrirWhatsappComercial = () => {
  if (clinicaAtivaConfig?.whatsapp_suporte && currentUser?.origem_clinica) {
    const msg = clinicaAtivaConfig.whatsapp_mensagem ||
      `Oi! Sou paciente da ${clinicaAtivaConfig.nome} e gostaria de renovar/continuar com o app.`
    abrirLinkWhatsApp(clinicaAtivaConfig.whatsapp_suporte, msg)
    return
  }
  abrirLinkWhatsApp(
    WHATSAPP_COMERCIAL_PADRAO,
    `Oi Tainan! Sou ${currentUser?.name || "aluno(a)"} e quero continuar no Tô Me Mexendo!`
  )
}

function abrirSuporteContextual(tema) {
  if (clinicaAtivaConfig?.whatsapp_suporte && currentUser?.origem_clinica) {
    const msg = clinicaAtivaConfig.whatsapp_mensagem ||
      `Oi! Sou ${currentUser?.name || "paciente"} (${clinicaAtivaConfig.nome}) e preciso de ajuda com: ${tema}`
    abrirLinkWhatsApp(clinicaAtivaConfig.whatsapp_suporte, msg)
    return
  }
  abrirLinkWhatsApp(
    WHATSAPP_COMERCIAL_PADRAO,
    `Oi Tainan! Aqui é ${currentUser?.name || "aluno(a)"} (${currentUser?.phone || ""}). Preciso de ajuda com: ${tema}`
  )
}

window.abrirSuporteIndividualRotina = () => {
  abrirSuporteContextual("Ajuste individual na minha Rotina na Prática")
}

/* =========================================================
   NAVEGAÇÃO ENTRE TELAS
========================================================= */
const SECOES_APP = [
  "homeSection",
  "rotinaSection",
  "dietaSection",
  "treinoSection",
  "aulasBibliotecaSection",
  "desafioSection",
  "extrasSection",
  "escadaSection",
  "bibliotecaExtrasSection"
]

function mostrarSecao(idSecao) {
  SECOES_APP.forEach(id => {
    const el = document.getElementById(id)
    if (el) el.classList.add("hidden")
  })
  document.getElementById(idSecao)?.classList.remove("hidden")
  window.scrollTo({ top: 0, behavior: "smooth" })

  const floatSuporte = document.getElementById("btnSuporteRotinaFloat")
  if (floatSuporte) {
    floatSuporte.style.display = idSecao === "rotinaSection" ? "flex" : "none"
  }

  const floatInstall = document.getElementById("btnInstalarAppFloat")
  if (floatInstall) {
    floatInstall.style.display = idSecao === "homeSection" ? "flex" : "none"
  }
}

window.abrirModalVipLock = () => {
  document.getElementById("modalVipLock")?.classList.remove("hidden")
}

window.fecharModalVipLock = () => {
  document.getElementById("modalVipLock")?.classList.add("hidden")
}

/* =========================================================
   CONTEÚDOS DINÂMICOS (SUPABASE CONTENT)
========================================================= */
async function carregarConteudosBase() {
  const { data } = await supabase.from("content").select("*")
  contentMap = {}
  ;(data || []).forEach(item => {
    contentMap[item.type] = item.link
  })
}

function abrirConteudoPorChave(chave) {
  const url = contentMap[chave]
  if (!url) {
    alert("Conteúdo em atualização! Tente novamente em instantes.")
    return
  }
  window.open(url, "_blank")
}

/* =========================================================
   NOTIFICAÇÕES (PASSO A PASSO INICIAL + SININHO DO BANCO)
========================================================= */
function obterPassosIniciaisClinicaOuApp() {
  const cli = currentUser?.origem_clinica ? clinicaAtivaConfig : null
  const passos = [
    {
      id: "passo_rotina",
      titulo: "1️⃣ Configure sua Rotina Personalizada",
      descricao: "Informe a hora que você acorda e seu peso para calcular seus horários.",
      tipo_acao: "tela",
      destino: "rotinaSection",
      liberado: !cli || cli.libera_rotina !== false
    },
    {
      id: "passo_dieta",
      titulo: "2️⃣ Escolha seu Cardápio Calculado",
      descricao: "Veja as opções práticas de café, almoço, lanche, jantar e sobremesa.",
      tipo_acao: "tela",
      destino: "dietaSection",
      liberado: !cli || cli.libera_dieta !== false
    },
    {
      id: "passo_treino",
      titulo: "3️⃣ Conheça seu Treino (Casa ou Academia)",
      descricao: "Escolha treinos completos ou treinos rápidos de 5 minutos.",
      tipo_acao: "tela",
      destino: "treinoSection",
      liberado: !cli || cli.libera_treino !== false
    },
    {
      id: "passo_escada",
      titulo: "4️⃣ Comece no Degrau 1 da Escada",
      descricao: "O foco é só no próximo passo: 1 refeição do cardápio por dia.",
      tipo_acao: "tela",
      destino: "escadaSection",
      liberado: !cli || cli.libera_escada !== false
    },
    {
      id: "passo_grupo",
      titulo: "5️⃣ Entre no Grupo de Incentivo",
      descricao: "Receba motivação diária e acompanhe as novidades.",
      tipo_acao: "chave_conteudo",
      destino: "incentive_group",
      liberado: !cli || cli.libera_grupo_interacao !== false
    }
  ]

  return passos.filter(p => p.liberado)
}

async function atualizarCentralNotificacoes() {
  const { data } = await supabase
    .from("notificacoes_site")
    .select("*")
    .eq("ativa", true)
    .order("created_at", { ascending: false })

  const agora = new Date()
  const clicadas = JSON.parse(localStorage.getItem("tmm_notif_clicadas") || "[]")

  const avisosBanco = (data || []).filter(n => {
    if (n.data_inicio && new Date(n.data_inicio) > agora) return false
    if (n.data_fim && new Date(n.data_fim) < agora) return false
    if (n.sumir_ao_clicar && clicadas.includes(String(n.id))) return false

    const tel = String(currentUser?.phone || "")
    const uid = String(currentUser?.id || "")
    if ((n.telefones_excluir || []).includes(tel)) return false
    if ((n.usuarios_excluir || []).includes(uid)) return false

    if (n.publico === "ativos" && isUsuarioTeste()) return false
    if (n.publico === "teste" && !isUsuarioTeste()) return false
    if (n.publico === "especificos") {
      const inIds = (n.usuarios_incluir || []).includes(uid)
      const inTels = (n.telefones_incluir || []).includes(tel)
      if (!inIds && !inTels) return false
    }
    return true
  })

  const passosIniciais = obterPassosIniciaisClinicaOuApp()
  const passosConcluidos = JSON.parse(localStorage.getItem("tmm_passos_concluidos") || "[]")
  const pendentesPassos = passosIniciais.filter(p => !passosConcluidos.includes(p.id)).length

  const totalBadge = avisosBanco.length + pendentesPassos
  const badge = document.getElementById("bellBadge")
  const homeCount = document.getElementById("homeInboxCount")
  const homeSub = document.getElementById("homeInboxSubtitle")

  if (badge) {
    badge.innerText = totalBadge
    if (totalBadge > 0) badge.classList.remove("hidden")
    else badge.classList.add("hidden")
  }
  if (homeCount) homeCount.innerText = pendentesPassos > 0 ? pendentesPassos : "✓"
  if (homeSub) {
    homeSub.innerText = pendentesPassos > 0
      ? `Faltam ${pendentesPassos} passo(s) iniciais`
      : "Todos os passos iniciais concluídos!"
  }

  const listaEl = document.getElementById("listaNotificacoesInternas")
  if (!listaEl) return

  const corPrim = (currentUser?.origem_clinica && clinicaAtivaConfig?.cor_primaria) || "#ff1493"
  const corDest = (currentUser?.origem_clinica && clinicaAtivaConfig?.cor_destaque) || "#39ff14"

  const htmlAvisos = avisosBanco.map(n => `
    <div class="notif-item-card" onclick="executarAcaoNotificacao('${n.id}', '${n.tipo_acao}', '${(n.destino || "").replace(/'/g, "")}', ${Boolean(n.sumir_ao_clicar)})" style="padding:12px; background:#0f172a; border:1px solid ${corPrim}; border-radius:10px; margin-bottom:8px; cursor:pointer;">
      <strong style="display:block; font-size:14px; color:#fff;">${n.titulo}</strong>
      <small style="color:#cbd5e1; font-size:12px;">${n.descricao}</small>
    </div>
  `).join("")

  const htmlPassos = passosIniciais.map(p => {
    const feito = passosConcluidos.includes(p.id)
    return `
      <div class="notif-item-card" onclick="executarPassoInicial('${p.id}', '${p.tipo_acao}', '${p.destino}')" style="padding:12px; background:${feito ? "rgba(22,163,74,0.14)" : "#0f172a"}; border:1px solid ${feito ? "#16a34a" : "#334155"}; border-radius:10px; margin-bottom:8px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <strong style="display:block; font-size:13.5px; color:#fff; ${feito ? "text-decoration:line-through; opacity:0.8;" : ""}">${p.titulo}</strong>
          <small style="color:#cbd5e1; font-size:12px;">${p.descricao}</small>
        </div>
        <span style="font-size:16px;">${feito ? "✅" : "›"}</span>
      </div>
    `
  }).join("")

  listaEl.innerHTML = `
    ${htmlAvisos}
    <div style="font-size:11.5px; font-weight:bold; color:${corDest}; margin:10px 0 6px; text-transform:uppercase;">
      📋 Seu Passo a Passo Inicial
    </div>
    ${htmlPassos}
  `
}

window.executarPassoInicial = (idPasso, tipo, destino) => {
  const concluidos = JSON.parse(localStorage.getItem("tmm_passos_concluidos") || "[]")
  if (!concluidos.includes(idPasso)) {
    concluidos.push(idPasso)
    localStorage.setItem("tmm_passos_concluidos", JSON.stringify(concluidos))
  }
  fecharModalNotificacoes()
  if (tipo === "tela" && destino) mostrarSecao(destino)
  else if (tipo === "chave_conteudo" && destino) abrirConteudoPorChave(destino)
  atualizarCentralNotificacoes()
}

window.executarAcaoNotificacao = (id, tipo, destino, sumir) => {
  if (sumir) {
    const clicadas = JSON.parse(localStorage.getItem("tmm_notif_clicadas") || "[]")
    if (!clicadas.includes(String(id))) {
      clicadas.push(String(id))
      localStorage.setItem("tmm_notif_clicadas", JSON.stringify(clicadas))
    }
  }
  fecharModalNotificacoes()
  if (tipo === "tela" && destino) mostrarSecao(destino)
  else if (destino) window.open(destino, "_blank")
  atualizarCentralNotificacoes()
}

window.abrirModalNotificacoes = () => {
  document.getElementById("modalNotificacoes")?.classList.remove("hidden")
}

window.fecharModalNotificacoes = () => {
  document.getElementById("modalNotificacoes")?.classList.add("hidden")
}

/* =========================================================
   ESCADA DA CONSTÂNCIA
========================================================= */
const DEGRAUS_ESCADA = [
  { nivel: 1, meta: "1 refeição do cardápio por dia", refeicoesMin: 1, treinosSemMin: 0 },
  { nivel: 2, meta: "2 refeições do cardápio por dia", refeicoesMin: 2, treinosSemMin: 0 },
  { nivel: 3, meta: "3 refeições do cardápio por dia", refeicoesMin: 3, treinosSemMin: 0 },
  { nivel: 4, meta: "4 refeições do cardápio por dia", refeicoesMin: 4, treinosSemMin: 0 },
  { nivel: 5, meta: "4 refeições/dia + 1 treino na semana", refeicoesMin: 4, treinosSemMin: 1 },
  { nivel: 6, meta: "4 refeições/dia + 2 treinos na semana", refeicoesMin: 4, treinosSemMin: 2 }
]

async function carregarEscadaUsuario() {
  if (!currentUser?.id) return
  const { data } = await supabase
    .from("escada_constancia")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle()

  if (!data) {
    const novo = {
      user_id: currentUser.id,
      nivel_atual: 1,
      dias_validos_ciclo: 0,
      treinos_semana_1: 0,
      treinos_semana_2: 0,
      historico_checkins: []
    }
    const { data: criado } = await supabase.from("escada_constancia").insert([novo]).select().single()
    escadaState = criado || novo
  } else {
    escadaState = data
  }
  renderizarEscadaUI()
}

function renderizarEscadaUI() {
  if (!escadaState) return
  const nivel = Math.min(6, Math.max(1, escadaState.nivel_atual || 1))
  const infoDegrau = DEGRAUS_ESCADA[nivel - 1]
  const hoje = getHojeLocalISO()
  const hist = Array.isArray(escadaState.historico_checkins) ? escadaState.historico_checkins : []
  const regHoje = hist.find(h => h.data === hoje)

  document.getElementById("escadaDataHoje").innerText = `📅 Hoje: ${formatarDataBR(hoje)}`
  document.getElementById("escadaBadgeNivel").innerText = `Degrau ${nivel}/6`
  document.getElementById("escadaMetaAtualTexto").innerText = infoDegrau.meta

  const faltam = Math.max(0, 10 - (escadaState.dias_validos_ciclo || 0))
  document.getElementById("escadaFaltamTexto").innerText = faltam > 0
    ? `Faltam ${faltam} dia(s) válido(s) para subir!`
    : "🎉 Meta do ciclo concluída!"

  document.getElementById("escadaProgressoTexto").innerText =
    `Dias válidos neste ciclo: ${escadaState.dias_validos_ciclo || 0}/10`

  const prox = DEGRAUS_ESCADA[nivel]
  document.getElementById("escadaProxMetaTexto").innerText = prox
    ? `Próximo degrau: ${prox.meta}`
    : "🏆 Você chegou ao topo da Escada!"

  const rotResumo = document.getElementById("rotinaEscadaMetaResumo")
  if (rotResumo) rotResumo.innerText = infoDegrau.meta
  const rotTit = document.getElementById("rotinaEscadaTitulo")
  if (rotTit) rotTit.innerText = `🪜 ESCADA DA CONSTÂNCIA • DEGRAU ${nivel}/6`
  const rotDest = document.getElementById("rotinaEscadaMetaDestaque")
  if (rotDest) rotDest.innerText = infoDegrau.meta

  const degrausBox = document.getElementById("escadaDegrausVisual")
  if (degrausBox) {
    degrausBox.innerHTML = DEGRAUS_ESCADA.map(d => `
      <div class="escada-step-pill ${d.nivel === nivel ? "active" : d.nivel < nivel ? "done" : ""}">
        ${d.nivel}
      </div>
    `).join("")
  }

  const mapaBox = document.getElementById("escadaMapaNiveis")
  if (mapaBox) {
    const corDest = (currentUser?.origem_clinica && clinicaAtivaConfig?.cor_destaque) || "#39ff14"
    mapaBox.innerHTML = DEGRAUS_ESCADA.map(d => `
      <div style="padding:8px 10px; border-radius:8px; margin-bottom:6px; background:${d.nivel === nivel ? "rgba(57,255,20,0.12)" : "#0f172a"}; border:1px solid ${d.nivel === nivel ? corDest : "#1e293b"}; font-size:12.5px;">
        <strong>Degrau ${d.nivel}:</strong> ${d.meta} ${d.nivel === nivel ? "👈 (Você está aqui)" : d.nivel < nivel ? "✅" : ""}
      </div>
    `).join("")
  }

  if (regHoje) {
    document.getElementById("chkCafe").checked = Boolean(regHoje.cafe)
    document.getElementById("chkAlmoco").checked = Boolean(regHoje.almoco)
    document.getElementById("chkLanche").checked = Boolean(regHoje.lanche)
    document.getElementById("chkJantar").checked = Boolean(regHoje.jantar)
    document.getElementById("escadaTreinouHoje").checked = Boolean(regHoje.treino)
  }

  const histBox = document.getElementById("escadaHistoricoLista")
  if (histBox) {
    histBox.innerHTML = [...hist]
      .reverse()
      .slice(0, 10)
      .map(h => `
        <div style="display:flex; justify-content:space-between; padding:6px 8px; background:#0f172a; border-radius:6px; font-size:12px; margin-bottom:4px;">
          <span>${formatarDataBR(h.data)} • ${h.refeicoes}/4 refeições ${h.treino ? "• 💪 Treino" : ""}</span>
          <span style="color:${h.valido ? "#4ade80" : "#94a3b8"}; font-weight:bold;">${h.valido ? "✅ Válido" : "Parcial"}</span>
        </div>
      `).join("") || `<small style="color:#94a3b8;">Nenhum check-in salvo ainda.</small>`
  }
}

async function salvarCheckinEscada(dadosCustom = null) {
  if (!currentUser?.id || !escadaState) return
  const hoje = getHojeLocalISO()
  const nivel = Math.min(6, Math.max(1, escadaState.nivel_atual || 1))
  const infoDegrau = DEGRAUS_ESCADA[nivel - 1]

  const cafe = dadosCustom ? dadosCustom.cafe : document.getElementById("chkCafe").checked
  const almoco = dadosCustom ? dadosCustom.almoco : document.getElementById("chkAlmoco").checked
  const lanche = dadosCustom ? dadosCustom.lanche : document.getElementById("chkLanche").checked
  const jantar = dadosCustom ? dadosCustom.jantar : document.getElementById("chkJantar").checked
  const treino = dadosCustom ? dadosCustom.treino : document.getElementById("escadaTreinouHoje").checked

  const refeicoes = [cafe, almoco, lanche, jantar].filter(Boolean).length
  const valido = refeicoes >= infoDegrau.refeicoesMin

  const hist = Array.isArray(escadaState.historico_checkins) ? [...escadaState.historico_checkins] : []
  const idx = hist.findIndex(h => h.data === hoje)
  const novoReg = { data: hoje, cafe, almoco, lanche, jantar, refeicoes, treino, valido }

  if (idx >= 0) hist[idx] = novoReg
  else hist.push(novoReg)

  const ultimos14 = hist.slice(-14)
  const diasValidos = ultimos14.filter(h => h.valido).length
  let novoNivel = nivel
  if (diasValidos >= 10 && nivel < 6) novoNivel = nivel + 1

  const { data: atualizado } = await supabase
    .from("escada_constancia")
    .update({
      nivel_atual: novoNivel,
      dias_validos_ciclo: diasValidos,
      ultimo_checkin: hoje,
      historico_checkins: hist
    })
    .eq("user_id", currentUser.id)
    .select()
    .single()

  if (atualizado) escadaState = atualizado
  renderizarEscadaUI()

  const msg = document.getElementById("escadaFeedbackMsg")
  if (msg) {
    msg.innerText = valido
      ? "✅ Check-in salvo! Meta de hoje concluída!"
      : "💾 Check-in salvo! Continue marcando suas refeições ao longo do dia."
    msg.classList.remove("hidden")
  }
}

/* =========================================================
   ROTINA PERSONALIZADA NA PRÁTICA
========================================================= */
async function carregarRotinaUsuario() {
  const chave = `tmm_rotina_${currentUser?.id || "anon"}`
  try {
    rotinaState = JSON.parse(localStorage.getItem(chave) || "null")
  } catch {}

  if (!rotinaState) {
    rotinaState = {
      horaAcordar: "06:00",
      peso: "",
      turnoTreino: "manha",
      checksHoje: { data: getHojeLocalISO(), cafe: false, almoco: false, lanche: false, jantar: false, treino: false }
    }
  }
  if (rotinaState.checksHoje?.data !== getHojeLocalISO()) {
    rotinaState.checksHoje = { data: getHojeLocalISO(), cafe: false, almoco: false, lanche: false, jantar: false, treino: false }
  }

  document.getElementById("rotinaHoraAcordar").value = rotinaState.horaAcordar || "06:00"
  if (rotinaState.peso) document.getElementById("rotinaPesoAtual").value = rotinaState.peso
  atualizarResumoRotina()
}

function somarHoras(horaStr, horasAdd) {
  const [h, m] = (horaStr || "06:00").split(":").map(Number)
  const totalMin = (h * 60 + m + Math.round(horasAdd * 60)) % 1440
  const hh = String(Math.floor(totalMin / 60)).padStart(2, "0")
  const mm = String(totalMin % 60).padStart(2, "0")
  return `${hh}:${mm}`
}

function getCardapioPorPeso(peso) {
  const p = parseFloat(peso) || 70
  if (p <= 60) return "diet_60"
  if (p <= 90) return "diet_90"
  if (p <= 120) return "diet_120"
  return "diet_plus"
}

function atualizarResumoRotina() {
  const hora = rotinaState.horaAcordar || "06:00"
  const peso = rotinaState.peso
  const turno = rotinaState.turnoTreino === "noite" ? "Noite" : "Manhã"

  const resumoEl = document.getElementById("rotinaDadosResumo")
  if (resumoEl) {
    resumoEl.innerText = `⏰ ${hora} • ${peso ? peso + " kg" : "Informe seu peso"} • 🏋️ ${turno}`
  }

  const kcalEl = document.getElementById("rotinaKcalValor")
  if (kcalEl) {
    if (!peso) kcalEl.innerText = "Informe seu peso"
    else if (peso <= 60) kcalEl.innerText = "Até 60kg (Cardápio 1)"
    else if (peso <= 90) kcalEl.innerText = "60 a 90kg (Cardápio 2)"
    else if (peso <= 120) kcalEl.innerText = "90 a 120kg (Cardápio 3)"
    else kcalEl.innerText = "+120kg (Cardápio 4)"
  }

  const horarioTreino = rotinaState.turnoTreino === "noite" ? somarHoras(hora, 13) : somarHoras(hora, 1)
  const sugTreino = document.getElementById("rotinaHorarioTreinoSugestao")
  if (sugTreino) sugTreino.innerText = `Sugestão de horário: ${horarioTreino}`

  const c = rotinaState.checksHoje || {}
  const corDest = (currentUser?.origem_clinica && clinicaAtivaConfig?.cor_destaque) || "#39ff14"
  const refs = [
    { key: "cafe", nome: "☕ Café da manhã", hora: somarHoras(hora, 0.5), opcoes: "breakfast" },
    { key: "almoco", nome: "🍛 Almoço", hora: somarHoras(hora, 6), opcoes: "lunch" },
    { key: "lanche", nome: "🥪 Lanche da tarde", hora: somarHoras(hora, 10), opcoes: "afternoon_snack" },
    { key: "jantar", nome: "🍽️ Jantar + Sobremesa", hora: somarHoras(hora, 14), opcoes: "dinner" }
  ]

  const cont = document.getElementById("rotinaRefeicoesContainer")
  if (cont) {
    cont.innerHTML = refs.map(r => `
      <div style="background:#0f172a; border:1px solid #1e293b; border-radius:10px; padding:10px; margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${r.nome} <span style="color:${corDest}; font-size:12px;">(${r.hora})</span></strong>
          <label style="font-size:12px; display:flex; align-items:center; gap:5px; cursor:pointer;">
            <input type="checkbox" ${c[r.key] ? "checked" : ""} onchange="marcarRefeicaoRotina('${r.key}', this.checked)"> Feito
          </label>
        </div>
        <div style="display:flex; gap:6px; margin-top:8px;">
          <button type="button" onclick="abrirCardapioCalculadoRotina()" style="flex:1; padding:6px; font-size:11.5px; border-radius:6px; border:none; background:#1e3a5f; color:white; cursor:pointer;">📄 Ver Cardápio</button>
          <button type="button" onclick="abrirOpcoesRefeicaoRotina('${r.opcoes}')" style="flex:1; padding:6px; font-size:11.5px; border-radius:6px; border:none; background:#14532d; color:white; cursor:pointer;">🥗 + Opções</button>
        </div>
      </div>
    `).join("")
  }
}

window.abrirCardapioCalculadoRotina = () => {
  abrirConteudoPorChave(getCardapioPorPeso(rotinaState?.peso))
}

window.abrirOpcoesRefeicaoRotina = (chave) => {
  abrirConteudoPorChave(chave)
}

window.marcarRefeicaoRotina = async (key, checked) => {
  rotinaState.checksHoje[key] = checked
  localStorage.setItem(`tmm_rotina_${currentUser?.id || "anon"}`, JSON.stringify(rotinaState))
  await salvarCheckinEscada(rotinaState.checksHoje)
}

window.marcarTreinoRotina = async (feito) => {
  rotinaState.checksHoje.treino = feito
  localStorage.setItem(`tmm_rotina_${currentUser?.id || "anon"}`, JSON.stringify(rotinaState))
  await salvarCheckinEscada(rotinaState.checksHoje)
  alert(feito ? "💪 Treino registrado na sua Escada!" : "Check-in atualizado.")
}

window.toggleDadosDiaRotina = () => {
  document.getElementById("rotinaDadosExpandBody")?.classList.toggle("hidden")
}

window.toggleEscadaRotina = () => {
  document.getElementById("rotinaEscadaExpandBody")?.classList.toggle("hidden")
}

window.abrirEscadaPelaRotina = () => {
  mostrarSecao("escadaSection")
}

window.toggleRotinaAcc = (idBody) => {
  document.getElementById(idBody)?.classList.toggle("hidden")
}

window.selecionarTurnoTreino = (turno) => {
  rotinaState.turnoTreino = turno
  document.getElementById("btnTurnoManha")?.classList.toggle("active", turno === "manha")
  document.getElementById("btnTurnoNoite")?.classList.toggle("active", turno === "noite")
}

window.selecionarLocalTreinoRotina = (local) => {
  const isCasa = local === "casa"
  document.getElementById("tabRotinaCasa")?.classList.toggle("active", isCasa)
  document.getElementById("tabRotinaAcademia")?.classList.toggle("active", !isCasa)
  document.getElementById("painelRotinaCasa")?.classList.toggle("hidden", !isCasa)
  document.getElementById("painelRotinaAcademia")?.classList.toggle("hidden", isCasa)
}

window.abrirPlaylistCasaRotina = (tipo) => {
  playlistTipoAtual = tipo
  const chave = tipo === "5min" ? "quick_workouts" : "home_workout"
  abrirConteudoPorChave(chave)
}

window.fecharPlaylistCasaRotina = () => {
  document.getElementById("modalPlayerTreino")?.classList.add("hidden")
}

window.abrirListaCompletaYoutubeExterno = () => {
  abrirPlaylistCasaRotina(playlistTipoAtual)
}

window.selecionarAbaAcademia = (aba, btn) => {
  document.querySelectorAll(".acad-tab-btn").forEach(b => b.classList.remove("active"))
  btn?.classList.add("active")
  const box = document.getElementById("fichaAcademiaContainer")
  if (box) {
    box.innerHTML = `<p style="font-size:12.5px; color:#cbd5e1; text-align:center;">Toque abaixo para abrir a ficha completa de <strong>${aba}</strong>:</p>`
  }
}

/* =========================================================
   INSTALAR APP (PWA MODAL)
========================================================= */
window.abrirModalInstalarApp = () => {
  document.getElementById("modalInstalarApp")?.classList.remove("hidden")
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  selecionarAbaSO(isIOS ? "iphone" : "android")
}

window.fecharModalInstalarApp = () => {
  document.getElementById("modalInstalarApp")?.classList.add("hidden")
}

window.selecionarAbaSO = (so) => {
  document.getElementById("tabIphone")?.classList.toggle("active", so === "iphone")
  document.getElementById("tabAndroid")?.classList.toggle("active", so === "android")
  document.getElementById("instrucoesIphone")?.classList.toggle("hidden", so !== "iphone")
  document.getElementById("instrucoesAndroid")?.classList.toggle("hidden", so !== "android")
}

/* =========================================================
   INICIALIZAÇÃO E EVENTOS DOS BOTÕES
========================================================= */
window.addEventListener("DOMContentLoaded", async () => {
  const clinica = await inicializarClinicaUrlOuCache()

  const params = new URLSearchParams(window.location.search)
  if (!clinica && params.get("convite") === "vip30") {
    document.getElementById("login")?.classList.add("hidden")
    document.getElementById("cadastroTeste")?.classList.remove("hidden")
  }

  try {
    const userSalvo = JSON.parse(localStorage.getItem("user") || "null")
    if (userSalvo?.id) {
      const { data: userAtualizado } = await supabase
        .from("users")
        .select("*")
        .eq("id", userSalvo.id)
        .maybeSingle()

      if (userAtualizado) {
        if (userAtualizado.origem_clinica) {
          const cliUser = await buscarClinicaPorCodigo(userAtualizado.origem_clinica)
          if (cliUser) aplicarVisualClinica(cliUser)
        } else {
          limparVisualClinica()
        }
        currentUser = userAtualizado
        localStorage.setItem("user", JSON.stringify(userAtualizado))
        await iniciarSessaoApp(userAtualizado)
      }
    }
  } catch {}

  document.getElementById("btn_abrir_rotina")?.addEventListener("click", () => mostrarSecao("rotinaSection"))
  document.getElementById("menu_dieta")?.addEventListener("click", () => mostrarSecao("dietaSection"))
  document.getElementById("menu_treino")?.addEventListener("click", () => mostrarSecao("treinoSection"))
  document.getElementById("menu_extras")?.addEventListener("click", () => mostrarSecao("extrasSection"))
  document.getElementById("btn_abrir_escada")?.addEventListener("click", () => mostrarSecao("escadaSection"))
  document.getElementById("btn_biblioteca_extras")?.addEventListener("click", () => mostrarSecao("bibliotecaExtrasSection"))

  document.getElementById("menu_desafio")?.addEventListener("click", () => {
    if (isUsuarioTeste()) {
      abrirModalVipLock()
      return
    }
    mostrarSecao("desafioSection")
  })

  document.getElementById("backFromRotina")?.addEventListener("click", () => mostrarSecao("homeSection"))
  document.getElementById("backFromDieta")?.addEventListener("click", () => mostrarSecao("homeSection"))
  document.getElementById("backFromTreino")?.addEventListener("click", () => mostrarSecao("homeSection"))
  document.getElementById("backFromDesafio")?.addEventListener("click", () => mostrarSecao("homeSection"))
  document.getElementById("backFromExtras")?.addEventListener("click", () => mostrarSecao("homeSection"))
  document.getElementById("backFromEscada")?.addEventListener("click", () => mostrarSecao("extrasSection"))
  document.getElementById("backFromBiblioteca")?.addEventListener("click", () => mostrarSecao("treinoSection"))
  document.getElementById("backFromBibliotecaExtras")?.addEventListener("click", () => mostrarSecao("extrasSection"))

  document.getElementById("btnSalvarRotinaPerfil")?.addEventListener("click", () => {
    rotinaState.horaAcordar = document.getElementById("rotinaHoraAcordar").value || "06:00"
    rotinaState.peso = document.getElementById("rotinaPesoAtual").value || ""
    localStorage.setItem(`tmm_rotina_${currentUser?.id || "anon"}`, JSON.stringify(rotinaState))
    atualizarResumoRotina()
    document.getElementById("rotinaDadosExpandBody")?.classList.add("hidden")
    alert("✅ Horários calculados!")
  })

  document.getElementById("btnSalvarEscada")?.addEventListener("click", () => salvarCheckinEscada())
  document.getElementById("btnToggleVideoEscada")?.addEventListener("click", () => {
    const box = document.getElementById("escadaVideoBox")
    const iframe = document.getElementById("escadaVideoIframe")
    box?.classList.toggle("hidden")
    if (iframe && !iframe.src) iframe.src = iframe.dataset.src
  })

  const chavesDiretas = [
    "diet_60", "diet_90", "diet_120", "diet_plus",
    "breakfast", "lunch", "dessert", "afternoon_snack", "dinner",
    "binge_eating", "rotine",
    "home_workout", "gym_workout", "quick_workouts",
    "explication", "challenge", "metas", "ranking", "diario",
    "incentive_group", "incentive_group2", "notice_group", "sac"
  ]
  chavesDiretas.forEach(chave => {
    document.getElementById(chave)?.addEventListener("click", () => abrirConteudoPorChave(chave))
  })

  document.getElementById("home_diario")?.addEventListener("click", () => abrirConteudoPorChave("diario"))
  document.getElementById("extra_classes")?.addEventListener("click", () => {
    if (isUsuarioTeste()) {
      abrirModalVipLock()
      return
    }
    abrirConteudoPorChave("extra_classes")
  })

  document.getElementById("btnAbrirLinkAcademiaCompleto")?.addEventListener("click", () => {
    abrirConteudoPorChave("gym_workout")
  })

  document.getElementById("home_whatsapp")?.addEventListener("click", () => abrirSuporteContextual("Dúvidas gerais"))
  document.getElementById("diet_help")?.addEventListener("click", () => abrirSuporteContextual("Dificuldade na dieta"))
  document.getElementById("workout_help")?.addEventListener("click", () => abrirSuporteContextual("Dificuldade no treino"))
  document.getElementById("support")?.addEventListener("click", () => abrirSuporteContextual("Suporte geral"))
  document.getElementById("support2")?.addEventListener("click", () => abrirSuporteContextual("Dúvidas sobre o Desafio"))

  document.getElementById("enablePush")?.addEventListener("click", async () => {
    try {
      if (window.OneSignalDeferred) {
        window.OneSignalDeferred.push(async function(OneSignal) {
          await OneSignal.Notifications.requestPermission()
        })
      }
    } catch {
      document.getElementById("pushBlockedMsg")?.classList.remove("hidden")
    }
  })
})
