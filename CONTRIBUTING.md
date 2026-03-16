# Contributing to GlycoTrack AI

Thanks for your interest in contributing.

## Development Setup

1. Fork the repository and clone your fork.
2. Install dependencies:

```bash
npm --prefix client install
npm --prefix server install
```

3. Copy environment file:

```bash
copy server\.env.example server\.env
```

4. Start local services in two terminals:

```bash
npm --prefix server run dev
npm --prefix client run dev
```

## Branching

- Create a feature branch from `main`
- Use clear branch names like `feature/glucose-chart-fix`

## Commit Messages

Use concise, descriptive messages:

- `feat: add low glucose alert threshold`
- `fix: correct medication adherence calculation`
- `docs: update setup section in readme`

## Pull Request Checklist

- Keep PRs focused and small when possible
- Update docs when behavior changes
- Ensure app builds locally
- Add screenshots for UI changes
- Link related issues

## Coding Guidelines

- Keep UI components reusable and focused
- Keep API and controller logic separated
- Validate incoming request data where needed
- Avoid introducing breaking API changes without discussion

## Reporting Issues

Use GitHub issue templates to report bugs or request features.
