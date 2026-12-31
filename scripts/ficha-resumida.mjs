// Janela flutuante com a ficha resumida de um token (PC, adversário, PNJ ou montaria).
import { ID, CONDICOES, PERICIAS, cenarioDe, contexto, esc } from './dados.mjs'

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api
const SISTEMA = '../../../systems/land-of-eem-rpg/system'
export const TEMPLATES = { pc: 'pc.hbs', adv: 'adversario.hbs', npc: 'npc.hbs', montaria: 'montaria.hbs' }
export const tpl = (n) => `modules/${ID}/templates/${n}`

// Rolagens do próprio sistema (mesmas janelas da ficha). Caminho relativo: funciona com prefixo de rota.
let sistema = null
async function sis() {
  if (sistema) return sistema
  try {
    const [dice, dialog] = await Promise.all([import(`${SISTEMA}/dice.js`), import(`${SISTEMA}/dialog.js`)])
    sistema = { dice, dialog }
  } catch (err) {
    console.warn(`${ID} | não consegui carregar as rolagens do sistema; usando rolagem simples.`, err)
    sistema = {}
  }
  return sistema
}
const comDialogo = (s, ev) => (s.dialog?.showDialog ? s.dialog.showDialog(ev) : !ev?.shiftKey)

/** Uma janela por token (ou por ator, se não houver token). */
const abertas = new Map()
/** Última aba vista de cada personagem (para reabrir onde parou). */
const ultimaAba = new Map()
export const ABAS = [
  { id: 'personagem', nome: 'Perícias', icone: 'espadas_cruzadas' },
  { id: 'habilidades', nome: 'Habilidades', icone: 'torre' },
  { id: 'inventario', nome: 'Inventário', icone: 'tenda' },
]
const chaveDe = (token, actor) => token?.document?.id ?? token?.id ?? actor?.id

export class FichaResumida extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ['eem-cena', 'leh-ficha'],
    tag: 'section',
    window: { frame: true, positioned: true, resizable: false, minimizable: true, title: 'Ficha resumida' },
    position: { width: 356, height: 'auto' },
    actions: {
      abrirFicha: FichaResumida.#abrirFicha,
      fixar: FichaResumida.#fixar,
      coragem: FichaResumida.#coragem,
      rolarCoragem: FichaResumida.#rolarCoragem,
      rolarAtaque: FichaResumida.#rolarAtaque,
      rolarPavor: FichaResumida.#rolarPavor,
      rolarPericia: FichaResumida.#rolarPericia,
      rolarCacaTesouro: FichaResumida.#rolarCacaTesouro,
      rolarFormula: FichaResumida.#rolarFormula,
      pm: FichaResumida.#pm,
      condicao: FichaResumida.#condicao,
      condicaoAlvo: FichaResumida.#condicaoAlvo,
      expandir: FichaResumida.#expandir,
      itemChat: FichaResumida.#itemChat,
      itemUsar: FichaResumida.#itemUsar,
      habChat: FichaResumida.#habChat,
      secao: FichaResumida.#secao,
      aba: FichaResumida.#aba,
      itemVestir: FichaResumida.#itemVestir,
      componenteQtd: FichaResumida.#componenteQtd,
    },
  }

  static PARTS = { corpo: { template: tpl('ficha.hbs'), scrollable: ['.leh-rola'] } }

  /** Abre (ou traz para frente) a ficha do token. Fichas não fixadas de outros tokens fecham. */
  static abrir(token, { junto = false } = {}) {
    const actor = token?.actor
    if (!actor || !FichaResumida.podeVer(actor)) return null
    const k = chaveDe(token, actor)
    for (const [outra, app] of abertas) if (outra !== k && !app.fixada) app.close()
    let app = abertas.get(k)
    if (!app) {
      app = new FichaResumida({ id: `leh-ficha-${k}`, token, actor })
      abertas.set(k, app)
    }
    app.aberturaJunto = junto
    app.render({ force: true, position: app.rendered ? undefined : app.posicaoAoLado() })
    return app
  }

  static alternar(token) {
    const app = abertas.get(chaveDe(token, token?.actor))
    if (app?.rendered) { app.close(); return null }
    return FichaResumida.abrir(token)
  }

  /** Fecha as fichas abertas junto com o HUD do token (as fixadas ficam). */
  static fecharDoHUD() {
    for (const app of abertas.values()) if (app.aberturaJunto && !app.fixada) app.close()
  }

  static paraAtor(actor) {
    return [...abertas.values()].filter((a) => a.actor === actor || a.actor?.uuid === actor?.uuid || a.actor?.id === actor?.id && !actor?.isToken)
  }
  static paraToken(tokenDoc) { const a = abertas.get(tokenDoc?.id); return a ? [a] : [] }
  static todas() { return [...abertas.values()] }

  /** PC: dono ou Observador. Adversário, PNJ e montaria: só dono (o Mestre é dono de tudo). */
  static podeVer(actor) {
    if (!actor || !Object.hasOwn(TEMPLATES, tipoFicha(actor.type))) return false
    if (actor.isOwner) return true
    return actor.type === 'player' && actor.testUserPermission(game.user, 'OBSERVER')
  }

  constructor(options = {}) {
    super(options)
    this.token = options.token ?? null
    this.actor = options.actor ?? options.token?.actor
    this.fixada = false
    this.aberto = new Set()
    this.secoes = new Map()
    this.aba = ultimaAba.get(this.actor?.uuid) ?? 'personagem'
  }

  /** Com a janela aberta o nome já está na página; o título aparece quando ela é minimizada. */
  get title() { return this.actor?.name ?? 'Ficha resumida' }

  /** Ao lado direito do token na tela (depois das colunas do HUD do token). */
  posicaoAoLado() {
    const t = this.token?.object ?? this.token
    const larg = this.options.position.width
    try {
      if (!t?.center || !canvas?.ready) throw new Error()
      const esc = canvas.stage.scale.x
      const c = canvas.clientCoordinatesFromCanvas(t.center)
      const meia = (t.w * esc) / 2
      let left = c.x + meia + 70
      this.lado = 'dir'
      if (left + larg + 100 > window.innerWidth - 310) { left = c.x - meia - 70 - larg; this.lado = 'esq' }
      const top = Math.max(10, Math.min(c.y - (t.h * esc) / 2 - 40, window.innerHeight - 520))
      return { left: Math.max(10, left), top }
    } catch { return { left: 120, top: 100 } }
  }

  async _prepareContext() {
    const a = this.actor
    const s = a.system
    const enrich = (h) => foundry.applications.ux.TextEditor.implementation.enrichHTML(h ?? '', { relativeTo: a, rollData: a.getRollData?.(), secrets: a.isOwner })
    const patreon = game.modules.get('eem-patreon')
    const auto = patreon?.active && typeof patreon.api?.usarItem === 'function' ? patreon.api : null
    const moduloFicha = game.modules.get('eem-ficha-personalizada')
    const desenhos = moduloFicha?.active ? moduloFicha.api : null
    const items = []
    for (const i of a.items) {
      if (!['ability', 'perk', 'quirk', 'gear', 'component'].includes(i.type)) continue
      items.push({ id: i.id, name: i.name, type: i.type, img: desenhos?.imagemDoItem?.(i) ?? i.img, sort: i.sort, system: { ...i.system, enrichedDescription: await enrich(i.system.description) } })
    }
    const descricao = ['adversary', 'npc', 'mount'].includes(a.type) ? await enrich(s.description) : ''
    const ctx = contexto({
      name: a.name,
      img: this.token?.document?.texture?.src ?? this.token?.texture?.src ?? a.img,
      system: s, items,
      statuses: a.statuses,
      efeitos: CONFIG.statusEffects ?? [],
      descricao,
      uso: auto ? (i) => usoDe(auto, a.items.get(i.id)) : null,
    }, a.type)
    ctx.parcial = tpl(TEMPLATES[ctx.tipo])
    ctx.dono = a.isOwner
    ctx.fixada = this.fixada
    ctx.gm = game.user.isGM
    for (const c of ctx.condicoes ?? []) c.dica = `<strong>${esc(c.nome)}</strong>${game.i18n.has?.(`EEM.${c.id}Description`) ? game.i18n.localize(`EEM.${c.id}Description`) : ''}`
    const marcar = (lista) => lista?.forEach((x) => { x.aberto = this.aberto.has(x.id ?? `h${x.i}`) })
    const fechada = (id, padrao) => (this.secoes.has(id) ? !this.secoes.get(id) : padrao)
    marcar(ctx.habilidades)
    for (const h of ctx.habilidades ?? []) h.icone = desenhos?.iconeDoItem?.({ name: h.nome }) ?? `modules/${ID}/assets/desenhos/pata.svg`
    ctx.descFechada = fechada('desc', ctx.tipo === 'montaria')
    for (const g of ctx.grupos ?? []) { marcar(g.itens); g.fechada = fechada(g.id, false) }
    if (ctx.inventario) {
      for (const g of ctx.inventario.grupos) { marcar(g.itens); g.fechada = fechada(g.id, false) }
      marcar(ctx.inventario.componentes)
      ctx.inventario.compFechada = fechada('component', false)
    }
    ctx.aba = this.aba
    // Vulnerabilidades ficam abertas; Combate (tática) começa fechado.
    ctx.secoes?.forEach((x, n) => { x.id = `s${n}`; x.fechada = fechada(x.id, !x.perigo) })
    this._ctx = ctx
    return ctx
  }

  async _onRender(context, options) {
    await super._onRender(context, options)
    this.element.dataset.leh = context.tipo
    this.element.dataset.theme = 'default'
    this.element.style.setProperty('--cena', `url("${new URL(foundry.utils.getRoute(`modules/${ID}/assets/cenarios/${cenarioDe(this.actor)}.webp`), location.origin)}")`)
    this.#medirNome()
    document.fonts?.load('30px Sancreek').then(() => this.#medirNome()).catch(() => {})
    conferirRecorte(this.element.querySelector('.leh-arte'))
    // Botão de fixar no cabeçalho (ao lado do fechar).
    const header = this.window?.header ?? this.element.querySelector('.window-header')
    if (header && !header.querySelector('.leh-fixar')) {
      const mk = (cls, icon, acao, dica) => {
        const b = document.createElement('button')
        b.type = 'button'; b.className = `header-control icon fa-solid ${icon} ${cls}`; b.dataset.action = acao; b.dataset.tooltip = dica
        b.setAttribute('aria-label', dica)
        return b
      }
      const fechar = header.querySelector('[data-action="close"]')
      header.insertBefore(mk('leh-abrir', 'fa-book-open', 'abrirFicha', 'Abrir a ficha completa'), fechar)
      header.insertBefore(mk('leh-fixar', 'fa-thumbtack', 'fixar', 'Fixar: não fecha junto com o HUD do token'), fechar)
    }
    header?.querySelector('.leh-fixar')?.classList.toggle('ativo', this.fixada)
    this.#botoesAbas(context.tipo === 'pc')
  }

  #medirNome() { if (!this.minimized) ajustarNome(this.element?.querySelector('.eem-nome')) }

  /** Na primeira abertura só aqui a janela já tem tamanho: é quando dá para medir o nome. */
  setPosition(position) {
    const p = super.setPosition(position)
    this.#medirNome()
    return p
  }

  /** As abas são lugares ao lado da janela (do lado oposto ao token). */
  #botoesAbas(mostrar) {
    let nav = this.element.querySelector(':scope > .leh-lugares')
    if (!mostrar) { nav?.remove(); return }
    if (!nav) {
      nav = document.createElement('nav')
      nav.className = 'leh-lugares'
      nav.setAttribute('aria-label', 'Abas da ficha')
      for (const a of ABAS) {
        const b = document.createElement('button')
        b.type = 'button'; b.className = 'eem-lugar'; b.dataset.action = 'aba'; b.dataset.aba = a.id
        b.innerHTML = `<img src="modules/${ID}/assets/abas/${a.icone}.svg" alt="" inert><span class="eem-rot" inert>${a.nome}</span>`
        nav.append(b)
      }
      this.element.append(nav)
    }
    this.element.dataset.lado = this.lado ?? 'dir'
    for (const b of nav.children) {
      b.classList.toggle('active', b.dataset.aba === this.aba)
      b.setAttribute('aria-pressed', String(b.dataset.aba === this.aba))
    }
  }

  _onClose(options) {
    super._onClose?.(options)
    for (const [k, app] of abertas) if (app === this) abertas.delete(k)
  }

  // ------------------------------------------------------------------------------------- ações
  static #abrirFicha() { this.actor.sheet?.render({ force: true }) }

  static #fixar() {
    this.fixada = !this.fixada
    this.window?.header?.querySelector('.leh-fixar')?.classList.toggle('ativo', this.fixada)
  }

  static async #coragem(event, target) {
    const c = this.actor.system.courage
    const delta = parseInt(target.dataset.delta) * (event.shiftKey ? 5 : 1)
    const max = c.max || 999
    await this.actor.update({ 'system.courage.value': Math.clamp((c.value ?? 0) + delta, 0, max) })
  }

  static async #rolarCoragem(event) {
    const s = await sis()
    if (s.dice?.rollAdversaryCourage) return s.dice.rollAdversaryCourage(this.actor, comDialogo(s, event))
    ui.notifications.warn('Rolagem de Coragem do sistema indisponível.')
  }

  static async #rolarAtaque(event) {
    const s = await sis()
    if (s.dice?.rollAttack) return s.dice.rollAttack(this.actor, comDialogo(s, event))
    return rolarSimples(this.actor, parseInt(this.actor.system.attack) || 0, 'Ataque')
  }

  static async #rolarPavor(event) {
    const s = await sis()
    if (s.dice?.rollDread) return s.dice.rollDread(this.actor, comDialogo(s, event))
    const { dreadDie, dreadMod } = this.actor.system
    return new Roll(`1${dreadDie}${dreadMod ? (dreadMod > 0 ? '+' : '') + dreadMod : ''}`).toMessage({ speaker: ChatMessage.getSpeaker({ actor: this.actor }), flavor: 'Pavor' })
  }

  static async #rolarPericia(event, target) {
    const p = target.dataset.pericia
    const s = await sis()
    if (s.dice?.rollSkill) return s.dice.rollSkill(this.actor, p, comDialogo(s, event))
    return rolarSimples(this.actor, parseInt(this.actor.system.skills?.[p]) || 0, PERICIAS[p] ?? p)
  }

  static async #rolarCacaTesouro(event) {
    const s = await sis()
    if (s.dice?.rollTreasureHunting) return s.dice.rollTreasureHunting(this.actor, comDialogo(s, event))
  }

  static async #rolarFormula(event, target) {
    const hab = this._ctx?.habilidades?.[target.closest('[data-hab]')?.dataset.hab]
    const roll = await new Roll(target.dataset.formula).evaluate()
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor: this.actor }), flavor: hab ? `${this.actor.name}: ${hab.nome}` : this.actor.name })
  }

  /** Clique numa moeda: cheia gasta 1 Ponto de Missão; vazia ganha 1. */
  static async #pm(_event, target) {
    const qp = this.actor.system.qp
    const v = (qp.value ?? 0) + (target.dataset.cheio === 'true' ? -1 : 1)
    await this.actor.update({ 'system.qp.value': Math.max(0, v) })
  }

  static async #condicao(_event, target) {
    await this.actor.toggleStatusEffect(target.dataset.status)
  }

  /** Condição citada numa habilidade de adversário: aplica nos alvos marcados; sem alvo, mostra a regra no chat. */
  static async #condicaoAlvo(_event, target) {
    const id = target.dataset.status
    const alvos = [...game.user.targets].map((t) => t.actor).filter(Boolean)
    if (!alvos.length) {
      return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: this.actor }), content: cartao({ titulo: CONDICOES[id] ?? id, sub: 'Condição', img: (CONFIG.statusEffects ?? []).find((e) => e.id === id)?.img, html: game.i18n.localize(`EEM.${id}Description`), cor: 'brasa' }) })
    }
    for (const a of alvos) {
      if (a.isOwner) await a.toggleStatusEffect(id, { active: true })
      else ui.notifications.warn(`Sem permissão para alterar ${a.name}.`)
    }
    ui.notifications.info(`${CONDICOES[id] ?? id}: ${alvos.map((a) => a.name).join(', ')}`)
  }

  static #expandir(event, target) {
    if (event.target.closest('a[href], a.content-link, a.inline-roll, a[data-action]:not([data-action="expandir"]), button:not([data-action="expandir"])')) return
    const linha = target.closest('[data-linha]')
    const k = linha?.dataset.linha
    if (!k) return
    if (this.aberto.has(k)) this.aberto.delete(k); else this.aberto.add(k)
    linha.classList.toggle('aberta', this.aberto.has(k))
  }

  /** Troca de aba sem redesenhar (mantém rolagem e itens abertos). */
  static #aba(_event, target) {
    this.aba = target.dataset.aba
    ultimaAba.set(this.actor?.uuid, this.aba)
    for (const el of this.element.querySelectorAll('.leh-aba')) el.classList.toggle('ativa', el.dataset.aba === this.aba)
    this.#botoesAbas(true)
    const wc = this.element.querySelector('.leh-rola')
    if (wc) wc.scrollTop = 0
    this.setPosition({ height: 'auto' })
  }

  /** Equipar (vestir) ou guardar na mochila. */
  static async #itemVestir(_event, target) {
    const item = this.actor.items.get(target.closest('[data-item-id]')?.dataset.itemId)
    if (item) await item.update({ 'system.worn': !item.system.worn })
  }

  /** + / − na quantidade de um componente; chegar a 0 remove (como na ficha do sistema), com confirmação. */
  static async #componenteQtd(_event, target) {
    const item = this.actor.items.get(target.closest('[data-item-id]')?.dataset.itemId)
    if (!item) return
    const q = (parseInt(item.system.quantity) || 1) + parseInt(target.dataset.delta)
    if (q > 0) return item.update({ 'system.quantity': q })
    const ok = await foundry.applications.api.DialogV2.confirm({
      classes: ['eem-livro'],
      window: { title: 'Gastar o último' },
      yes: { label: 'Gastar e remover' }, no: { label: 'Manter' },
      content: `<p>Este é o último <strong>${esc(item.name)}</strong>. Ele sai do Inventário.</p>`,
    })
    if (ok) await item.delete()
  }

  static #secao(_event, target) {
    const sec = target.closest('[data-secao]')
    const aberta = sec.classList.toggle('fechada') === false
    this.secoes.set(sec.dataset.secao, aberta)
  }

  static async #itemChat(_event, target) {
    const item = this.actor.items.get(target.closest('[data-item-id]')?.dataset.itemId)
    if (!item) return
    const linha = this.element.querySelector(`.leh-item[data-item-id="${item.id}"]`)
    const html = await foundry.applications.ux.TextEditor.implementation.enrichHTML(item.system.description ?? '', { relativeTo: item })
    return paraChat(this.actor, cartao({ titulo: item.name, sub: this.actor.name, img: linha?.querySelector('img')?.getAttribute('src') ?? item.img, html }))
  }

  /** Usar com a automação do módulo do Patreon, se estiver ativo. */
  static async #itemUsar(event, target) {
    const item = this.actor.items.get(target.closest('[data-item-id]')?.dataset.itemId)
    const api = game.modules.get('eem-patreon')?.api
    if (item && api?.usarItem) return api.usarItem(item, { event })
  }

  static async #habChat(_event, target) {
    const hab = this._ctx?.habilidades?.[target.closest('[data-hab]')?.dataset.hab]
    if (!hab) return
    return paraChat(this.actor, cartao({ titulo: hab.nome, sub: this.actor.name, img: hab.icone, html: hab.html, cor: this._ctx.capa }))
  }
}

/** Cartão do chat no visual comum dos módulos de Eem. */
function cartao({ titulo, sub, img, html, cor = 'pergaminho' }) {
  return `<div class="eem-pagina eem-cartao" data-cor="${esc(cor)}"><header>${img ? `<img src="${esc(img)}" alt="">` : ''}<div><h3>${esc(titulo)}</h3><small>${esc(sub)}</small></div></header><div class="corpo">${html ?? ''}</div></div>`
}

/** Publica no chat respeitando o modo de mensagem escolhido. */
async function paraChat(actor, content) {
  const dados = { speaker: ChatMessage.getSpeaker({ actor }), content }
  try { ChatMessage.applyMode?.(dados, game.settings.get('core', 'messageMode')) } catch { /* versão sem messageMode */ }
  return ChatMessage.create(dados)
}

/** Se dá para usar o item com a automação do Patreon, se já foi usado e quando volta. */
function usoDe(api, item) {
  const a = api.autoDe?.(item)
  const temAcao = !!a && !a.passivo && ['uso', 'teste', 'ataque', 'rolar', 'tabela', 'condicao_alvo', 'efeito_proprio', 'efeitos_alvo', 'runas', 'cura_resultado',
    'coragem_temporaria', 'condicao_propria_botao', 'invocar'].some((k) => a[k])
  if (!temAcao) return { usar: false, usada: false }
  if (api.usosRestantes?.(item) === 0) return { usar: true, usada: true, dica: a.uso?.startsWith('combate') ? 'Volta no próximo Combate' : 'Volta na próxima sessão' }
  const teste = a.teste ? [a.teste].flat().map((p) => PERICIAS[p] ?? p).join(' ou ') : a.ataque ? 'Ataque' : ''
  return { usar: true, usada: false, dica: [api.ROTULO_USO?.[a.uso], teste].filter(Boolean).join(', ') }
}

/** Diminui a letra do nome até caber na faixa; nome comprido quebra em duas linhas. */
function ajustarNome(h) {
  if (!h?.clientWidth) return
  h.style.whiteSpace = 'nowrap'
  let t = 34
  h.style.fontSize = `${t}px`
  while (h.scrollWidth > h.clientWidth && t > 24) h.style.fontSize = `${--t}px`
  if (h.scrollWidth <= h.clientWidth) return
  h.style.whiteSpace = 'normal'
  h.style.fontSize = `${t = 21}px`
  while (h.offsetHeight > t * 2.5 && t > 14) h.style.fontSize = `${--t}px`
}

/** Arte com fundo opaco (retrato quadrado) ganha moldura; recorte transparente fica solto. */
function conferirRecorte(img) {
  if (!img) return
  const ver = () => {
    let opaca = true
    try {
      const c = document.createElement('canvas')
      c.width = c.height = 12
      const x = c.getContext('2d', { willReadFrequently: true })
      x.drawImage(img, 0, 0, 12, 12)
      opaca = [[0, 0], [11, 0], [0, 11], [11, 11]].filter(([a, b]) => x.getImageData(a, b, 1, 1).data[3] > 200).length >= 3
    } catch { /* imagem de outro site: trata como opaca */ }
    img.classList.toggle('moldura', opaca)
  }
  if (img.complete && img.naturalWidth) ver()
  else img.addEventListener('load', ver, { once: true })
}

export function tipoFicha(tipoAtor) {
  return { player: 'pc', adversary: 'adv', npc: 'npc', mount: 'montaria' }[tipoAtor]
}

async function rolarSimples(actor, valor, rotulo) {
  const roll = await new Roll(`1d12 ${valor < 0 ? '-' : '+'} ${Math.abs(valor)}`).evaluate()
  return roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor: rotulo })
}
