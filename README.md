# Land of Eem HUD — Ficha resumida

Módulo do Foundry VTT (v14) para o sistema **Land of Eem (Unofficial)** (`land-of-eem-rpg`), inspirado no Mist HUD.

Clique com o **botão direito** num token: junto com o HUD do token aparece, ao lado, uma ficha resumida.

- **Personagens:** três abas, trocadas pelas fitas marcadoras ao lado da janela (no lado oposto ao token):
  - **Personagem:** Coragem (− / +), Ataque, Defesa, Bloqueio e Pavor, condições ativas, Pontos de Missão e as 16 perícias por atributo (clique para rolar com a janela do sistema; Shift pula a janela).
  - **Habilidades:** Habilidades, Benefícios e Peculiaridades (clique para ler; botão de chat). Com o módulo do Patreon ativo, a lista se divide em **Prontas para usar**, **Já usadas** e **Sempre valendo**, com o botão **Usar**.
  - **Inventário:** barra de espaços usados / total (fica vermelha se sobrecarregado), Caça ao Tesouro, itens Equipados e na Mochila (botão para equipar ou guardar), Componentes com + / − e materiais de criação.
- **Adversários:** tipo (Criatura, Bicho, Rastejante, Herói, Demônio) com a cor do tipo, classe e nível, palavras-chave, Coragem (com rolagem de Coragem), Ataque, Defesa, Bloqueio, Pavor, Brio e Ações, Negociar/Domar, habilidades lidas da descrição do Bestiário (dados e condições clicáveis, botão **Atacar** nas que são ataques), Vulnerabilidades e Combate.
- **PNJs e montarias:** versão curta.

No HUD do token há também um botão (pergaminho) para abrir e fechar a ficha. O alfinete no topo da ficha a mantém aberta quando o HUD do token fecha. O livro abre a ficha completa.

Quem vê: personagens, o dono e quem tem permissão de Observador; adversários, PNJs e montarias, só o dono (o Mestre).

Configurações (por usuário): abrir com o botão direito, fechar junto com o HUD do token e abrir sozinha também para adversários.

## Aparência

Mesmo desenho dos outros módulos de Eem: capa de tecido costurada, fitas marcadoras e páginas de papel. O que tem contorno escuro com base grossa é clicável. Com o módulo Fichas Personalizadas ativo, itens e habilidades usam os ícones desenhados dele. A base fica em `styles/eem-livro.css`, igual em todos os módulos.

## Instalação

Manifesto: `https://raw.githubusercontent.com/pedronaraujo/Land-of-Eem-hud/main/module.json`
