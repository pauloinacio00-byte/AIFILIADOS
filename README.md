# AIFILIADOS

Motor de descoberta, organização e preparação de ofertas afiliadas do Mercado Livre.

## Escopo inicial

Este projeto começa pelo motor de ofertas do Mercado Livre para uma conta afiliada autorizada.

O envio ao WhatsApp fica fora deste primeiro escopo. A plataforma prepara e organiza as ofertas; a publicação poderá ser iniciada manualmente pelo afiliado.

## Fluxo do motor

1. Receber palavras-chave e URLs de produtos.
2. Consultar dados de anúncios por fontes documentadas e permitidas.
3. Normalizar título, preço, imagem, categoria, vendedor e URL.
4. Remover duplicados e aplicar filtros configuráveis.
5. Validar se os dados disponíveis são suficientes para a oferta.
6. Associar o link de afiliado da conta autorizada.
7. Entregar a oferta pronta para revisão e cópia/compartilhamento.

## Fronteira da integração Mercado Livre

A documentação pública do Mercado Livre descreve APIs de busca de itens e de dados de anúncios, mas informa que atualmente não há API de gestão de afiliados. O Gerador de Links oficial é documentado como o caminho para criar links rastreados. Por isso, o motor não deve presumir que uma URL de produto pode ser convertida automaticamente por uma API de afiliados pública.

A conta afiliada deve ser conectada por um fluxo que o Mercado Livre autorize. Enquanto a conversão automatizada não tiver confirmação técnica e contratual, o sistema deve permitir importar o link rastreado gerado oficialmente e associá-lo ao produto. Não armazenar senha, cookie ou token de sessão do navegador no código, em logs ou em arquivos do repositório.

Referências oficiais consultadas:

- [Busca de itens](https://developers.mercadolivre.com.br/pt_br/itens-e-buscas)
- [Crie uma aplicação no Mercado Livre](https://developers.mercadolivre.com.br/pt_br/publicacao-de-produtos/crie-uma-aplicacao-no-mercado-livre)
- [Termos e condições para desenvolvedores](https://developers.mercadolivre.com.br/pt_br/termos-e-condicoes)
- [Primeiros passos para afiliados](https://www.mercadolivre.com.br/l/afiliados-primeiros-passos)
- [Colaboradores de afiliados](https://www.mercadolivre.com.br/l/afiliados-colaboradores)

## Primeiro corte técnico

A primeira entrega deve permitir pesquisar/importar ofertas, editar os dados normalizados, deduplicar produtos e vincular o link oficial de afiliado. A arquitetura deve separar:

- **origem do produto**: busca oficial, link informado ou importação;
- **normalização e filtros**: regras internas do motor;
- **atribuição de afiliado**: identificação e link rastreado;
- **saída**: oferta pronta para revisão e compartilhamento manual.

Essa separação permite automatizar as partes documentadas sem acoplar o sistema a uma técnica não confirmada de conversão de links.

## Segurança e dados

- Nunca versionar credenciais, tokens, cookies ou arquivos `.env`.
- Manter a atribuição do link vinculada à conta afiliada que o autorizou.
- Registrar origem e data de atualização dos dados do produto.
- Mostrar quando preço ou disponibilidade não foram atualizados recentemente.
- Não publicar automaticamente em mensageiros neste primeiro corte.
