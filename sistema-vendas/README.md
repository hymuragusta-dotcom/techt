# TStech

Sistema de vendas simples para lojas pequenas: vendas, produtos, estoque, financeiro e clientes em um só lugar, sem instalação e sem internet.

## Como abrir

Dê dois cliques em `index.html` ou acesse:

```
file:///C:/Users/gh101/sistema-vendas/index.html
```

Funciona nos navegadores atuais (Chrome, Edge, Firefox). Recomendado usar no computador da loja em tela cheia.

## O que tem

A tela **Menu** funciona como um painel em seções: **Vendas** em verde (caixa, entrou hoje e estoque baixo), **Financeiro** em azul (entradas, relatórios e mais vendido) e **Catálogo e clientes** em amarelo (produtos, estoque e clientes). O logo **TStech** fica no topo, ao lado do nome da sua loja. Os blocos têm animações discretas; ao entrar no Financeiro, uma abertura de três segundos mostra a marca e trilhas tecnológicas pela tela.

- **Vendas**: busca por nome ou código, carrinho com quantidade, desconto em reais ou porcentagem e pagamento em dinheiro (com troco), Pix (com QR Code da loja), débito ou crédito. Dá para escolher o cliente, deixar uma venda em espera, cancelar uma venda anterior com retorno ao estoque e imprimir um comprovante.
- **Produtos**: cadastro com código automático, categoria, custo, preço, margem calculada e estoque mínimo.
- **Estoque**: entradas, saídas com motivo, alerta de estoque baixo/esgotado e histórico de movimentações.
- **Financeiro**: quanto entrou hoje e no mês, ticket médio, lucro estimado, últimos 7 dias, entradas por mês, formas de pagamento, produtos mais vendidos e histórico completo de vendas (com cancelamento e devolução ao estoque).
- **Clientes**: cadastro com nome, telefone, e-mail e observação. Mostra quantas compras cada pessoa fez e quanto já gastou.
- **Configurações**: nome da loja, chave Pix, QR Code do Pix, backup em arquivo `.json`, restauração, vendas de exemplo e opção de apagar tudo.

## Dicas

- O sistema já vem com 8 produtos de exemplo. Edite ou exclua à vontade.
- Clique no nome da sua loja no topo do Menu (ou em **Configurações → Loja**) para trocar o nome que aparece ao lado do logo. Só o nome da loja é editável; a marca **TStech** é fixa.
- Em **Configurações → Pix**, cadastre a chave e envie a imagem do QR Code (PNG ou JPG). Na venda em Pix, o QR aparece para o cliente escanear.
- Clique em **‹ TStech** (canto superior esquerdo) ou aperte **Esc** para voltar ao Menu.
- Pressione **F2** de qualquer tela para abrir Vendas direto na busca.
- Pressione **Enter** na busca para adicionar o primeiro produto encontrado.
- Abra **Como usar** para iniciar o tutorial guiado: o TStech destaca cada parte da tela e explica o fluxo passo a passo. Use **Próximo**, **Voltar**, as setas do teclado ou **Esc**.
- Tudo é salvo automaticamente no navegador deste computador.
- Faça um backup de vez em quando em **Configurações → Dados → Baixar**. Se trocar de computador, use **Restaurar backup**.

## Observação

Os dados ficam no armazenamento local do navegador. Limpar os dados de navegação apaga o sistema, por isso o backup é importante. O nome da loja fica salvo neste computador; quando o login com e-mail chegar, ele virá da conta.
