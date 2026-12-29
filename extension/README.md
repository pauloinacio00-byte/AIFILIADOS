# AIFILIADOS · Ofertas — extensão para Brave

A extensão lê anúncios visíveis na Central de Afiliados do Mercado Livre, aplica uma categoria da página e mantém preferências, anúncios lidos e fila no armazenamento local do Brave.

## Instalar no Brave

1. Abra `brave://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta `extension` do repositório.

## Usar

1. Faça login no Mercado Livre e abra a Central de Afiliados no Brave.
2. Escolha uma categoria e clique em **Aplicar filtro e ler ofertas**. Categoria, telefone e anúncios carregados ficam guardados ao fechar e abrir o popup.
3. Clique em **Adicionar à fila** nos anúncios que quer divulgar.
4. Clique em **Preparar próxima oferta**. A extensão gera o link do anúncio no Gerador oficial, salva o vínculo com o produto, baixa a arte quadrada com a melhor imagem disponível e abre o WhatsApp para o número configurado.
5. Envie a mensagem no WhatsApp. Volte ao popup e clique em **Confirmar envio e preparar próxima** para avançar.
6. A fila espera pelo menos 10 segundos entre conversas abertas. Se ocorrer erro, recarregue a página do Mercado Livre e tente novamente.

O Gerador usa a etiqueta que estiver selecionada na conta Mercado Livre. Confira essa etiqueta antes de iniciar. Os links e a fila ficam somente no armazenamento local do perfil do Brave.

## Limites desta versão

- A extensão usa a sessão já aberta no Mercado Livre; não lê nem guarda senha, cookie ou token.
- Cada anúncio é enviado ao Gerador individualmente para preservar a associação correta do link.
- O WhatsApp não envia em segundo plano. A extensão prepara a conversa, e o usuário confirma cada mensagem.
- O arquivo PNG contém a imagem de maior resolução que a página disponibiliza. Se o Mercado Livre só expuser uma miniatura no cartão, ela será usada.
- Se o Gerador mudar de estrutura, a leitura do link retornado pode precisar de ajuste.
