# Land of Eem HUD — Ficha resumida

Módulo do Foundry VTT (v14) para o sistema **Land of Eem (Unofficial)** (`land-of-eem-rpg`), inspirado no Mist HUD.

Clique com o **botão direito** num token: junto com o HUD do token aparece, ao lado, uma ficha resumida.

- **Personagens:** três abas, trocadas pelos lugares da trilha ao lado da janela (no lado oposto ao token):
  - **Personagem:** Coragem (− / +), Ataque, Defesa, Bloqueio e Pavor, condições ativas, Pontos de Missão e as 16 perícias por atributo (clique para rolar com a janela do sistema; Shift pula a janela).
  - **Habilidades:** Habilidades, Benefícios e Peculiaridades (clique para ler; botão de chat). Com o módulo do Patreon ativo, a lista se divide em **Prontas para usar**, **Já usadas** e **Sempre valendo**, com o botão **Usar**.
  - **Inventário:** barra de espaços usados / total (fica vermelha se sobrecarregado), Caça ao Tesouro, itens Equipados e na Mochila (botão para equipar ou guardar), Componentes com + / − e materiais de criação.
- **Adversários:** tipo (Criatura, Bicho, Rastejante, Herói, Demônio), classe e nível, palavras-chave, Coragem (com rolagem de Coragem), Ataque, Defesa, Bloqueio, Pavor, Brio e Ações, Negociar/Domar, habilidades lidas da descrição do Bestiário (dados e condições clicáveis, botão **Atacar** nas que são ataques), Vulnerabilidades e Combate.
- **PNJs e montarias:** versão curta.

No HUD do token há também um botão (pergaminho) para abrir e fechar a ficha. O alfinete no topo da ficha a mantém aberta quando o HUD do token fecha. O livro abre a ficha completa.

Quem vê: personagens, o dono e quem tem permissão de Observador; adversários, PNJs e montarias, só o dono (o Mestre).

Configurações (por usuário): abrir com o botão direito, fechar junto com o HUD do token e abrir sozinha também para adversários.

## Aparência

Mesmo desenho das Fichas Personalizadas: a arte do token na frente de um cenário das Mucklands, Perícias em placas de encruzilhada e páginas brancas. O fundo é o que a pessoa escolheu na ficha completa (botão **Fundo**). Sem escolha, ou sem o módulo de fichas, cada tipo de ator tem o seu.

A base fica em `styles/eem-cena.css`, igual nos dois módulos. Ao mudar um, copie para o outro, junto com a arte que ele usa.

Fontes Sancreek, IM Fell DW Pica, Londrina Solid e Jost (SIL Open Font License, em `assets/fontes`).

## Instalação

Manifesto: `https://raw.githubusercontent.com/pedronaraujo/Land-of-Eem-hud/main/module.json`
