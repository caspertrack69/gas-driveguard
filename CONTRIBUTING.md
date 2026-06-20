# Contributing

## Local checks

```bash
npm install
npm run check
npm run lint
npm run format:check
```

## Pull request expectations

- Keep OAuth scopes minimal.
- Do not add auto-remediation without a dry-run mode.
- Do not log file contents.
- Prefer batched sheet writes.
- Keep scan operations resumable.
- Document new config keys in `docs/CONFIGURATION.md`.
