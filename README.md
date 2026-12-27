# Afro Penalty Cup

Play the African football penalty challenge: choose from 15 national teams
and win the Afro Penalty Cup.

A static browser game rendered on a `<canvas>`, written in vanilla
JavaScript ES modules. The entry point (`main.js`) registers the menu,
team-select, match, tournament and result scenes from `scenes/`, on top of
the game engine in `engine/`, with AI in `ai/`, configuration in `config/`,
UI helpers in `ui/` and utilities in `utils/`.

## Running locally

Because the game uses ES modules, serve it over HTTP rather than opening
`index.html` as a `file://` URL:

```bash
npx serve .
```

Then open the local URL printed by the server in your browser.
