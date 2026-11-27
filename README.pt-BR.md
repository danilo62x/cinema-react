# Cinema / React

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Rede de cinemas com venda de ingresso online em React 19 + Tailwind: site público onde o espectador escolhe filme, sessão e poltrona no mapa da sala — com tipo de assento (normal, PCD, acompanhante, obeso), corredor e limite por compra —, marca inteira ou meia por ingresso com o total recalculando na hora, e a meia respeitando o teto legal de 40% dos assentos da sessão, com a tela mostrando quantas ainda restam. Área do gerente com grade de sessões que recusa sobreposição na mesma sala dizendo com qual sessão bateu — o fim é início + duração do filme + intervalo de limpeza —, CRUD de filmes e salas, e ocupação derivada dos ingressos vendidos sobre a capacidade real. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Mapa de poltronas com tipos e corredor
- Meia-entrada com teto de 40% por sessão
- Grade que recusa conflito de sala
- Ocupação derivada dos ingressos vendidos
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Mapa de poltronas: Seleção, tipos e corredor
- Sessão: Inteira, meia e total
- Grade: Conflito de sala
- Bilheteria: Ocupação e ranking

## Stack

- React 19
- TypeScript
- Vite 6
- Tailwind CSS v4
- Zustand
- React Router 7
- ApexCharts
- Formik

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `gerente@sessao.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.

## Estrutura do projeto

```
src/
├── assets/  styles
├── components/  app, cn, layout, ui
├── data/
├── hooks/
├── i18n/  locales
├── lib/
├── pages/  app, public
├── stores/
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- Vue 3: https://github.com/danilo62x/cinema-vue3
- Angular 19: https://github.com/danilo62x/cinema-angular
- Laravel 11: https://github.com/danilo62x/cinema-laravel
- HTML estático: https://github.com/danilo62x/cinema-html

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
