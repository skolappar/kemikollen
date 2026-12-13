# Kemikollen – granska kemiska påståenden och källor, åk 7–9

Kemikollen – granska kemiska påståenden och källor, åk 7–9 is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://kemikollen.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.

> Granska kemiska påståenden i reklam, värdera källor och ta ställning i frågor om miljö och hälsa. Kemi åk 7–9.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Kemi åk 7–9: granska kemiska påståenden, värdera källor och ta ställning i frågor om miljö och hälsa.
Lgr22 KE.7-9.2.3. Statisk app, en egen bild till varje fråga ritad i kod, ingen Kotten-figur
(åk 7–9: bara Skolappars hemknapp från kotten.js), förinspelad röst (omni). Svaren blandas varje gång en fråga visas.

* `public/` – appen (index.html, styles.css, app.js, data.js, ljud/)
* `python3 mp3.py` – röstfiler (kräver SHIPHOLM_API_KEY)
* `python3 gor_ikon.py` – ikoner
* `node verify.cjs` – 15 uppgifter mot handskrivet facit, fakta, rösttäckning
