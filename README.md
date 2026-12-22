# ModpackHub

Biblioteca privada de modpacks Minecraft, com frontend estático no GitHub Pages, Supabase para dados e autorização, e repositório GitHub privado para arquivos de versões.

## Estado atual

O frontend inicial está em construção. O formulário de login permanece desabilitado até a autenticação customizada ser implementada e testada. Não existe cadastro público.

## Regras essenciais

- Login: nome de usuário + código secreto numérico de 20 dígitos.
- Cargos: `member`, `admin`, `owner`.
- Limites por versão: até 50 mods de cliente e 190 mods de servidor.
- Postgres guarda metadados; ZIPs não devem ser armazenados no banco.
- O token GitHub fica exclusivamente em `GITHUB_STORAGE_TOKEN`, como secret das Edge Functions.
- Nunca expor `service_role`, PAT, código secreto ou token de sessão no frontend.

## Estrutura

- `index.html`: página inicial.
- `assets/css/styles.css`: estilos responsivos.
- `assets/js/app.js`: inicialização e validação mínima do formulário.
- `config.js`: somente configuração pública.
- `SECURITY_AUDIT.md`: riscos conhecidos e plano de testes.

## Publicação

Configurar GitHub Pages para servir a branch `main` pela raiz. Antes de habilitar login, preencher a chave pública anon no arquivo de configuração e publicar as Edge Functions de autenticação. Não colocar segredos privados neste repositório.

Consulte `SECURITY_AUDIT.md` antes de habilitar qualquer operação de escrita.
