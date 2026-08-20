# HorizonCRM — React

Versão React do projeto de TCC (HorizonCRM), com os mesmos módulos e funções da versão Streamlit — atualizada conforme o último commit do repositório.

## Como executar

```bash
npm install
npm run dev
```

Acesse http://localhost:5173

## Módulos

| Módulo | Funções |
|---|---|
| **Mapa** | Pins por lat/lng (OpenStreetMap/Leaflet), cores por etapa, popup com próxima atividade e progresso do checklist, filtros (segmento, oportunidade, etapa), KPIs (clientes, valor, segmento dominante, **qualidade da carteira** por score ponderado), painel do cliente com **próximo passo**, link **Google Maps** e atalho **Abrir na Agenda**, cadastro via **CEP** (ViaCEP + Nominatim) no botão flutuante, tabela "Próximos do próximo passo", editar/deletar |
| **Kanban** | Funil Frio → Morno → Quente → Ganhou/Perdeu, drag-and-drop, checklist por etapa com progresso, editar cliente, histórico de alterações, status derivado da etapa |
| **Agenda** | Calendário mensal, painel "Atividades do dia", KPIs (total, hoje, próx. 7 dias, pendentes, vencidas), **sugestão inteligente** (sorteia cliente e sugere próxima atividade a partir do checklist, com inferência de tipo/prioridade), modal com abas Detalhes/Editar, criar/concluir/excluir, botão flutuante |
| **Dashboard** | KPIs de carteira e atividades, conversão, gráficos (por dia da semana, por etapa, por tipo), feedbacks táticos, atividades recentes, clientes por etapa |
| **Clientes** | Tabela geral com busca e export CSV (UTF-8 com BOM, separador `;`) |

## O que mudou nesta atualização

- **Rebrand** GeoCRM → HorizonCRM (sidebar, home, rodapé, título, nome do CSV).
- **Mapa**: KPIs de segmento dominante e qualidade da carteira (score Alta=4, Média Alta=3, Média=2, Baixa=1); popup enriquecido; painel com próximo passo, Google Maps e atalho para Agenda; cadastro só via CEP num modal (botão flutuante); tabela "Próximos do próximo passo".
- **Agenda**: sugestão inteligente de próxima atividade; painel do dia ao clicar numa data; modal com abas Detalhes/Editar; prefill do formulário a partir da sugestão; botão flutuante.

## Arquitetura

```
src/
├── services/          # Camada de dados — espelha os services Python do TCC
│   ├── storage.js     # Persistência (localStorage) — troque aqui para plugar uma API
│   ├── seed.js        # Dados de exemplo
│   ├── clienteService.js    # + qualidade da carteira, próxima etapa, oportunidade
│   ├── agendaService.js
│   ├── checklistService.js  # + resumo de atividades da etapa
│   ├── sugestaoService.js   # NOVO — lógica da sugestão inteligente da agenda
│   └── geoService.js        # ViaCEP + Nominatim + link Google Maps
├── components/        # Sidebar, KpiCard, Badge, Modal
├── pages/             # Home, Mapa, Kanban, Agenda, Dashboard, Clientes
└── styles/global.css  # Mesmos tokens de design do styles.py
```

## Migração para backend

Os dados ficam no localStorage (chaves `horizon`/`geocrm:*`). Para plugar num backend real (FastAPI/Express + PostgreSQL com o schema do TCC), basta reescrever `src/services/storage.js` chamando a API via `fetch` — as assinaturas dos services não mudam.

## Atualização — Mapa e Kanban

### Mapa
- **Pins reais** (marcadores em gota) no lugar das bolinhas, coloridos por etapa.
- **Clique no pin mostra o cliente** no painel lateral (nome, dados, próximo passo) — não abre cadastro. O cadastro fica só no botão flutuante (+).
- **Ir para o local**: botão que abre a posição do cliente no Google Maps.
- **CEP corrigido**: a geocodificação agora busca em cascata — primeiro por `postalcode` (mais preciso), depois busca estruturada por rua/cidade/uf, depois textual, e por fim o centro da cidade. Tudo travado em `countrycodes=br`. Isso resolve o problema do CEP cair no lugar errado.

### Kanban
- Visual **mais limpo e moderno**: colunas com header colorido suave, cards com barra de progresso e checklist recolhível.
- **Avanço manual controlado pelo checklist**: o botão "Avançar" só habilita quando o checklist da etapa está 100% concluído. Ao avançar, o lead sobe de etapa e o checklist da nova etapa começa zerado.
- **Ganhar**: só é permitido quando **todas** as etapas anteriores (Frio, Morno, Quente) estão 100% concluídas.
- **Perder**: abre um modal pedindo **justificativa** (motivo pré-definido + detalhe opcional em texto livre). O motivo fica gravado no card e no histórico do cliente.

## Atualização — Sidebar, Card padronizado, telas e Dashboard por temas

### Menu lateral
- **Retrátil**: botão no topo recolhe a sidebar para só ícones (largura 72px) e expande de volta. No estado recolhido, cada item mostra tooltip com o nome.

### Card do cliente padronizado (Mapa + Kanban)
Um único componente (`CardCliente`) abre como **modal central** nas duas telas, com 5 abas:
- **Negócio**: valor, dia que ganhou, segmento, responsável, estabelecimento, oportunidade; **próxima atividade** em destaque; e campo de **Observações** centralizado (salvável).
- **Pessoa**: dados do contato/responsável (nome, cargo, telefone, e-mail).
- **Empresa**: razão social, CNPJ, ramo, funcionários, endereço completo.
- **Atividades**: checklist separado por temperatura (Frio, Morno, Quente) + atividades agendadas do cliente.
- **Histórico**: linha do tempo de todas as alterações.

### Mapa
- Apenas o mapa, com os **filtros acima** (segmento, oportunidade, etapa, responsável).
- Clique no pin abre o **card do cliente** (não o cadastro).
- **Abaixo do mapa**: só a sugestão de próxima atividade.
- **FAB de cadastro** mantido.

### Kanban
- Cards com **drag-and-drop** entre as colunas (arrastar aplica as regras de negócio).
- Clique no card abre o **mesmo card padronizado** do mapa.
- **Filtros** iguais aos do mapa (segmento, oportunidade, responsável).
- **FAB de cadastro** adicionado.
- Regras mantidas: avanço exige checklist da etapa completo; **Ganhar** só habilita com Frio+Morno+Quente 100%; **Perder** exige justificativa (motivo + texto livre).
- **Editar** abre modal com **todos os dados** do cliente (negócio, pessoa, empresa).

### Dashboard
- **Feedbacks no topo**, sempre visíveis.
- **Seletor de temas**: Carteira • Atividades e rotina comercial • Informações do funil. Cada tema mostra seus próprios KPIs e gráficos.

## Atualização — Produtos, estoque, check e vendedor

### Correções
- **Bug do check corrigido**: na aba Atividades do card, o checklist agora tem checkboxes reais e clicáveis (antes era só leitura).
- **Campo "Enviar arquivos"** adicionado na aba Atividades (visual, ainda não funcional, como solicitado).

### Produtos no card (vários por card)
Nova aba **Produtos** no card do cliente. Cada cliente pode ter vários produtos, escolhendo o serial do estoque disponível + **plano** (Plano 1/2/3) + **modalidade** (Aluguel / Venda / Comodato / Cliente já possui). "Cliente já possui" não consome item do estoque.

Atribuir um produto marca o item como "Em uso"; remover o produto libera de volta ao estoque.

### Avatar do vendedor
Cards do Kanban mostram o vendedor responsável: foto se houver, senão as iniciais (GB = Gabriel, V1 = Vendedor 1) sobre a cor do usuário.

### Aba Produtos — controle de estoque interativo
Nova tela **Produtos** (no menu), no estilo do Dashboard: KPIs (total, disponíveis, em uso, fora do estoque) e tabela com relação modelo/serial/status/cliente/plano/modalidade. Permite **cadastrar** (serial único), **liberar** (volta ao estoque), **remover do estoque** com **motivo** (troca/defeito → fica "Fora do estoque") e **retornar** ao estoque. Filtros por modelo, status, busca por produto e por cliente.

O produto é genérico — pode representar qualquer item comercializado (equipamento, serviço, plano etc). Personalize a lista de modelos em `src/services/produtoService.js` conforme o catálogo real do seu negócio. Modelos de exemplo: Modelo Básico, Modelo Intermediário, Modelo Avançado, Modelo Premium, Modelo Profissional.

## Atualização — Geolocalização, busca, regras e estoque

### Mapa e CEP
- **Geocodificação corrigida**: agora tenta primeiro o endereço estruturado (rua + cidade + UF), que o Nominatim resolve bem no Brasil, e rejeita resultados de nível "cidade" (que caíam no centro). O CEP entra como reforço, e o centro da cidade é só fallback consciente (avisado na tela). Resolve o caso do CEP que caía no centro do mapa.
- **Lupa de pesquisa no mapa**: campo sobreposto que busca cliente por nome e voa até o pin.
- **Pins** já vinham no lugar das bolinhas; mantidos.

### Cadastro de cliente
- **Buscar CEP** agora é um botão separado do **Cadastrar**. Ao buscar, mostra o endereço encontrado e um **mini-mapa de conferência**; só depois você confirma o cadastro. Se a rua não for encontrada com precisão, avisa que caiu no centro da cidade.

### Card do cliente
- **Sem barra de rolagem horizontal nas abas**: as 6 abas agora se distribuem na largura, e o card ficou maior (720px).
- **Aba Produtos**: ao adicionar um produto, há uma **lupa de busca por serial/modelo** que filtra o estoque disponível (útil quando há muitos itens).

### Regras de negócio (atualizadas)
- **Ganhar** e **Perder** podem ser feitos de **qualquer etapa**.
- **Subir de etapa** (Frio→Morno→Quente) continua exigindo o checklist da etapa atual 100% concluído.
- **Ao Ganhar**, o sistema **marca automaticamente todas as atividades de todas as etapas como concluídas**.
- **Perder** continua exigindo justificativa (motivo + texto livre).

### Página de Produtos (estoque)
- Itens **Fora do estoque** ficam ocultos por padrão; um checkbox **"Mostrar fora do estoque"** os exibe quando necessário, para não poluir a visão.

## Correção — tela preta ao adicionar produto

Bug: ao abrir o formulário de adicionar produto no card do cliente, a tela ficava preta. Causa: o ícone `Search` (lupa de busca por serial) era usado no formulário mas faltava na lista de imports do `lucide-react` em `CardCliente.jsx` — um `ReferenceError` que só aparece em runtime (o build não detecta identificadores não declarados). Corrigido adicionando `Search` aos imports. Fluxo de adicionar produto validado.

## Atualização — Rotas com múltiplas paradas (Google Maps)

### Ir à loja real do cliente
O botão "Ir para o local" e as rotas agora usam **nome + endereço** do cliente em vez da coordenada. Assim o Google Maps resolve pelo cadastro do estabelecimento (Google Meu Negócio) e leva à porta da loja quando ela existe no Google. A coordenada continua como reserva, usada só quando não há texto de endereço.

### Montar rota (até 6 paradas)
No mapa, o botão **"Montar rota"** ativa o modo de seleção:
- Toque nos clientes no mapa para adicioná-los à rota (limite de **6 paradas**, regra do sistema).
- Um painel mostra as paradas na ordem de visita, com opção de remover cada uma ou limpar tudo.
- **"Abrir rota no Google Maps"** gera um link `maps/dir/` com destino + waypoints e abre no Google Maps (app no celular), com navegação por voz e trânsito. Sem custo, sem API, sem chave.
- A rota parte da localização atual do vendedor (o Google usa o GPS ao abrir) e passa pelas paradas na ordem escolhida.

Tudo apoiado na URL pública do Google Maps (gratuita). A ordem é a que você define no painel; se um dia quiser otimização automática da sequência ou o roteiro salvo dentro do CRM, aí seria o caso de avaliar a API paga de rotas.
