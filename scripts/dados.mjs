// Monta os dados que a ficha resumida mostra. Funções puras (sem Foundry), para testar fora do jogo.

export const ID = 'land-of-eem-hud'

/** Fundo: o que a pessoa escolheu na ficha (módulo eem-ficha-personalizada), senão o do tipo do ator. */
const CENARIOS = ['tocos', 'bosque', 'castelo', 'costa', 'acampamento', 'neve', 'penhasco', 'pantano', 'subterra', 'brasas']
const CENARIO_DO_TIPO = { critter: 'penhasco', creature: 'pantano', creeper: 'subterra', hero: 'castelo', fiend: 'brasas' }
export function cenarioDe(actor) {
  const escolhido = actor?.flags?.['eem-ficha-personalizada']?.cenario
  if (CENARIOS.includes(escolhido)) return escolhido
  return (actor?.type === 'adversary' && CENARIO_DO_TIPO[actor.system?.type || 'creature']) || 'tocos'
}

export const PERICIAS = {
  charm: 'Charme', inspire: 'Inspirar', mettle: 'Brio', perception: 'Percepção',
  athletics: 'Atletismo', intimidate: 'Intimidação', might: 'Potência', vitality: 'Vitalidade',
  nimbleness: 'Agilidade', search: 'Busca', sneak: 'Furtividade', trickery: 'Trapaça',
  lore: 'Conhecimento', realms: 'Terras', tinker: 'Gambiarra', wilderness: 'Sobrevivência',
}
export const ATRIBUTOS = {
  vim: { nome: 'Tino', pericias: ['charm', 'inspire', 'mettle', 'perception'] },
  vigor: { nome: 'Vigor', pericias: ['athletics', 'intimidate', 'might', 'vitality'] },
  knack: { nome: 'Pujança', pericias: ['nimbleness', 'search', 'sneak', 'trickery'] },
  knowhow: { nome: 'Saber', pericias: ['lore', 'realms', 'tinker', 'wilderness'] },
}
export const CONDICOES = {
  frightened: 'Apavorado', stunned: 'Atordoado', tired: 'Cansado', blinded: 'Cego', ensorcelled: 'Enfeitiçado',
  weakened: 'Enfraquecido', engulfed: 'Engolfado', entangled: 'Enredado', poisoned: 'Envenenado', wounded: 'Ferido',
  unconscious: 'Inconsciente', slowed: 'Lento', paralyzed: 'Paralisado', prone: 'Prostrado', burning: 'Queimando',
  bleeding: 'Sangrando', deafened: 'Surdo', overburdened: 'Sobrecarregado', ongoingDread: 'Pavor Contínuo',
}
export const TIPOS = {
  creature: { nome: 'Criatura' }, critter: { nome: 'Bicho' }, creeper: { nome: 'Rastejante' },
  hero: { nome: 'Herói' }, fiend: { nome: 'Demônio' },
}
export const CLASSES = { goon: 'Capanga', bruiser: 'Bruto', champion: 'Campeão' }
const SIGLA = { Cp: 'goon', B: 'bruiser', Cm: 'champion' }
const COM_CORAGEM = ['creature', 'critter', 'hero', 'fiend']
const COM_NEGOCIAR = ['creature', 'critter', 'fiend']

export const sinal = (v) => { const n = parseInt(v) || 0; return n >= 0 ? `+${n}` : `−${Math.abs(n)}` }
const pct = (v, m) => `${Math.round(Math.min(Math.max((v ?? 0) / Math.max(1, m ?? 1), 0), 1) * 100)}%`
const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
const chave = (s) => semAcento(s).toLowerCase().trim()
export const textoPuro = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pavor = (s) => (s.dreadDie ? `${s.dreadDie}${s.dreadMod ? (s.dreadMod > 0 ? '+' : '−') + Math.abs(s.dreadMod) : ''}` : '')

const ataque = (s) => ({ id: 'ataque', nome: 'Ataque', valor: sinal(s.attack), acao: 'rolarAtaque', dica: 'Rolar Ataque (1d12 + Ataque + Defesa do alvo)' })
const dadoPavor = (s) => ({ id: 'pavor', nome: 'Pavor', valor: pavor(s) || '0', longo: pavor(s).length > 2, acao: s.dreadDie ? 'rolarPavor' : null, dica: 'Rolar o Dado de Pavor' })
const defesa = (s) => ({ id: 'defesa', nome: 'Defesa', valor: sinal(s.defense) })
const bloqueio = (s) => ({ id: 'bloqueio', nome: 'Bloqueio', valor: String(s.block ?? 0) })

/** Coragem: valor, máximo e largura da barra. */
function coragem(s) {
  const max = s.courage?.max ?? 0
  const valor = s.courage?.value ?? 0
  return { valor, max, pct: pct(valor, max) }
}

/** Condições ativas no ator (ids do sistema), com nome em português. */
export function condicoesAtivas(statuses, efeitos = []) {
  const img = Object.fromEntries(efeitos.map((e) => [e.id, e.img]))
  return [...(statuses ?? [])].filter((id) => CONDICOES[id] || img[id])
    .map((id) => ({ id, nome: CONDICOES[id] ?? id, img: img[id] ?? '' }))
    .sort((a, b) => a.nome.localeCompare(b.nome))
}

/** Item (Habilidade, Benefício, Peculiaridade, Equipamento) em forma de linha compacta. */
export function linhaItem(item, { uso = null } = {}) {
  const nivel = item.system?.level
  return {
    id: item.id, nome: item.name, img: item.img, tipo: item.type,
    sub: uso?.dica || [item.system?.source, item.type === 'ability' && nivel ? `Nível ${nivel}` : null].filter(Boolean).join(', '),
    texto: item.system?.enrichedDescription ?? item.system?.description ?? '',
    usar: !!uso?.usar, usada: !!uso?.usada,
  }
}

// --------------------------------------------------------------------------------------------- PC
/**
 * Personagem (tipo player).
 * @param {object} a  { name, img, system, items: [{id,name,type,img,system}], statuses, efeitos, uso(item) } (uso: { usar, usada, dica }, ou null sem o módulo do Patreon)
 */
export function contextoPC(a) {
  const s = a.system ?? {}
  const itens = a.items ?? []
  const ordem = { ability: 0, perk: 1, quirk: 2 }
  const cartas = itens.filter((i) => i.type in ordem).sort((x, y) => ordem[x.type] - ordem[y.type] || (x.sort ?? 0) - (y.sort ?? 0))
    .map((i) => linhaItem(i, { uso: a.uso?.(i) }))
  // Com a automação do Patreon, o que dá para usar vem primeiro; sem ela, separa pelo tipo.
  const grupos = (a.uso ? [
    { id: 'prontas', nome: 'Prontas para usar', itens: cartas.filter((c) => c.usar && !c.usada) },
    { id: 'usadas', nome: 'Já usadas', itens: cartas.filter((c) => c.usada) },
    { id: 'sempre', nome: 'Sempre valendo', itens: cartas.filter((c) => !c.usar) },
  ] : [
    { id: 'ability', nome: 'Habilidades', itens: cartas.filter((c) => c.tipo === 'ability') },
    { id: 'perk', nome: 'Benefícios', itens: cartas.filter((c) => c.tipo === 'perk') },
    { id: 'quirk', nome: 'Peculiaridades', itens: cartas.filter((c) => c.tipo === 'quirk') },
  ]).filter((g) => g.itens.length)
  const equip = (filtro) => itens.filter((i) => i.type === 'gear' && filtro(i)).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)).map(linhaEquipamento)
  const componentes = itens.filter((i) => i.type === 'component').sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)).map(linhaComponente)
  const invMax = Math.max(0, parseInt(s.inventory?.max) || 0)
  const invUsado = Math.max(0, parseInt(s.inventory?.value) || 0)
  const qmax = Math.max(0, s.qp?.max ?? 0)
  const qval = s.qp?.value ?? 0
  return {
    tipo: 'pc',
    nome: a.name, img: a.img,
    linha: [s.class, s.folk, `Nível ${s.level ?? 1}`].filter(Boolean).join(', '),
    coragem: coragem(s),
    stats: [ataque(s), dadoPavor(s), defesa(s), bloqueio(s)],
    pm: Array.from({ length: Math.max(qmax, qval) }, (_, i) => ({ n: i + 1, cheio: i < qval })),
    postes: [['vim', 'knack'], ['vigor', 'knowhow']].map((ids, i) => ({ lado: i ? 'd' : 'e', atributos: ids.map((id) => [id, ATRIBUTOS[id]]).map(([id, at]) => ({
      id, nome: at.nome, valor: sinal(s.attributes?.[id]),
      pericias: at.pericias.map((p) => ({ id: p, nome: PERICIAS[p], valor: sinal(s.skills?.[p]), alto: (s.skills?.[p] ?? 0) > 0, baixo: (s.skills?.[p] ?? 0) < 0 })),
    })) })),
    cacaTesouro: sinal(s.treasureHunting),
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
    grupos,
    inventario: {
      usado: invUsado, max: invMax, pct: pct(invUsado, invMax),
      sobrecarregado: invMax > 0 && invUsado > invMax,
      materiais: parseInt(s.crafting?.materials) || 0,
      grupos: [
        { id: 'worn', nome: 'Equipados', itens: equip((i) => !!i.system?.worn), vazio: 'Nada equipado.' },
        { id: 'carried', nome: 'Mochila', itens: equip((i) => !i.system?.worn), vazio: 'Mochila vazia.' },
      ],
      componentes,
    },
  }
}

const espacos = (v) => {
  const n = parseInt(v)
  if (isNaN(n)) return ''
  return n === 0 ? 'Sem espaço' : `${n} ${n === 1 ? 'espaço' : 'espaços'}`
}

/** Equipamento (gear): vestido ou na mochila, com os espaços que ocupa. */
export function linhaEquipamento(item) {
  const q = parseInt(item.system?.quantity)
  return {
    id: item.id, nome: item.name, img: item.img,
    sub: [espacos(item.system?.slots), q > 1 ? `×${q}` : null].filter(Boolean).join(', '),
    texto: item.system?.enrichedDescription ?? item.system?.description ?? '',
    vestido: !!item.system?.worn,
  }
}

export const COMPONENTES = {
  beast: { nome: 'Fera', icone: 'pata' }, elemental: { nome: 'Elemental', icone: 'pedra' },
  fish: { nome: 'Peixe', icone: 'peixe' }, herb: { nome: 'Erva', icone: 'erva' },
}

/** Componente de criação: ícone do tipo e quantidade. */
export function linhaComponente(item) {
  const t = COMPONENTES[item.system?.type]
  return {
    id: item.id, nome: item.name, img: item.img,
    icone: t?.icone ?? 'pocao', sub: t?.nome ?? '',
    qtd: parseInt(item.system?.quantity) || 1,
    texto: item.system?.enrichedDescription ?? item.system?.description ?? '',
  }
}

// -------------------------------------------------------------------------------------- adversário
/** Dados em texto (1d6, d8+1) viram links de rolagem; condições em MAIÚSCULAS viram links. */
export function realcar(html) {
  let dentroLink = 0
  const COND = Object.fromEntries(Object.entries(CONDICOES).map(([id, n]) => [chave(n).toUpperCase(), id]))
  const cond = (palavra) => {
    const p = semAcento(palavra).toUpperCase().replace(/\s+/g, ' ')
    for (const c of [p, p.replace(/S$/, ''), p.replace(/AS?$/, 'O'), p.replace(/ES$/, '')]) if (COND[c]) return COND[c]
    return null
  }
  return String(html ?? '').split(/(<[^>]+>)/).map((p) => {
    if (p.startsWith('<')) { if (/^<a[\s>]/i.test(p)) dentroLink++; else if (/^<\/a>/i.test(p)) dentroLink = Math.max(0, dentroLink - 1); return p }
    if (dentroLink) return p
    return p
      .replace(/\b(\d*d(?:4|6|8|10|12|20|100))(\s*[+−-]\s*\d+)?\b/g, (m, d, mod) => {
        const f = (d.startsWith('d') ? `1${d}` : d) + (mod ? mod.replace(/\s/g, '').replace('−', '-') : '')
        return `<a class="leh-dado" data-action="rolarFormula" data-formula="${f}" data-tooltip="Rolar ${f}">${m}</a>`
      })
      .replace(/(?<!\p{L})(PAVOR CONT[IÍ]NUO|\p{Lu}{4,})(?!\p{L})/gu, (m) => {
        const id = cond(m)
        return id ? `<a class="leh-cond-link" data-action="condicaoAlvo" data-status="${id}" data-tooltip="${esc(CONDICOES[id])}: aplicar aos alvos marcados">${m}</a>` : m
      })
  }).join('')
}

const FREQ = [
  [/uma vez a cada (\d+) rodadas/i, (m) => `A cada ${m[1]} rodadas`], [/a cada (\d+) rodadas/i, (m) => `A cada ${m[1]} rodadas`],
  [/uma vez (?:a cada|por) rodada/i, () => '1 vez por rodada'], [/uma vez por combate/i, () => '1 vez por Combate'],
  [/uma vez por conflito/i, () => '1 vez por Conflito'], [/uma vez por (?:cena|encontro)/i, () => '1 vez por cena'],
  [/uma vez por (?:dia|sess[aã]o)/i, () => '1 vez por dia'], [/quando (?:é |for )?derrotad/i, () => 'Ao ser derrotado'],
  [/once per round/i, () => '1 vez por rodada'], [/once per (?:combat|conflict)/i, () => '1 vez por Conflito'],
]
const frequencia = (txt) => { for (const [rx, f] of FREQ) { const m = txt.match(rx); if (m) return f(m) } return '' }

/** Pedaços de primeiro nível (<p>, <ul>...) de um trecho de HTML. */
function blocos(html) {
  const out = []
  const rx = /<(p|ul|ol|table|blockquote|div|h4|h5|figure)\b[^>]*>[\s\S]*?<\/\1>/gi
  let m, fim = 0
  while ((m = rx.exec(html))) {
    const solto = html.slice(fim, m.index).trim()
    if (solto) out.push(solto)
    out.push(m[0]); fim = rx.lastIndex
  }
  const resto = html.slice(fim).trim()
  if (resto) out.push(resto)
  return out
}

const SECOES_RESUMO = ['vulnerabilidades', 'vulnerabilities', 'combate', 'combat']

/**
 * Lê a descrição do adversário (formato do Bestiário PT-BR: seções <h3> e habilidades em <strong class="ability">).
 * Devolve as habilidades e as seções curtas que interessam na mesa (Vulnerabilidades, Combate).
 */
export function lerDescricao(html, classe) {
  html = String(html ?? '')
  const habilidades = []
  const secoes = []
  const partes = html.split(/<h3[^>]*>([\s\S]*?)<\/h3>/i)
  // secao=true: dentro de "Habilidades", qualquer <strong> no começo do parágrafo abre uma habilidade.
  const pegarHabs = (corpo, secao) => {
    let atual = null
    for (const b of blocos(corpo)) {
      const m = b.match(/^<p[^>]*>\s*<strong([^>]*)>([\s\S]*?)<\/strong>([\s\S]*)<\/p>$/i)
      if (m && (/class="ability"/.test(m[1]) || (secao && textoPuro(m[2]).length < 60))) {
        let nome = textoPuro(m[2]).replace(/[.:]\s*$/, '')
        let so = null
        nome = nome.replace(/\s*\(((?:Cp|B|Cm)(?:\s*,\s*(?:Cp|B|Cm))*)\)\s*$/, (_x, s) => { so = s.split(/\s*,\s*/).map((x) => SIGLA[x]); return '' })
        atual = { nome, so, partes: [`<p>${m[3].trim()}</p>`] }
        habilidades.push(atual)
      } else if (atual) atual.partes.push(b)
    }
  }
  pegarHabs(partes[0], false)
  for (let i = 1; i < partes.length; i += 2) {
    const titulo = textoPuro(partes[i])
    const k = chave(titulo)
    if (k === 'habilidades' || k === 'abilities') pegarHabs(partes[i + 1] ?? '', true)
    else if (SECOES_RESUMO.includes(k)) secoes.push({ titulo, html: realcar(partes[i + 1] ?? ''), perigo: k.startsWith('vulner') })
  }
  return {
    habilidades: habilidades.map((h, i) => {
      const txt = textoPuro(h.partes.join(' '))
      return {
        i, nome: h.nome,
        html: h.partes.join(''),
        texto: realcar(h.partes.join('')),
        freq: frequencia(txt),
        ataque: /\b(ataque|ataques|atacar|ataca|acerto)\b/i.test(txt),
        so: h.so ? `Só ${h.so.map((c) => CLASSES[c]).filter(Boolean).join(', ')}` : '',
        inativa: !!(h.so && classe && !h.so.includes(classe)),
      }
    }),
    secoes,
  }
}

/**
 * Adversário (tipo adversary).
 * @param {object} a  { name, img, system, statuses, efeitos, descricao (HTML já enriquecido) }
 */
export function contextoAdversario(a) {
  const s = a.system ?? {}
  const tipo = s.type || 'creature'
  const lido = lerDescricao(a.descricao ?? s.description, s.class)
  const stats = [ataque(s), dadoPavor(s)]
  if (COM_CORAGEM.includes(tipo)) stats.push({ id: 'brio', nome: 'Brio', valor: sinal(s.skills?.mettle), acao: 'rolarPericia', pericia: 'mettle', dica: 'Rolar Brio' })
  if (tipo !== 'creeper') stats.push(defesa(s))
  stats.push(bloqueio(s))
  if (s.actions) stats.push({ id: 'acoes', nome: 'Ações', valor: String(s.actions) })
  if (COM_NEGOCIAR.includes(tipo) && s.parley) stats.push({ id: 'negociar', nome: tipo === 'critter' ? 'Domar' : 'Negociar', valor: String(s.parley), longo: String(s.parley).length > 2 })
  return {
    tipo: 'adv',
    nome: a.name, img: a.img,
    capa: tipo,
    linha: [TIPOS[tipo]?.nome ?? tipo, COM_NEGOCIAR.includes(tipo) || tipo === 'hero' ? CLASSES[s.class] : null, `Nível ${s.level ?? 1}`].filter(Boolean).join(', '),
    temCoragem: COM_CORAGEM.includes(tipo),
    rolarCoragem: COM_CORAGEM.includes(tipo) && tipo !== 'hero' && !!s.class,
    coragem: coragem(s),
    stats,
    palavras: s.keywords ?? [],
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
    habilidades: lido.habilidades,
    secoes: lido.secoes,
  }
}

// ---------------------------------------------------------------------------------- PNJ e montaria
export function contextoNPC(a) {
  const s = a.system ?? {}
  return {
    tipo: 'npc', nome: a.name, img: a.img,
    linha: [s.folk, s.job].filter(Boolean).join(', '),
    campos: [{ nome: 'Motivação', valor: s.motivation }, { nome: 'Detalhe', valor: s.detail }].filter((c) => c.valor),
    descricao: a.descricao ?? s.description ?? '',
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
  }
}

export function contextoMontaria(a) {
  const s = a.system ?? {}
  const stats = []
  if (s.hasAttack) stats.push(ataque(s))
  if (s.dreadDie) stats.push(dadoPavor(s))
  stats.push(bloqueio(s))
  return {
    tipo: 'montaria', nome: a.name, img: a.img, linha: 'Montaria',
    temCoragem: !!s.hasCourage, coragem: coragem(s), stats,
    atributos: s.hasAttributes ? Object.entries(ATRIBUTOS).map(([id, at]) => ({ id, nome: at.nome, valor: sinal(s.attributes?.[id]), pericias: [] })) : [],
    descricao: a.descricao ?? s.description ?? '',
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
  }
}

export function contexto(a, tipoAtor) {
  if (tipoAtor === 'player') return contextoPC(a)
  if (tipoAtor === 'adversary') return contextoAdversario(a)
  if (tipoAtor === 'npc') return contextoNPC(a)
  if (tipoAtor === 'mount') return contextoMontaria(a)
  return null
}
