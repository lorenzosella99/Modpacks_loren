# ModpackHub — auditoria de segurança e estado do projeto

Data: 2026-12-22

## Estado atual verificado

- O repositório público contém somente o frontend estático, estilos, configuração pública, README e esta auditoria.
- A página inicial está em modo de manutenção; o formulário de login não está disponível.
- O código-fonte e a documentação do bootstrap temporário foram removidos do repositório privado.
- Os endpoints temporários de bootstrap e verificação foram substituídos por respostas HTTP 410 e não executam operações.
- A conta inicial Owner já foi criada no Supabase.
- O Supabase mantém as tabelas de perfis, códigos de acesso, sessões, tentativas de login, modpacks, versões e solicitações.
- RLS está habilitado. O acesso direto pelo cliente deve continuar bloqueado; operações privilegiadas devem passar por Edge Functions com validação no servidor.
- O token de armazenamento GitHub deve permanecer exclusivamente no secret `GITHUB_STORAGE_TOKEN` do Supabase. Nenhum token privado ou chave service_role pode ser publicado.

## Riscos a resolver antes de reativar o site

1. **Autenticação customizada:** implementar e testar o login próprio (usuário + código secreto), validando o token de sessão no servidor e consultando a sessão ativa no banco.
2. **Força bruta:** implementar bloqueio atômico por usuário e origem. Não confiar em IP enviado pelo navegador.
3. **Código secreto:** usar HMAC com segredo server-side, comparação segura e nunca registrar o código em logs. Evitar SHA-256 puro para novos fluxos.
4. **Sessões:** gerar tokens aleatórios criptograficamente seguros, persistir somente seus hashes, expirar e revogar no servidor.
5. **Permissões:** validar o cargo no servidor em cada operação. Membro, admin e owner devem ter permissões distintas; o frontend nunca escolhe o próprio cargo.
6. **GitHub Storage:** validar caminhos, nomes, tamanho e tipo dos arquivos; impedir path traversal; não aceitar URLs arbitrárias.
7. **ZIP:** validar magic bytes, estrutura, quantidade de arquivos, extensões JAR, tamanho compactado/descompactado e caminhos maliciosos.
8. **Concorrência:** publicar versões com operação atômica para evitar duas versões atuais.
9. **Auditoria:** registrar ações administrativas, aprovações, uploads, publicações e exclusões, sem registrar códigos ou tokens.
10. **Frontend:** escapar conteúdo do usuário com APIs seguras do DOM; não usar `innerHTML` com dados do banco. Adicionar CSP e headers de segurança quando a hospedagem permitir.
11. **GitHub Pages:** é hospedagem estática. Nunca colocar secrets, service_role ou lógica de autorização no frontend. A anon key é pública e só pode ser usada com RLS corretamente configurada.

## Frontend

O frontend continua sendo um esqueleto e o login permanece desabilitado. A página principal foi substituída por uma tela de manutenção. Os arquivos de CSS e JavaScript existentes não devem ser considerados um fluxo de autenticação funcional.

## Testes obrigatórios antes de produção

- login válido/inválido, código revogado, usuário inativo e sessão expirada;
- bloqueio por tentativas concorrentes;
- permissões member/admin/owner em todas as operações;
- limites mínimo, máximo e máximo + 1 para mods client/server;
- ZIP com arquivo não-JAR, path traversal, ZIP bomb, duplicatas e arquivos acima do limite;
- falha de rede GitHub, rate limit, token revogado e conflito de atualização;
- rollback se o upload GitHub funcionar mas a gravação do metadado no Postgres falhar.

## Limites conhecidos

- O GitHub Pages continua habilitado; a página inicial exibe manutenção, mas arquivos conhecidos do repositório ainda podem ser acessados diretamente.
- Os endpoints temporários foram neutralizados com HTTP 410, mas a exclusão definitiva das Edge Functions deve ser feita pelo painel Supabase, pois a integração disponível não oferece essa operação.
