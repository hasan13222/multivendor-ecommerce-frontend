---
name: verify
description: Run lint and the type-checked production build to confirm changes are ready. Use before reporting any code change as done, before committing, or when asked to verify/check the project.
---

1. If `node_modules` is missing, run `npm install` first. The repo uses npm, so don't use pnpm or yarn.
2. Run `npm run lint`. It uses `--max-warnings 0`, so treat every warning as a failure.
3. Run `npm run build`. It runs `tsc -b` with strict mode plus `noUnusedLocals` and `noUnusedParameters`, then `vite build`.
4. If something fails:
   - Fix errors in the files you changed.
   - For failures in files you did not touch, list them as pre-existing and don't mass-fix them unless asked. The repo has known `any` warnings.
5. Report the result plainly: what passed, what failed (file:line), and what you fixed.
