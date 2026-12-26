# Podcast search

A personal, locally run search tool for discovering podcasts and episodes, including ones from shows you don't already follow. For example: find episodes mentioning "space exploration" that were published between two dates.

Search matches titles, descriptions and other metadata. It does not search what is said in the audio.

## What you can do

- **Search episodes or podcasts** by any words, all words or an exact phrase.
- **Sort** by best match or popularity.
- **Filter episodes** by publish date and duration.
- **Filter by language**, English or Swedish.
- **Filter by show popularity**, from Top 200 to Top 200,000.
- **Hide shows you've seen** by marking them in the results.
- **Block shows** to exclude them from searches. Shows on the built-in spam list (`SPAM_SHOW_NAMES` in `src/services/blockedShows.ts`) are blocked automatically.
- **Turn on safe mode** to exclude explicit content.
- **Browse results** with descriptions, links and, for episodes, an audio player.
- **Repeat searches for free.** Results are cached, and Refresh fetches them again.
- **Reopen recent searches** from history (up to 20), including the saved query and first page of results.

## Getting started

You need [Node.js](https://nodejs.org/) and a free [Taddy API](https://taddy.org/developers) account.

```bash
npm install
npm run dev
```

Open http://localhost:5173 and enter your Taddy user ID and API key. Use **Change API key** to remove them.

## Limitations

- **The genre filter doesn't work yet.** Filling it in makes the search fail.
- **Taddy's free plan** allows 500 requests per month. Each new search or page uses one.
- **Popularity applies to the show**, not the episode. It is filtered after results arrive, so a page can show fewer results than expected.
- **Results are capped** at 20 pages of 25.
- **Your data stays in one browser.** Clearing browser data removes your key, cache, search history, seen shows and blocked shows.
- **The API key is stored unencrypted**, so don't host this app publicly with your key in it.

## Implementation

A Vue 3 and TypeScript app built with Vite, with no backend. The browser calls Taddy directly. Credentials, seen shows, blocked shows and search history are kept in `localStorage`, and cached results in IndexedDB.

```bash
npm test        # unit tests
npm run build   # type check and production build
```
