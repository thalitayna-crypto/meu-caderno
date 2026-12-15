# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The owner, personally, as a single user. Uses it to organize their own finances, university, work, academic life, studies, health and calendar in one place. Confirmed: primarily for themselves only.

## Product Purpose
Meu Caderno is a personal organizer ("caderno" = notebook) for finances, college, work, academic life, studies, health and calendar. Success means the owner can capture and review their own life in one calm place. Current stage: Finanças (accounts, transactions, dashboard), with Hoje, Settings, backup and sync already working. Calendário, Faculdade, Trabalho, Vida acadêmica, Estudos, Saúde and Relatórios come next, in that order (per README).

## Positioning
Data stays on the user's own device and, optionally, in the user's own Dropbox app folder. No bank connection, no paid API, no AI, no own server; hosted free on GitHub Pages. The app is a notebook the user controls, not a service that reads their money.

## Operating Context
An installable PWA used on computer, phone and iPad, including offline. Manual entry only (no bank statements or imports from banks). Backup/restore via JSON files in Settings. Sync through a single Dropbox app folder.

## Capabilities and Constraints
- Interface language: Portuguese (Brazil).
- Stack in use: React, React Router, Dexie (IndexedDB), Vite, vite-plugin-pwa, TypeScript, Vitest.
- Deployed to GitHub Pages via GitHub Actions.
- Zero recurring cost is a hard constraint.

## Brand Commitments
- Name "Meu Caderno" stays.
- Interface copy stays in Portuguese.
- Tone: calm and personal.

## Evidence on Hand
Existing app screens in `src/`. Inspiration images are in `Inspirações/` (01.jpg to 12.jpg). No testimonials, case studies or press.

## Product Principles
- The user owns their data: local first, optional sync they control.
- Manual and deliberate: the user types what matters; nothing is read on their behalf.
- Calm over busy: one notebook, many areas, no noise.

## Accessibility & Inclusion
No specific accessibility needs were named by the owner. Keep general good practice: readable text, sufficient contrast, touch-friendly targets on phones.
