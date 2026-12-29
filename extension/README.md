# AIFILIADOS · Ofertas — extensão para Brave

A extensão lê anúncios visíveis na Central de Afiliados do Mercado Livre, aplica uma categoria da página e mantém preferências, anúncios lidos e fila no armazenamento local do Brave.

## Instalar no Brave

1. Abra `brave://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta `extension` do repositório.

## Usar

1. Faça login no Mercado Livre e abra a Central de Afiliados no Brave.
2. Escolha uma categoria e clique em **Aplicar filtro e ler ofertas**. Categoria, telefone e anúncios carregados são restaurados quando o popup é reaberto.
3. Marque os anúncios individualmente ou marque **Selecionar todos os anúncios carregados**; clique em **Adicionar selecionados à fila**.
4. Clique em **Gerar links da fila**. A extensão envia cada URL separadamente ao Gerador oficial e salva o link junto ao anúncio correspondente.
5. Informe o WhatsApp de destino no formato internacional (DDI + DDD + número). Clique em **Preparar próxima oferta no WhatsApp**. A extensão baixa uma arte quadrada com a melhor imagem disponível e abre a conversa com a legenda e o link.
6. Envie a mensagem manualmente. Volte ao popup e clique em **Confirmar envio e preparar próxima** para avançar.
7. A fila espera pelo menos 10 segundos entre conversas abertas. Se ocorrer erro, recarregue a página do Mercado Livre e tente novamente.

O Gerador usa a etiqueta que estiver selecionada na conta Mercado Livre. Confira essa etiqueta antes de iniciar. Preferências, links e fila ficam somente no armazenamento local do perfil do Brave.

## Limites desta versão

- A extensão usa a sessão já aberta no Mercado Livre; não lê nem guarda senha, cookie ou token.
- Cada anúncio é enviado ao Gerador individualmente para preservar a associação correta do link.
- O WhatsApp não envia em segundo plano. A extensão prepara a conversa, e o usuário confirma cada mensagem.
- O PNG contém a imagem de maior resolução que a página disponibiliza. Se o Mercado Livre só expuser uma miniatura no cartão, ela será usada.
- Se o Gerador mudar de estrutura, a leitura do link retornado pode precisar de ajuste.
