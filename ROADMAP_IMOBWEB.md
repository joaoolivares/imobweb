# Roadmap de adaptação do ImobWeb

## Objetivo

Adaptar as funcionalidades herdadas do Autocarro para a operação de imobiliárias e corretores, preservando o isolamento por imobiliária e os dados históricos. A adaptação funcional vem antes de uma discussão conjunta sobre identidade visual, logo, imagens e redesign.

## Já concluído

- Cadastro, listagem, edição e exclusão de imóveis, com isolamento por imobiliária.
- Fotos e galeria dos imóveis.
- CRM de interessados associado a imóveis, com filtro por imóvel e validação de tenant.
- Preservação dos leads quando um imóvel é excluído; leads antigos associados a veículos continuam compatíveis.

## Plano das funcionalidades restantes

### 1. Vitrine pública de imóveis

- Substituir a vitrine de estoque de veículos por uma vitrine pública de imóveis.
- Criar listagem e página pública individual do imóvel, com galeria, preço, localização, características e finalidade (venda ou aluguel).
- Oferecer busca e filtros úteis para imóveis, como tipo, cidade, bairro, faixa de preço, quartos e finalidade.
- Adaptar páginas de pré-visualização e manter domínios próprios por imobiliária.
- Conectar formulários de contato ao CRM, vinculando o interessado ao imóvel exibido.
- Garantir que somente imóveis publicados/ativos sejam expostos publicamente.

**Concluída quando:** visitantes conseguem encontrar e consultar imóveis, enviar interesse e gerar leads associados ao imóvel e à imobiliária corretos.

### 2. Painel, propostas e transações

- Trocar indicadores de estoque automotivo por indicadores imobiliários: carteira ativa, imóveis por status/finalidade, novos interessados, visitas e conversões.
- Adaptar os destaques recentes para mostrar imóveis e interessados relacionados.
- Evoluir o fluxo de lead para apoiar atendimento imobiliário: qualificação, visita, proposta, negociação, ganho/perda e motivo.
- Revisar o registro de vendas baseado em veículos; adaptar para transações de imóveis e, se necessário, distinguir venda, locação e etapas do negócio.
- Preservar registros históricos e adicionar verificações de tenant às novas relações.

**Concluída quando:** painel e fluxo comercial usam dados imobiliários de ponta a ponta e os valores apresentados correspondem às transações da imobiliária.

### 3. Campanhas e páginas de divulgação

- Permitir selecionar imóveis nas campanhas, substituindo a dependência de veículos.
- Adaptar o editor de campanhas para conteúdo imobiliário: fotos, preço, localização, características e chamada para contato.
- Atualizar previews, publicação, páginas públicas e métricas para identificar o imóvel e a origem dos leads.
- Manter campanhas existentes e seus registros antigos acessíveis durante a transição.

**Concluída quando:** uma campanha pode divulgar imóveis, ser publicada/visualizada publicamente e atribuir os contatos recebidos à campanha e ao imóvel.

### 4. Chat e assistente de atendimento

- Adaptar as ferramentas de busca do chat para consultar imóveis por finalidade, localização, tipo, preço e características.
- Permitir que o assistente responda sobre imóveis disponíveis sem expor dados privados ou de outros tenants.
- Vincular conversas e interessados ao imóvel quando identificado, preservando o histórico e o atendimento humano já existente.
- Remover dependências automotivas, como consultas FIPE e busca de veículos, do fluxo imobiliário.
- Manter limites, validação de origem, exclusão de histórico e fallback de indisponibilidade.

**Concluída quando:** o visitante pode pedir ajuda para encontrar um imóvel, iniciar contato e continuar a conversa com um corretor, com dados isolados por imobiliária.

### 5. Marketplaces e portais imobiliários

- Adaptar o cadastro e a publicação para atributos exigidos por portais imobiliários.
- Antes de implementar cada conector, confirmar APIs, requisitos comerciais, autenticação e limites do portal.
- Implementar sincronização de publicação e atualização, estados de sucesso/erro, tentativas e diagnóstico por imóvel.
- Proteger credenciais por imobiliária e evitar publicação cruzada entre tenants.
- Começar pelos portais priorizados pela equipe; a lista de integrações depende dessa escolha e da disponibilidade de APIs oficiais.

**Concluída quando:** cada portal escolhido permite publicar e acompanhar imóveis, com erros visíveis e credenciais isoladas por imobiliária.

### 6. QR codes e compartilhamento

- Gerar QR code para a página pública de cada imóvel.
- Adaptar QR codes de campanhas para apontar para páginas de divulgação imobiliária.
- Atualizar destinos e rótulos no painel; manter destinos antigos funcionando ou redirecionados durante a migração.
- Validar que links respeitam a imobiliária e o estado de publicação do imóvel.

**Concluída quando:** um QR code leva ao imóvel ou campanha corretos e gera contatos rastreáveis no CRM.

### 7. Configurações da vitrine e SEO

- Revisar configurações de vitrine, domínio próprio e SEO para garantir suporte a imóveis, páginas de listagem e detalhes.
- Adaptar títulos, descrições, URLs e metadados para busca imobiliária.
- Manter funcionalidades genéricas de domínio e configuração que já servem às imobiliárias.
- Logo, cores, imagens de marca e redesign visual ficam fora deste roadmap funcional, para decisão conjunta posterior.

**Concluída quando:** cada imobiliária consegue configurar e publicar sua vitrine imobiliária com domínio e metadados corretos.

### 8. Equipe, corretores e permissões

- Revisar gestão de usuários e papéis existentes para representar proprietários/administradores e corretores.
- Definir como atribuir imóveis e interessados a corretores e quais ações cada papel pode executar.
- Aplicar as regras no backend, não somente esconder opções na interface.
- Conferir isolamento de carteira, relatórios e operações entre imobiliárias.

**Concluída quando:** gestores conseguem administrar a equipe e cada corretor vê e atualiza somente o que sua permissão permite.

### 9. Compatibilidade, remoção de dependências antigas e lançamento

- Mapear referências restantes a veículos, FIPE e termos automotivos em rotas, APIs, modelos, templates, documentação e mensagens.
- Manter compatibilidade necessária para históricos e links existentes; remover ou ocultar telas automotivas somente depois de seus equivalentes imobiliários estarem prontos.
- Validar migrations em banco de teste, incluindo registros antigos, relações e exclusão de imóveis.
- Executar testes de API, interface, isolamento multi-tenant, publicação pública e fluxos completos de contato.
- Atualizar README, documentação operacional, variáveis de ambiente e instruções de deploy para o produto imobiliário.

**Concluída quando:** os fluxos imobiliários não dependem de FIPE ou de dados de veículo, dados históricos permanecem íntegros e a documentação corresponde ao produto entregue.

## Ordem de execução

1. Vitrine pública de imóveis.
2. Painel, propostas e transações.
3. Campanhas e divulgação.
4. Chat e assistente.
5. Marketplaces priorizados.
6. QR codes e compartilhamento.
7. Configurações da vitrine e SEO.
8. Revisão da equipe e permissões.
9. Compatibilidade, testes de ponta a ponta e preparação do lançamento.

As etapas podem ser ajustadas conforme prioridades do negócio; integrações com portais dependem da escolha dos provedores e de suas APIs. O redesign visual e a identidade de marca serão planejados separadamente com o usuário.
