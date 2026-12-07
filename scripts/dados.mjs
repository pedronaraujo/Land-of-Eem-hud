// Monta os dados que a ficha resumida mostra. Funções puras (sem Foundry), para testar fora do jogo.

export const ID = 'land-of-eem-hud'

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
  creature: { nome: 'Criatura', cor: '#2F5D4A' }, critter: { nome: 'Bicho', cor: '#B0301C' }, creeper: { nome: 'Rastejante', cor: '#5B3F7A' },
  hero: { nome: 'Herói', cor: '#2E5A8A' }, fiend: { nome: 'Demônio', cor: '#8E2A1E' },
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

/** Coragem: valor, máximo e largura da barra. */
function coragem(s) {
  const max = s.courage?.max ?? 0
  const valor = s.courage?.value ?? 0
  return { valor, max, pct: pct(valor, max), baixa: max > 0 && valor / max <= 0.34 }
}

/** Condições ativas no ator (ids do sistema), com nome em português. */
export function condicoesAtivas(statuses, efeitos = []) {
  const img = Object.fromEntries(efeitos.map((e) => [e.id, e.img]))
  return [...(statuses ?? [])].filter((id) => CONDICOES[id] || img[id])
    .map((id) => ({ id, nome: CONDICOES[id] ?? id, img: img[id] ?? '' }))
    .sort((a, b) => a.nome.localeCompare(b.nome))
}

/** Item (Habilidade, Benefício, Peculiaridade, Equipamento) em forma de linha compacta. */
export function linhaItem(item, { usar = false } = {}) {
  const nivel = item.system?.level
  return {
    id: item.id, nome: item.name, img: item.img,
    sub: [item.system?.source, item.type === 'ability' && nivel ? `Nv ${nivel}` : null].filter(Boolean).join(' · '),
    texto: item.system?.enrichedDescription ?? item.system?.description ?? '',
    usar,
  }
}

// --------------------------------------------------------------------------------------------- PC
/**
 * Personagem (tipo player).
 * @param {object} a  { name, img, system, items: [{id,name,type,img,system}], statuses, efeitos, podeUsar(item) }
 */
export function contextoPC(a) {
  const s = a.system ?? {}
  const itens = a.items ?? []
  const grupo = (tipo, filtro = () => true) => itens.filter((i) => i.type === tipo && filtro(i))
    .sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)).map((i) => linhaItem(i, { usar: !!a.podeUsar?.(i) }))
  const grupos = [
    { id: 'ability', nome: 'Habilidades', itens: grupo('ability') },
    { id: 'perk', nome: 'Benefícios', itens: grupo('perk') },
    { id: 'quirk', nome: 'Peculiaridades', itens: grupo('quirk') },
  ].filter((g) => g.itens.length)
  const equip = (filtro) => itens.filter((i) => i.type === 'gear' && filtro(i)).sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)).map(linhaEquipamento)
  const componentes = itens.filter((i) => i.type === 'component').sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0)).map(linhaComponente)
  const invMax = Math.max(0, parseInt(s.inventory?.max) || 0)
  const invUsado = Math.max(0, parseInt(s.inventory?.value) || 0)
  const qmax = Math.max(0, s.qp?.max ?? 0)
  const qval = s.qp?.value ?? 0
  return {
    tipo: 'pc',
    nome: a.name, img: a.img,
    linha: [s.class, s.folk, s.homeland].filter(Boolean).join(' · '),
    nivel: s.level ?? 1,
    coragem: coragem(s),
    stats: [
      { id: 'ataque', nome: 'Ataque', valor: sinal(s.attack), acao: 'rolarAtaque', dica: 'Rolar Ataque (1d12 + Ataque + Defesa do alvo)' },
      { id: 'defesa', nome: 'Defesa', valor: sinal(s.defense) },
      { id: 'bloqueio', nome: 'Bloqueio', valor: String(s.block ?? 0) },
      { id: 'pavor', nome: 'Pavor', valor: pavor(s) || '—', acao: s.dreadDie ? 'rolarPavor' : null, dica: 'Rolar o Dado de Pavor' },
    ],
    pm: Array.from({ length: Math.max(qmax, qval) }, (_, i) => ({ n: i + 1, cheio: i < qval })),
    pmTexto: `${qval}/${qmax}`,
    atributos: Object.entries(ATRIBUTOS).map(([id, at]) => ({
      id, nome: at.nome, valor: sinal(s.attributes?.[id]),
      pericias: at.pericias.map((p) => ({ id: p, nome: PERICIAS[p], valor: sinal(s.skills?.[p]), alto: (s.skills?.[p] ?? 0) > 0, baixo: (s.skills?.[p] ?? 0) < 0 })),
    })),
    cacaTesouro: s.treasureHunting ?? 0,
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
    grupos,
    inventario: {
      usado: invUsado, max: invMax, pct: pct(invUsado, invMax),
      sobrecarregado: invMax > 0 && invUsado > invMax,
      quase: invMax > 0 && invUsado <= invMax && invUsado / invMax >= 0.8,
      materiais: parseInt(s.crafting?.materials) || 0,
      grupos: [
        { id: 'worn', nome: 'Equipados', icone: 'fa-shirt', itens: equip((i) => !!i.system?.worn), vazio: 'Nada equipado' },
        { id: 'carried', nome: 'Mochila', icone: 'fa-backpack', itens: equip((i) => !i.system?.worn), vazio: 'Mochila vazia' },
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
    sub: [espacos(item.system?.slots), q > 1 ? `×${q}` : null].filter(Boolean).join(' · '),
    texto: item.system?.enrichedDescription ?? item.system?.description ?? '',
    vestido: !!item.system?.worn,
  }
}

export const COMPONENTES = {
  beast: { nome: 'Fera', icone: 'fa-paw' }, elemental: { nome: 'Elemental', icone: 'fa-mountain' },
  fish: { nome: 'Peixe', icone: 'fa-fish' }, herb: { nome: 'Erva', icone: 'fa-seedling' },
}

/** Componente de criação: ícone do tipo e quantidade. */
export function linhaComponente(item) {
  const t = COMPONENTES[item.system?.type]
  return {
    id: item.id, nome: item.name, img: item.img,
    icone: t?.icone ?? 'fa-flask', sub: t?.nome ?? '',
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
        return `<a class="leh-dado" data-action="rolarFormula" data-formula="${f}" data-tooltip="Rolar ${f}"><i class="fas fa-dice-d6"></i>${m}</a>`
      })
      .replace(/(?<!\p{L})(PAVOR CONT[IÍ]NUO|\p{Lu}{4,})(?!\p{L})/gu, (m) => {
        const id = cond(m)
        return id ? `<a class="leh-cond-link" data-action="condicaoAlvo" data-status="${id}" data-tooltip="${esc(CONDICOES[id])}: aplicar aos alvos marcados">${m}</a>` : m
      })
  }).join('')
}

const FREQ = [
  [/uma vez a cada (\d+) rodadas/i, (m) => `A cada ${m[1]} rodadas`], [/a cada (\d+) rodadas/i, (m) => `A cada ${m[1]} rodadas`],
  [/uma vez (?:a cada|por) rodada/i, () => '1× por rodada'], [/uma vez por combate/i, () => '1× por Combate'],
  [/uma vez por conflito/i, () => '1× por Conflito'], [/uma vez por (?:cena|encontro)/i, () => '1× por cena'],
  [/uma vez por (?:dia|sess[aã]o)/i, () => '1× por dia'], [/quando (?:é |for )?derrotad/i, () => 'Ao ser derrotado'],
  [/once per round/i, () => '1× por rodada'], [/once per (?:combat|conflict)/i, () => '1× por Conflito'],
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
  const stats = [
    { id: 'ataque', nome: 'Ataque', valor: sinal(s.attack), acao: 'rolarAtaque', dica: 'Rolar Ataque (1d12 + Ataque + Defesa do alvo)' },
  ]
  if (tipo !== 'creeper') stats.push({ id: 'defesa', nome: 'Defesa', valor: sinal(s.defense) })
  stats.push({ id: 'bloqueio', nome: 'Bloqueio', valor: String(s.block ?? 0) })
  stats.push({ id: 'pavor', nome: 'Pavor', valor: pavor(s) || '—', acao: s.dreadDie ? 'rolarPavor' : null, dica: 'Rolar o Dado de Pavor' })
  if (COM_CORAGEM.includes(tipo)) stats.push({ id: 'brio', nome: 'Brio', valor: sinal(s.skills?.mettle), acao: 'rolarPericia', pericia: 'mettle', dica: 'Rolar Brio' })
  if (s.actions) stats.push({ id: 'acoes', nome: 'Ações', valor: String(s.actions) })
  return {
    tipo: 'adv',
    nome: a.name, img: a.img,
    tipoAdv: { id: tipo, nome: TIPOS[tipo]?.nome ?? tipo, cor: TIPOS[tipo]?.cor ?? '#6B4A26' },
    linha: [TIPOS[tipo]?.nome ?? tipo, COM_NEGOCIAR.includes(tipo) || tipo === 'hero' ? CLASSES[s.class] : null, `Nível ${s.level ?? 1}`].filter(Boolean).join(' · '),
    temCoragem: COM_CORAGEM.includes(tipo),
    rolarCoragem: COM_CORAGEM.includes(tipo) && tipo !== 'hero' && !!s.class,
    coragem: coragem(s),
    stats,
    negociar: COM_NEGOCIAR.includes(tipo) && s.parley ? { rotulo: tipo === 'critter' ? 'Domar' : 'Negociar', valor: s.parley } : null,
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
    linha: [s.folk, s.job].filter(Boolean).join(' · '),
    campos: [{ nome: 'Motivação', valor: s.motivation }, { nome: 'Detalhe', valor: s.detail }].filter((c) => c.valor),
    descricao: a.descricao ?? s.description ?? '',
    condicoes: condicoesAtivas(a.statuses, a.efeitos),
  }
}

export function contextoMontaria(a) {
  const s = a.system ?? {}
  const stats = []
  if (s.hasAttack) stats.push({ id: 'ataque', nome: 'Ataque', valor: sinal(s.attack), acao: 'rolarAtaque', dica: 'Rolar Ataque' })
  stats.push({ id: 'bloqueio', nome: 'Bloqueio', valor: String(s.block ?? 0) })
  if (s.dreadDie) stats.push({ id: 'pavor', nome: 'Pavor', valor: pavor(s), acao: 'rolarPavor', dica: 'Rolar o Dado de Pavor' })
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
