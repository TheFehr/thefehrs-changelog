# TheFehr's Changelog

Foundry VTT module that shows GMs the release notes of other modules after they update.

## Opting in

Add this to your module's `module.json`:

```json
"flags": {
  "thefehrs-changelog": { "changelog": "CHANGELOG.md" }
},
"relationships": {
  "recommends": [{ "id": "thefehrs-changelog", "type": "module" }]
}
```

Ship that file with your module, with one `## 1.2.0` heading per version and Markdown below it.
The path is relative to your module's folder. No code is needed.

- The first time a module is seen, nothing is shown.
- After an update, all versions since the last one seen are shown until the window is closed.
- `game.modules.get("thefehrs-changelog").api.open(moduleId?)` shows the full history.

## Development

```sh
npm ci
npm run build
npm test
```

The end-to-end test needs Docker and a Foundry account, passed as `FOUNDRY_USERNAME`,
`FOUNDRY_PASSWORD` and `FOUNDRY_ADMIN_KEY`:

```sh
npm run test:e2e:docker
```
