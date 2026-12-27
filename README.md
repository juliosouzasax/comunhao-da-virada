# Comunhão da Virada

Página da comunhão de final de ano da **Rede Vinicius e Larissa**: dia 01, após o culto da virada, na Rua Evaristo de Morais, 320 (casa do Julio e da Michelle).

Cada família informa nome, adultos e crianças antes de escolher o que levar. Somente adultos assumem cotas (**1 adulto = 1 cota**); crianças são informadas só para sabermos quantas pessoas vêm e não contam para as cotas. A confirmação só fecha ao completar exatamente as cotas dos adultos da família. As quantidades são calculadas para 50 pessoas, fechando em **45 cotas**.

## Arquitetura

- **Frontend:** `index.html` estático, publicado no GitHub Pages (mobile first).
- **Backend/API:** Google Apps Script (`apps-script/`) gravando numa Google Sheet.
  - Toda validação de cotas e vagas acontece no servidor, com `LockService` para ninguém pegar a mesma vaga ao mesmo tempo.
  - O código do dashboard é validado no servidor (só o hash fica no código); ele nunca aparece no frontend.
- **Dashboard:** mesmo endereço da página com `#dashboard` no final, protegido por código de 6 números. Participantes não veem botão para ele.
- **Cancelamento:** quem confirmou pode cancelar no mesmo aparelho (token guardado no navegador; na planilha fica só o hash).

## Planilhas (conta do Julio — não apagar)

- Dados: `Comunhão da Virada — dados (não apagar)` — ID `18LhjT2hJiX0pOlLHqD0nARwB6nRdR8HWVfJsarwLFaE`
  https://docs.google.com/spreadsheets/d/18LhjT2hJiX0pOlLHqD0nARwB6nRdR8HWVfJsarwLFaE/edit
- Código: `Codigo Comunhao da Virada (nao apagar)` — ID `1g0ocR5ci7S0fhYg5-ec9SgpWuP0MuFajehWIaSmSUY8`
  https://docs.google.com/spreadsheets/d/1g0ocR5ci7S0fhYg5-ec9SgpWuP0MuFajehWIaSmSUY8/edit
  O código completo (`apps-script/Code.gs`) fica gravado nela, uma linha por célula na coluna A. Para atualizar o backend, regrave essa coluna; o Bootstrap lê dela a cada execução.

## Deploy do backend (Apps Script)

1. Abra https://script.google.com e crie um projeto novo: **Comunhão da Virada — API**.
2. Apague o conteúdo do arquivo `Code.gs` do projeto e cole **somente** o conteúdo de `apps-script/Bootstrap.gs` deste repositório (é curto de propósito; colar o código inteiro no editor já falhou antes).
3. Salve. Depois: **Implantar → Nova implantação → App da Web**.
   - Executar como: **Eu** (conta do Julio).
   - Quem pode acessar: **Qualquer pessoa**.
4. Autorize o acesso às planilhas quando o Google pedir.
5. Copie a URL do Web App (termina em `/exec`).
6. No `index.html`, troque `COLE_AQUI_A_URL_DO_APPS_SCRIPT` por essa URL e faça commit.

> Ao atualizar o Bootstrap no futuro, use **Implantar → Gerenciar implantações → Editar → Nova versão** para manter a mesma URL `/exec`. Atualizar só a planilha de código não exige nova implantação.

## Deploy do frontend (GitHub Pages)

1. Crie o repositório no GitHub e suba estes arquivos (`index.html` na raiz).
2. No repositório: **Settings → Pages → Build and deployment → Deploy from a branch**, branch `main`, pasta `/ (root)`. Salve.
3. O link dos participantes será `https://<usuario>.github.io/<repo>/`.
4. O link do dashboard é o mesmo endereço com `#dashboard` no final. Compartilhe esse link e o código somente com quem administra (Julio e Vinicius).

## Itens e cotas (total 45)

| Categoria | Item | Vaga | Vagas | Cota por vaga |
|---|---|---|---:|---:|
| Carnes | Carne (sem especificar corte) | 1 kg | 10 | 1 |
| Carnes | Linguiça | 1 kg | 4 | 1 |
| Carnes | Coração temperado | 1 kg | 2 | 1 |
| Carnes | Asa temperada | 1 kg | 2 | 1 |
| Acompanhamentos | Arroz | 2 kg | 2 | 1 |
| Acompanhamentos | Farofa | 1 kg | 2 | 1 |
| Acompanhamentos | Molho à campanha | pote grande | 2 | 1 |
| Acompanhamentos | Pão de alho | 2 pacotes | 4 | 1 |
| Acompanhamentos | Queijo coalho | 2 pacotes | 2 | 1 |
| Acompanhamentos | Carvão | saco | 2 | 1 |
| Bebidas | Refrigerante | 2 garrafas de 2 L | 5 | 1 |
| Bebidas | Suco | 2 garrafas de 2 L | 2 | 1 |
| Bebidas | Água | 2 packs | 1 | 1 |
| Sobremesas | Banoffee | 1 unidade | 1 | 1 |
| Sobremesas | Torta de limão | 1 unidade | 1 | 1 |
| Sobremesas | Pudim | 1 unidade | 1 | 1 |
| Sobremesas | Banana com sorvete | 1 unidade | 1 | 1 |
| Sobremesas | Pavê | 1 unidade | 1 | 1 |
| Sobremesas | Doce variado (extra, fora das 45; só libera quando os doces padrões fecharem) | 1 unidade | 5 | 1 |
