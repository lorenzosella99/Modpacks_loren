# ModpackHub

Biblioteca de modpacks Minecraft com frontend estático no GitHub Pages, Supabase para dados e autorização e repositório GitHub privado para os arquivos.

## Arquitetura

- **GitHub Pages:** interface pública e páginas de login, catálogo, publicação e painel.
- **Supabase Postgres:** perfis, cargos, solicitações, metadados, versões, arquivos JAR e auditoria.
- **Supabase Edge Functions:** autenticação própria, catálogo/download, publicação e gerenciamento.
- **GitHub privado:** armazenamento dos arquivos de modpack. Segredos nunca ficam no frontend.

## Acesso e permissões

- Login: nome de usuário + código secreto numérico de 20 dígitos.
- Sem cadastro público; contas são criadas pelo dono. Nomes de usuário são únicos sem diferenciar maiúsculas/minúsculas.
- Cargos: `member`, `admin`, `owner`.
- **Membro:** visualiza e baixa modpacks; solicita criação e remoção; após aprovação, pode publicar somente o modpack aprovado.
- **Administrador:** gerencia modpacks e aprova solicitações de criação.
- **Dono:** controla contas/cargos, códigos, remoções e todas as operações.

## Regras dos modpacks

- Até 50 mods de cliente, 190 mods de servidor e 240 mods no total por versão.
- A soma de mods cliente + servidor deve corresponder ao total.
- Carregadores aceitos no fluxo de publicação: NeoForge, Forge e Fabric, com logos oficiais locais.
- Compatibilidade de servidor: original, offline/pirata ou ambos.
- Cada modpack tem seu histórico de versões; versões anteriores permanecem disponíveis.
- O catálogo público mostra somente modpacks publicados.

## Funções ativas

- `modpackhub-auth`: login, validação de sessão e logout.
- `modpackhub-manage`: painel, solicitações, aprovação, gerenciamento de contas, códigos, edição/arquivamento e auditoria.
- `modpackhub-catalog`: catálogo e download de versões.
- `modpackhub-publish`: envio e publicação de versões.

## Segurança

- O frontend contém apenas a chave pública Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` e `GITHUB_STORAGE_TOKEN` ficam exclusivamente nos secrets das Edge Functions.
- Sessões são verificadas no servidor em cada operação sensível.
- RLS permanece habilitado; as tabelas não oferecem acesso direto ao navegador.
- Operações de gerenciamento usam RPC restrita a `service_role`.
- Não registrar códigos secretos ou tokens.

## Estado e testes

O catálogo e o painel já usam dados do Supabase. Os fluxos de solicitação, revisão e permissões foram testados em transações revertidas, e os scripts JavaScript foram validados sintaticamente.

O teste completo com arquivos JAR reais, incluindo reuso/deduplicação entre modpacks e reconstrução do ZIP baixado, foi deixado para uma etapa posterior. O fluxo de publicação de membros após aprovação também precisa ser finalizado antes de considerar todas as rotas de criação concluídas.
