---
name: nitro-ui-missing-api
description: Use when NitroUI seems to be missing a feature, component prop, or API that an app needs.
---

Run this command from the app root to locate the installed CLI package.

```sh
bun -p 'require.resolve("nitro-ui-cli/package.json")'
```

Read `skills/nitro-ui-missing-api/SKILL.md` next to that manifest for the guidance that ships with the installed SDK.
