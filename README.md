# Central de Pesca

Projeto independente para consulta de condições de pesca no Brasil.

## Ambiente de testes
- Site estático, sem servidor próprio, banco de dados ou autenticação.
- Front-end em HTML, CSS e JavaScript.
- Previsão meteorológica e busca de cidades: Open-Meteo, consultado diretamente pelo navegador.
- Módulo de marés isolado até validação do contrato vigente da API Tábua de Maré.
- Fase lunar calculada localmente no navegador.
- Indicador de atividade é experimental e não constitui previsão biológica.

## Estrutura
- `index.html`: estrutura da página.
- `css/styles.css`: estilos e responsividade.
- `js/app.js`: localização, meteorologia, cálculos locais e gráficos.

## Executar localmente
Abra o projeto em um servidor estático local. A geolocalização do navegador exige contexto seguro (HTTPS ou localhost).

## Publicar no GitHub Pages
1. Abra **Settings → Pages**.
2. Em **Build and deployment**, selecione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/(root)`.
4. Salve e aguarde a publicação do GitHub Pages.

## Custos e limites
A aplicação não possui backend próprio nem serviços pagos integrados. Isso não garante custo operacional zero para sempre: provedores externos podem alterar planos, limites, termos e disponibilidade. Confira as condições de uso antes de disponibilizar publicamente, inclusive regras de uso comercial e atribuição.

## Validações pendentes
- Validar visualmente em desktop e celular.
- Confirmar respostas reais do Open-Meteo no navegador e revisar seus termos de uso.
- Validar documentação, parâmetros, limites e atribuição da API de marés antes de habilitar a integração.
- Substituir a heurística de atividade por modelo documentado, ou manter a indicação claramente experimental.

## Observações importantes
- A consulta de previsão depende de conexão com a internet.
- O projeto é independente do Ajing Game.
- Não há conexão com Firebase, Supabase ou banco de dados.
