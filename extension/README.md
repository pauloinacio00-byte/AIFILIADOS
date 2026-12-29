# AIFILIADOS · Ofertas — extensão para Brave

A extensão lê os anúncios visíveis na Central de Afiliados do Mercado Livre, aplica uma categoria do filtro da página e prepara links e arte para compartilhar.

## Instalar no Brave

1. Abra `brave://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta `extension` do repositório.

## Usar

1. Faça login no Mercado Livre e abra a Central de Afiliados no Brave.
2. Clique no ícone AIFILIADOS, escolha uma categoria e clique em **Aplicar filtro e ler ofertas**.
3. Em um anúncio, clique em **Gerar link ML**. A extensão abre o Gerador oficial em uma aba em segundo plano, envia a URL exata daquele anúncio, aciona **Gerar** e associa o link retornado ao mesmo item.
4. A etiqueta atualmente selecionada no Gerador é usada. Confira a etiqueta antes de iniciar o primeiro link.
5. Informe o número de destino no formato internacional (por exemplo, código do país + DDD + número). Clique em **Arte + WhatsApp** para baixar a arte quadrada com a imagem do produto e abrir a conversa com a legenda e o link. Anexe o PNG e confirme o envio.
6. Há um intervalo de 10 segundos entre as ofertas preparadas no perfil do Brave.

Os links gerados ficam no armazenamento local do perfil do Brave, associados ao ID/URL do anúncio. Se a extensão não conseguir ler o resultado do Gerador, ela deixa a aba aberta para conferência e não associa um link que não pôde identificar.

## Limites desta versão

- A extensão usa a sessão já aberta no Mercado Livre. Ela não lê nem guarda senha, cookie ou token.
- Cada link é gerado em uma solicitação individual para manter o vínculo correto entre anúncio e link.
- A estrutura e o comportamento do Gerador pertencem ao Mercado Livre e podem mudar.
- A mensagem e a imagem não são enviadas automaticamente; o usuário revisa e envia pelo WhatsApp.
