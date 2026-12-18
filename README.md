# Kyun (क्यों?)

**An AI interviewer that asks why.** You write what you want to understand and share one link. Kyun chats with each person, asks a follow-up when an answer is vague, and then shows the common reasons with the exact words people used.

**Live app:** LIVE_URL_HERE  
**Demo video:** VIDEO_URL_HERE

<!-- SCREENSHOTS -->

## The problem

Student clubs, college teams and small founders mostly collect feedback with forms. A form can tell you that 40 people "rarely" eat breakfast in the mess. It cannot tell you why, because nobody is there to ask the next question.

Real interviews do find the reasons, but they are slow. Someone has to schedule each call, ask good follow-ups, take notes and compare everything at the end. Most small teams skip it and guess instead.

## Startup that inspired this

[Echovane](https://echovane.com) runs market research with AI agents, including one-to-one AI interviews.

| | |
|---|---|
| **Funding** | $1 million pre-seed round, announced on 10 August 2026 |
| **Investors** | Titan Capital and Neon Fund |
| **Founders** | Smriti Gupta, Vipul Nair and Himadri Roy |
| **Based in** | San Francisco, with Indian investors |
| **Problem it solves** | Research is slowed down by a long chain of recruiters, panels, moderators, translators and analysts |
| **Customers** | Research teams and agencies; reported names include P&G, Haleon, Kantar and Trustly |
| **Business model** | It sells finished research as a managed service. Prices are not public |

Sources: [SiliconANGLE, 10 Aug 2026](https://siliconangle.com/2026/08/10/ai-native-market-research-automation-startup-echovane-raises-1m/), [IT Brief, 10 Aug 2026](https://itbrief.news/story/echovane-raises-usd-1-million-to-speed-market-research), [Inc42 weekly funding report](https://inc42.com/buzz/from-third-wave-coffee-to-matter-indian-startups-raised-over-210-mn-this-week/).

**How Kyun is different.** Echovane does the research for large companies. Kyun is a tool that a student or a small team can use alone in a few minutes. It is made for Hinglish, works on any phone without an app or sign-up, checks every quote in code, and tells you when you have probably heard enough. Kyun is a student project and is not connected to Echovane.

## Related open-source project

[Formbricks](https://github.com/formbricks/formbricks) is an open-source survey platform. Most of it is under the **AGPLv3** licence; some packages, such as its survey SDKs, are under **MIT**, and its enterprise folder has a separate licence.

I studied it to understand what survey tools already do well: shareable links, question lists and response dashboards. They collect fixed answers, and Kyun explores the step after that, the follow-up question. **No Formbricks code is used here.** Kyun's own code is under the [MIT licence](LICENSE).

## Features

- **Questions written for you.** The AI turns a goal into five open questions. You can edit, add or remove any of them.
- **An interview that listens.** It asks up to two follow-ups per question, in the language the person is using.
- **Type or speak.** Voice input works in browsers that support it.
- **Themes with proof.** Each theme shows how many people raised it and links to their words.
- **Checked quotes.** Quotes that are not in the real answers are removed, and the report says how many.
- **"Have you heard enough?"** A small chart shows when new people stop adding new themes.
- **Ask your interviews.** Type a question and get an answer with quotes, or a clear "the interviews do not answer this".
- **Respect for the person answering.** They see who reads their answers, can skip anything, and can delete everything.

## Technology

| Part | Used |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, plain CSS |
| Backend | Next.js route handlers on Node.js, Zod for checking input |
| Database | PostgreSQL (Neon in production, PGlite on your own computer) |
| AI | Google Gemini through the official `@google/genai` SDK |
| Tests | Node's built-in test runner |
| Hosting | Vercel |

## How the AI is used

| Feature | What the AI does | What the code does |
|---|---|---|
| Write questions | Suggests a title and questions | Checks the shape and lets you edit |
| Interview | Judges if an answer is clear and writes a follow-up | Decides whether to ask it, with a limit of two per question |
| Find themes | Groups answers and picks quotes | Looks up every quote, removes invented ones, counts the people |
| Ask your interviews | Answers from the interviews only | Hides any answer that has no real quote behind it |

The idea behind all four: **the AI suggests and the code decides.**

- **Structured output.** Every request includes a JSON schema, and every reply is checked again with Zod.
- **Backup model.** If the first Gemini model is busy or out of quota, the next one is tried. If all fail during an interview, the written questions are used, so nobody gets stuck.
- **Safety.** Answers are marked as data in the prompt, and the AI has no tools, so a person cannot use an answer to make it do something else.
- **Cost control.** The app stops calling the AI after a set number of calls in 24 hours.

More detail is in [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md).

## Run it on your computer

You need Node.js 22.18 or newer and a free [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/adityamukesh/assignment8.git
cd assignment8
npm install
cp .env.example .env.local
```

Put your key in `.env.local`, then start the app:

```bash
npm run dev
```

Open http://localhost:3000. You do not need a database account: without `DATABASE_URL`, the app saves to a local Postgres in the `.data` folder.

| Command | What it does |
|---|---|
| `npm test` | Runs the tests. They use a fake Gemini server, so they need no key or internet |
| `npm run typecheck` | Checks the types |
| `npm run build` | Makes the production build |
| `npm run db:setup` | Creates the tables in the database at `DATABASE_URL` |
| `npm run db:sample` | Creates the sample report at `/r/sample` (needs a Gemini key) |

### Deploy

1. Create a Postgres database, for example on [Neon](https://neon.tech), and put its connection string in `.env.local` as `DATABASE_URL`.
2. Run `npm run db:setup`, then `npm run db:sample`.
3. Import the project in [Vercel](https://vercel.com) and add `GEMINI_API_KEY` and `DATABASE_URL` to its environment variables.

## Known limits

- The free Gemini plan has a daily limit, and Google may use content sent on it to improve its products. People are told this before they start.
- Voice input depends on the browser. Typing always works.
- A quote check proves that someone said the words. It does not prove that the AI understood them, so read the full answer before acting on a theme.
- All finished interviews are sent to the AI at once. That suits the limit of 30 interviews per study, but thousands would need a search step first.

## Future scope

- Voice interviews where the AI also speaks
- Follow-up questions about photos, such as a picture of the mess menu
- Comparing two groups, for example first-year and final-year students
- Embedding search (RAG) for very large studies
- Team accounts, so several people can share a study
