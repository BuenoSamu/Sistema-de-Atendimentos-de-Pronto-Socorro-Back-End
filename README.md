# VIHVA — Backend

API acadêmica em Node.js, Express e MySQL 8 para pacientes, atendimentos, triagens e consultas. As operações são acessíveis sem login e o Swagger não exige credenciais. A API escuta apenas em `127.0.0.1`. 

## Executar localmente

Pré-requisitos: Node.js, **MySQL Server** instalado e em execução, e um cliente como o [Beekeeper Studio](https://www.beekeeperstudio.io/community/). O Beekeeper é a interface para administrar o banco.

1. No Beekeeper, crie uma conexão **MySQL** por TCP para `127.0.0.1:3306`. Use o administrador do MySQL local (exemplo: `root`) e a senha escolhida na instalação. Deixe o campo de banco vazio no primeiro acesso.
2. Abra `database/schema.sql` no editor SQL e execute o arquivo inteiro. Ele cria o banco `vihva` e as quatro tabelas.
3. Em uma nova aba SQL, crie um usuário local para a API. Substitua `SENHA` por uma senha sua antes de executar:

   ```sql
   CREATE USER IF NOT EXISTS 'vihva_user'@'127.0.0.1' IDENTIFIED BY 'SENHA';
   GRANT SELECT, INSERT, UPDATE ON vihva.* TO 'vihva_user'@'127.0.0.1';
   ```

4. Na pasta do backend, execute `npm.cmd ci`. Se ainda não tiver um `.env`, copie `.env.example` para `.env`. Use `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_NAME=vihva`, `DB_USER=vihva_user` e a senha dessa conta em `DB_PASSWORD`. Se seu MySQL escutar em outra porta, use a porta dessa instalação. Mantenha o `.env` fora do Git.
5. Execute `npm.cmd run dev`.


## Endpoints

| Módulo | Operações |
| --- | --- |
| Pacientes | `GET /api/pacientes` (filtro `nome`), `POST /api/pacientes`, `PATCH /api/pacientes/:id` |
| Atendimentos | `GET` e `POST /api/atendimentos`; `GET` e `PATCH /api/atendimentos/:id`; filtros `status` e `id_paciente` |
| Triagens | `GET` e `POST /api/triagens`; `GET` e `PATCH /api/triagens/:id`; filtro `classificacao` |
| Consultas | `GET` e `POST /api/consultas`; `GET` e `PATCH /api/consultas/:id` |

O banco permite uma triagem e uma consulta por atendimento. Status de atendimento no schema: `TRIAGEM_PENDENTE`, `CONSULTA_PENDENTE`, `FINALIZADO` e `CANCELADO`. Registrar a triagem muda o atendimento para CONSULTA_PENDENTE. Registrar a consulta exige uma triagem e mantém o atendimento em CONSULTA_PENDENTE. A consulta e a triagem podem ser editadas antes da confirmação. Finalizar pelo PATCH de atendimento exige consulta registrada e grava a data de saída. O cancelamento mantém os registros no histórico. Atendimentos encerrados não podem mudar de status. Classificações Manchester: `VERMELHO`, `LARANJA`, `AMARELO`, `VERDE` e `AZUL`.

Erros usam `{ mensagem }`: 400 para entrada inválida, 404 para recurso ou rota inexistente, 409 para conflitos como duplicidade, consulta sem triagem ou mudança de status de atendimento encerrado e 500 para erro inesperado. O Swagger detalha os corpos e filtros de cada operação.

## Conferir a API

Com o backend rodando, abra http://127.0.0.1:3000/docs/. Expanda uma operação, clique em **Try it out** e em **Execute** para enviar uma requisição. Comece por `GET /api/pacientes`: uma resposta 200 confirma que a API consultou o banco; `[]` indica que a lista está vazia.

O `.env` e `node_modules` ficam fora do Git.

## Abrir o sistema completo

Mantenha as pastas Back e Front lado a lado. Na pasta Back, execute npm.cmd run dev e abra http://127.0.0.1:3000/. O mesmo servidor entrega as telas e a API.

No front, assets/js/api.js faz as chamadas HTTP. Cada tela carrega os dados de que precisa e aguarda a resposta da API ao salvar. Dados clínicos são gravados no MySQL, sem dados de demonstração no navegador. O sessionStorage é usado apenas para a mensagem de sucesso entre páginas.
