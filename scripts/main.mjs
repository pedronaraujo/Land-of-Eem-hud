// Land of Eem HUD: ficha resumida que abre junto com o HUD do token (clique com o botão direito).
import { ID } from './dados.mjs'
import { FichaResumida, TEMPLATES, tpl } from './ficha-resumida.mjs'

Hooks.once('init', () => {
  game.settings.register(ID, 'abrirComHUD', {
    name: 'Abrir com o botão direito',
    hint: 'Ao clicar com o botão direito num token (o que abre o HUD do token), a ficha resumida aparece ao lado. Desligado, ela só abre pelo botão no HUD do token.',
    scope: 'client', config: true, type: Boolean, default: true,
  })
  game.settings.register(ID, 'fecharComHUD', {
    name: 'Fechar junto com o HUD do token',
    hint: 'A ficha que abriu com o HUD do token fecha quando ele fecha. Use o alfinete no topo da ficha para mantê-la aberta.',
    scope: 'client', config: true, type: Boolean, default: true,
  })
  game.settings.register(ID, 'adversariosAuto', {
    name: 'Abrir sozinha também para adversários',
    hint: 'Para o Mestre: abre a ficha resumida automaticamente ao clicar com o botão direito em adversários, PNJs e montarias. Desligado, só abre para personagens (os outros pelo botão no HUD do token).',
    scope: 'client', config: true, type: Boolean, default: true,
  })
  foundry.applications.handlebars.loadTemplates([tpl('ficha.hbs'), ...Object.values(TEMPLATES).map(tpl), tpl('comum.hbs')])
})

Hooks.once('ready', () => {
  const mod = game.modules.get(ID)
  if (mod) mod.api = { abrir: (token) => FichaResumida.abrir(token), alternar: (token) => FichaResumida.alternar(token), FichaResumida }
  if (game.system.id !== 'land-of-eem-rpg') console.warn(`${ID} | feito para o sistema land-of-eem-rpg (atual: ${game.system.id}).`)
})

// ------------------------------------------------------------------ integração com o HUD do token
let hudDe = null // id do token cujo HUD está aberto (para não reabrir a ficha a cada novo desenho do HUD)

Hooks.on('renderTokenHUD', (app, html) => {
  const token = app.object ?? app.document?.object
  const actor = token?.actor
  if (!FichaResumida.podeVer(actor)) { hudDe = token?.id ?? null; return }
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app.element
  const col = root?.querySelector('.col.left')
  if (col && !col.querySelector('.leh-botao')) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'control-icon leh-botao'
    b.dataset.tooltip = 'Ficha resumida'
    b.setAttribute('aria-label', 'Ficha resumida')
    b.innerHTML = '<i class="fa-solid fa-scroll" inert></i>'
    b.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); FichaResumida.alternar(token) })
    col.append(b)
  }
  if (hudDe === token.id) return
  hudDe = token.id
  if (!game.settings.get(ID, 'abrirComHUD')) return
  if (actor.type !== 'player' && !game.settings.get(ID, 'adversariosAuto')) return
  FichaResumida.abrir(token, { junto: true })
})

Hooks.on('closeTokenHUD', () => {
  hudDe = null
  if (game.settings.get(ID, 'fecharComHUD')) FichaResumida.fecharDoHUD()
})

// ------------------------------------------------------------------------- manter a ficha em dia
const redesenhar = (apps) => apps.forEach((a) => a.rendered && a.render())
const doAtor = (actor) => actor && redesenhar(FichaResumida.paraAtor(actor))

Hooks.on('updateActor', (actor) => doAtor(actor))
for (const h of ['createItem', 'updateItem', 'deleteItem', 'createActiveEffect', 'updateActiveEffect', 'deleteActiveEffect']) {
  Hooks.on(h, (doc) => doAtor(doc.parent instanceof Actor ? doc.parent : doc.parent?.parent))
}
Hooks.on('updateToken', (tokenDoc) => {
  redesenhar(FichaResumida.paraToken(tokenDoc))
  if (tokenDoc.actor) doAtor(tokenDoc.actor)
})
Hooks.on('deleteToken', (tokenDoc) => FichaResumida.paraToken(tokenDoc).forEach((a) => a.close()))
Hooks.on('canvasTearDown', () => FichaResumida.todas().forEach((a) => a.token && a.close()))
