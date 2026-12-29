# AIFILIADOS

Motor multiusuário de descoberta, organização e preparação de ofertas afiliadas do Mercado Livre.

## Regra de atribuição

Cada usuário conecta ou informa a própria conta de afiliado. Todo link afiliado e toda publicação preparada devem pertencer à conta do usuário que iniciou a ação. Nunca usar a conta do operador da plataforma como fallback silencioso.

Os dados públicos do produto podem ser compartilhados no catálogo. O vínculo de afiliado e o link resultante são privados e isolados por usuário. A comissão efetivamente atribuída continua sujeita às regras e à validação do Mercado Livre.

## Escopo inicial

O primeiro marketplace é o Mercado Livre. O envio ao WhatsApp fica fora deste primeiro escopo; a plataforma prepara ofertas e permite ao usuário revisar e compartilhar manualmente.

## Etapas 1 e 2 implementadas

A primeira integração usa a API documentada de busca de itens do Mercado Livre. A interface inicial em `/` permite pesquisar e revisar os resultados.

`GET /api/offers/search?q=fone&limit=20&offset=0&sort=price_asc&free_shipping=true`

Parâmetros:

- `q`: texto de busca (2 a 120 caracteres);
- `limit`: 1 a 50 resultados, padrão 50;
- `offset`: início da página, de 0 a 1000;
- `sort`: `relevance`, `price_asc` ou `price_desc`;
- `category`: ID de categoria do Mercado Livre;
- `free_shipping=true`: solicita resultados com envio grátis.

A resposta normaliza os dados dos anúncios, retorna paginação e os filtros/ordenações informados pela API. A interface oferece busca por termo, categoria, ordenação, filtro de frete grátis, paginação, visualização do anúncio e cópia da URL do produto. O campo de link afiliado fica vazio de propósito: cada pessoa precisará vincular o próprio link antes de preparar uma publicação.

## Fluxo do motor

1. Receber uma busca, URL ou oferta encaminhada para a caixa de entrada.
2. Consultar dados de anúncios por fontes documentadas e permitidas.
3. Normalizar título, preço, imagem, categoria, vendedor e URL.
4. Remover duplicados e aplicar filtros configuráveis.
5. Mostrar a oferta para o usuário revisar.
6. Associar o link afiliado da conta daquele usuário.
7. Entregar a publicação pronta para cópia/compartilhamento.

## Fronteira da integração Mercado Livre

A documentação pública do Mercado Livre descreve APIs de busca de itens e de dados de anúncios, mas informa que atualmente não há API de gestão de afiliados. O Gerador de Links oficial é documentado como o caminho para criar links rastreados. O sistema não deve presumir que uma URL de produto pode ser convertida automaticamente por uma API pública de afiliados.

A conexão por usuário deverá usar um fluxo autorizado pelo Mercado Livre. Enquanto a conversão automatizada não tiver confirmação técnica e contratual, o usuário poderá associar ao produto o link rastreado que gerou oficialmente na própria conta. Não armazenar senha, cookie ou token de sessão do navegador no código, em logs ou em arquivos do repositório.

Referências oficiais consultadas:

- [Busca de itens](https://developers.mercadolivre.com.br/pt_br/itens-e-buscas)
- [Crie uma aplicação no Mercado Livre](https://developers.mercadolivre.com.br/pt_br/publicacao-de-produtos/crie-uma-aplicacao-no-mercado-livre)
- [Termos e condições para desenvolvedores](https://developers.mercadolivre.com.br/pt_br/termos-e-condicoes)
- [Primeiros passos para afiliados](https://www.mercadolivre.com.br/l/afiliados-primeiros-passos)
- [Colaboradores de afiliados](https://www.mercadolivre.com.br/l/afiliados-colaboradores)

## Próximas etapas

Adicionar autenticação, persistência e isolamento por usuário. Separar:

- **produto**: dados normalizados do anúncio, compartilháveis no catálogo;
- **conta afiliada**: pertence a um usuário e contém apenas a referência/estado autorizado da conexão;
- **oferta do usuário**: produto + usuário + link de afiliado próprio + estado;
- **publicação**: texto e mídia preparados para aquele usuário, sem compartilhar o link afiliado de outra pessoa.

## Segurança e dados

- Nunca versionar credenciais, tokens, cookies ou arquivos `.env`.
- Enforçar autorização por usuário no servidor em toda leitura e escrita.
- Não reaproveitar o link afiliado de outro usuário.
- Registrar origem e data de atualização dos dados do produto.
- Mostrar quando preço ou disponibilidade não foram atualizados recentemente.
- Não publicar automaticamente em mensageiros neste primeiro corte.


## Extensão Brave

A extensão em `extension/` lê ofertas da Central de Afiliados aberta no Brave, aplica categorias, guarda preferências e anúncios, gera links por item e permite selecionar anúncios individualmente ou em lote, mantém uma fila de links e conversas do WhatsApp com intervalo de 10 segundos. O usuário confirma cada envio. Consulte [extension/README.md](extension/README.md) para instalar e usar.
