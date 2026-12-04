# Ninja Revolution Wiki

Wiki estática de fãs do jogo **Ninja Revolution**: ninjas, itens, equipamentos, sistemas, eventos, calendário, tier list e times recomendados.

Feita só com HTML, CSS e JavaScript (ES modules), sem bundler. Os caminhos são relativos, então o site funciona na raiz do domínio ou em uma subpasta.

## Rodar localmente

```bash
python -m http.server 5178
```

Depois abra http://localhost:5178.

## Gerar o site de novo

As páginas, o `data/wiki-data.json` e os ícones (favicon, manifest, sitemap) são gerados por um script:

```bash
pip install pillow
python tools/build.py
```

## Estrutura

- `index.html` e `pages/*.html`: as 11 páginas
- `assets/css`: tokens, layout, componentes e estilos das páginas
- `assets/js`: `main.js` (inicialização), `views.js`, `search.js` (Fuse.js), `calendar.js`, `tier-list.js`, `team-builder.js`, `table-sort.js`, `components.js`, `data.js`
- `assets/images`: logo, retratos e ícones
- `data/wiki-data.json`: todos os dados da wiki

## Aviso

Projeto de fãs, sem vínculo oficial. Personagens, nomes e imagens do jogo pertencem aos seus respectivos donos.
