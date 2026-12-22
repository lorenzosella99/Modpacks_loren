# ModpackHub — auditoria inicial de segurança e riscos

Data: 2026-12-22

## Estado verificado

- O repositório de código continha somente o README inicial; não havia aplicação para uma revisão de bugs linha a linha.
- O Supabase possui as tabelas de perfis, códigos, sessões, tentativas de login, modpacks, versões e solicitações.
- RLS está habilitado e não há policies permissivas. O acesso direto pelo cliente deve continuar bloqueado.
- O login planejado é próprio (usuário + código numérico reutilizável), não Supabase Auth.
- A integração de escrita do token GitHub foi comprovada por uma Edge Function temporária. O teste foi retirado após a confirmação.
- Limites no banco: 50 mods de cliente, 190 de servidor e total igual à soma.

## Riscos que precisam ser resolvidos antes de produção

1. **Autenticação customizada:** Edge Functions desse fluxo não podem depender de `auth.uid()` nem aceitar o token de sessão como se fosse JWT Supabase. Cada endpoint deverá validar o token próprio, calcular seu hash e buscar sessão ativa no banco.
2. **Força bruta:** a tabela de tentativas existe, mas a lógica atômica de bloqueio ainda precisa ser implementada. Não confiar em IP enviado pelo navegador; considerar cabeçalhos confiáveis do gateway e limitar por usuário e origem.
3. **Código de 20 dígitos:** armazenar apenas hash com salt/pepper apropriado. SHA-256 simples é rápido demais para segredo de baixa entropia; o segredo tem 20 dígitos, então usar HMAC-SHA-256 com pepper server-side e comparação constante. Nunca registrar o código.
4. **Sessões:** gerar token aleatório criptograficamente seguro, persistir somente seu hash, expirar e revogar no servidor. Não guardar token em localStorage. Preferir memória e reautenticação após recarga até haver desenho seguro de cookie.
5. **Primeiro dono:** criar bootstrap controlado para o primeiro perfil owner. Nunca permitir que o frontend escolha ou envie livremente o próprio cargo.
6. **GitHub Storage:** o PAT deve ficar apenas em secret do Supabase. O backend deve validar caminhos e nomes, limitar tamanho, impedir path traversal, e não aceitar URL arbitrária. Não usar Contents API para ZIP grande; Releases têm limite por arquivo e o upload deve respeitar os limites do GitHub.
7. **ZIP:** validar magic bytes, estrutura, número de arquivos, extensão JAR, tamanho compactado/descompactado, caminhos ZIP maliciosos e contagens separadas client/server. Não confiar em contagem informada pelo browser.
8. **Permissões:** aplicar checagem de cargo no servidor em cada ação. Membro só envia após aprovação; admin não exclui; somente owner autoriza exclusão e mudanças críticas.
9. **Concorrência:** publicação de versão deve atualizar current e inserir versão numa transação/rotina atômica para evitar duas versões atuais.
10. **Auditoria:** registrar ações administrativas, mudanças de cargo, aprovações, uploads, publicação e exclusões; nunca registrar tokens ou códigos.
11. **Frontend:** escapar conteúdo de usuário usando textContent/DOM APIs; não usar innerHTML com dados do banco. Adicionar CSP e headers de segurança quando a hospedagem permitir.
12. **GitHub Pages:** é hospedagem estática; não usar secrets, service_role ou lógica de autorização no frontend. O anon key é público e só pode ser usado com RLS segura.

## Implementação inicial

O frontend é apenas um esqueleto visual. O botão de login fica desabilitado intencionalmente até a API de autenticação customizada estar implementada e testada. Nenhum fluxo é apresentado como funcional antes disso.

## Próximos testes automatizados

- login válido/inválido, código revogado, usuário inativo e sessão expirada;
- bloqueio por tentativas concorrentes;
- member/admin/owner em todas as operações;
- limites 0, máximo e máximo + 1 para mods client/server;
- ZIP com arquivo não-JAR, path traversal, ZIP bomb, duplicatas e arquivos acima do limite;
- falha de rede GitHub, rate limit, token revogado e conflito de atualização;
- rollback se GitHub upload funcionar mas gravação do metadado no Postgres falhar.


## Verificações adicionais realizadas

- Confirmado: não há nenhum perfil cadastrado em `public.profiles`. Portanto, ainda não existe conta owner/admin/member e o primeiro owner precisa de um processo de bootstrap restrito antes do login entrar em produção.
- Confirmado: os IDs de `private.audit_logs` e `private.login_attempts` são identity columns; não precisam ser enviados manualmente nos INSERTs.
- Confirmado: os índices de sessão ativa, hash do token, tentativas por usuário/origem e filas pendentes já existem.
- Corrigido no frontend: largura mobile inválida em CSS; agora usa `min(calc(100% - 28px),1120px)`.
- Otimizado: removidas as fontes externas para evitar requisições adicionais e dependência de terceiro.
- Adicionado foco visível para navegação por teclado.
- A função temporária `github-storage-test` foi substituída por uma resposta inerte HTTP 410 e não lê mais o segredo. O conector disponível não oferece exclusão de Edge Functions; a remoção definitiva pode ser feita no painel Supabase quando conveniente.
- O arquivo de teste foi removido do repositório privado após a validação.

## Bloqueios antes de habilitar autenticação

1. Definir o procedimento de bootstrap do primeiro owner sem expor credenciais em SQL público, frontend ou logs.
2. Implementar e testar login próprio, HMAC do código, rate limit atômico e sessões.
3. Adicionar configuração pública anon do Supabase somente depois de validar RLS e endpoints.
4. Implantar testes de integração para permissões e limites de ZIP antes de aceitar uploads.
