# ModpackHub — auditoria de segurança e estado do projeto

Data: 2026-12-22

## Estado atual verificado

- O site principal está publicado pelo GitHub Pages e carrega o catálogo conectado ao Supabase.
- O catálogo não usa mais modpacks fictícios; sem publicações, mostra estado vazio.
- Login customizado ativo por usuário + código secreto, com sessão armazenada no navegador e validada no servidor.
- A conta inicial Owner já existe no Supabase.
- Funções ativas: `modpackhub-auth`, `modpackhub-manage`, `modpackhub-catalog` e `modpackhub-publish`.
- O painel consulta o Supabase e oferece solicitações de criação, análise administrativa, solicitações de remoção, edição de metadados, arquivamento pelo dono, gerenciamento de contas/cargos/códigos e auditoria.
- Membros com solicitação aprovada podem publicar apenas o nome, versão Minecraft, carregador, endereço e contagens aprovados; a função SQL impede sobrescrever um modpack criado por outro usuário.
- As imagens dos carregadores NeoForge, Forge e Fabric foram copiadas dos repositórios oficiais e servidas localmente.
- Somente os cargos `member`, `admin` e `owner` são aceitos.
- Membro solicita criação; admin/owner analisam. Membro/admin podem solicitar remoção; somente owner pode aprovar e arquivar.
- RLS está habilitado. A função `public.modpackhub_manage` só pode ser executada por `service_role`; anon e authenticated não têm EXECUTE.
- O token GitHub permanece exclusivamente no secret `GITHUB_STORAGE_TOKEN`. Nenhum token privado ou chave service_role está no frontend.

## Regras de autorização

- Cada chamada de gerenciamento valida o token de sessão com `modpackhub_validate_session`.
- O cargo é obtido do perfil no banco, nunca do payload do navegador.
- O dono é o único que cria/gerencia contas, troca códigos, controla cargos, arquiva diretamente e aprova remoções.
- Administradores não podem arquivar modpacks diretamente; podem editar metadados e aprovar criação.
- O catálogo público retorna apenas modpacks publicados.
- As tabelas não têm policies permissivas; o acesso direto pelo cliente permanece bloqueado.

## Testes executados

- Sintaxe de `app.js`, `manage.js`, `auth.js` e `upload.js` validada após publicação.
- RPC de solicitação de criação executada com perfil de teste dentro de transação revertida.
- Criação de usuário simulada dentro de transação revertida.
- Aprovação administrativa simulada com usuário temporário dentro de transação revertida.
- Publicação simulada por membro com solicitação aprovada concluída dentro de transação revertida.
- Bloqueio de publicação por membro sem aprovação e proteção contra sobrescrever modpack de outro usuário.
- Tentativa de arquivamento por admin protegida por verificação de cargo.
- Confirmado que anon/authenticated não executam `modpackhub_manage`; somente service_role.
- Nenhum perfil temporário permaneceu no banco.
- A verificação visual do GitHub Pages pela ferramenta de navegação não retornou a página; a publicação e os arquivos foram confirmados diretamente no GitHub.

## Pendências conhecidas

1. Teste ponta a ponta do upload com JAR real, reuso de assets idênticos e download ZIP reconstruído — deixado para depois conforme solicitado.
2. Permitir que membro finalize a publicação após aprovação da solicitação; atualmente a rota de publicação continua restrita a admin/owner.
3. Testes com uma sessão real no navegador para login, painel, aprovação e gerenciamento de usuários.
4. Exclusão física definitiva das antigas Edge Functions temporárias `owner-bootstrap` e `owner-verify`; seus endpoints foram neutralizados com HTTP 410.
5. Revisar futuramente os avisos informativos dos advisors sobre RLS sem policies e índices de chaves estrangeiras. RLS sem policies é intencional no modelo de acesso exclusivo pelas Edge Functions.

- Índice único case-insensitive em `lower(profiles.username)` impede contas duplicadas.

## Limites de armazenamento

O staging aceita ZIP temporário compactado de até 45 MB, até 500 MB extraídos, 150 MB por JAR e 240 JARs por modpack. O GitHub Releases privado guarda assets JAR individuais. Não há promessa de armazenamento ilimitado.
