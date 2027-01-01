# Pathment web app

The web frontend for [Pathment](https://devweekends.pathment.me), a platform for
mentor-led training programs: apply, get placed in a clan, work a roadmap, get
reviewed, graduate.

Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4.

## Run it

Requires Node 22 and a Pathment API to talk to. The API is not part of this
repository.

```bash
npm ci
npm run dev
```

Create `.env.local` first:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME=Pathment
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Everything in a `NEXT_PUBLIC_` variable is visible to visitors. Never put a secret
in one.

## Layout

| Path | What it holds |
| --- | --- |
| `app/` | Routes, grouped by role |
| `components/` | Shared and role-specific components |
| `lib/` | API clients, config, hooks and utilities |
| `tests/` | Node test files |

## Check a change

```bash
npx tsc --noEmit
npm run build
node --test "tests/*.test.cjs"
```

Comments that mention `server/src/` refer to the private Pathment API.

## License

Proprietary. See [LICENSE](LICENSE).
