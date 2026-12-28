# AIFILIADOS · Ofertas — extensão para Brave

Extensão Manifest V3 para pesquisar anúncios públicos do Mercado Livre e preparar uma mensagem para compartilhar manualmente no WhatsApp.

## Instalar no Brave

1. Abra `brave://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta `extension` do repositório.

## Usar

1. Clique no ícone AIFILIADOS ao lado da barra de endereços.
2. Pesquise pelo produto. Opcionalmente informe uma categoria MLB ou filtre frete grátis.
3. Gere o link afiliado pelo Gerador de Links oficial do Mercado Livre e cole-o no anúncio correspondente.
4. Clique em **WhatsApp**. O navegador abre o WhatsApp com título, preço, frete quando aplicável e o link que você forneceu.
5. Escolha a conversa ou grupo, revise a mensagem e envie pelo próprio WhatsApp.

O link afiliado é guardado no armazenamento local do perfil do Brave e associado ao ID do anúncio. Não é enviado ao servidor AIFILIADOS. Limpar os dados da extensão apaga esses links.

## Limites desta versão

- A pesquisa usa anúncios públicos da API do Mercado Livre e não precisa da autorização OAuth da aplicação AIFILIADOS.
- A extensão não cria links afiliados, não acessa a sessão do Mercado Livre e não lê credenciais.
- WhatsApp não recebe mensagens em segundo plano: a pessoa escolhe o destino e confirma o envio.
- A disponibilidade do endpoint público e seus limites são controlados pelo Mercado Livre.
