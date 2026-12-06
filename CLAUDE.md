# Power Platform Playground

Components built to test Power Platform features and for blog posts. Each solution is under `solutions/<Name>/`:
`src/` (unpacked with `pac solution unpack`), `release/` (unmanaged and managed zips of the current version) and a
`README.md`.

## Rules

- This repo is public. Never commit the Dataverse URL, a tenant ID, client IDs, tokens, token caches, email addresses
  or exported data.
- After changing a solution in the environment, export it (unmanaged and managed), unpack the unmanaged zip over
  `src/`, replace the zips in `release/`, update the solution's README, and bump the version when the solution changes.
- **Always merge to `main`** (owner, 2026-12-06). After pushing work to a `claude/` branch, open a pull request to
  `main` and merge it straight away, without waiting for review. Never push to `main` directly.

## Environment and sign-in

- `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_CLIENT_SECRET` and `DATAVERSE_URL` come from the cloud environment and
  sign in as the application user "Power Platform Dev Automation" (System Administrator). Never print or commit them.
- Tools: the cloud environment's setup script installs `pac`, `az` (with `azure-identity`) and the Dataverse CLI
  `dataverse` (check with `which az pac dataverse`). The Dataverse Python SDK is installed with
  `pip install PowerPlatform-Dataverse-Client` when a script needs it.
- `pac`: `pac auth create --applicationId "$AZURE_CLIENT_ID" --clientSecret "$AZURE_CLIENT_SECRET" --tenant "$AZURE_TENANT_ID" --environment "$DATAVERSE_URL"`.
  Use it for solution export, unpack, pack and versions.
- Do not use or register the Dataverse MCP server, including `dataverse mcp`: its tool calls are billed in Copilot
  Credits.

## Dataverse CLI or a script

- **Dataverse CLI**: sign in once per container with
  `dataverse auth create --name dev --applicationId "$AZURE_CLIENT_ID" --clientSecret "$AZURE_CLIENT_SECRET" --tenant "$AZURE_TENANT_ID" --environment "$DATAVERSE_URL" --accept-cleartext-caching`
  (check with `dataverse auth who`; the token cache is stored unencrypted under `~/.local/share/Microsoft/DataverseCli`).
  Use it for one-off lookups and single edits: `data count`, `data get`, a small `data query` (OData, FetchXML or SQL),
  `data update` of one row, `api invoke`. Measured on 2026-12-06: about 1.5 to 2.5 seconds against about 4 seconds for a
  Python script, and a much shorter command.
- **Python script** (SDK or Web API): anything with a loop or more than a few writes, rewriting flow `clientdata`
  or other JSON, dependency checks, schema changes, and lists of more than about 20 rows. The CLI's output is larger:
  tables always add the ID column and `--json` adds OData annotations and formatted values (about 5 times the output of
  a script that prints only the needed fields). Keep `--select` narrow and use `--top`.
- Saving a cloud flow's `clientdata` runs the flow's save validation as the caller: it fails when the service principal
  cannot use one of the flow's connections, and it can turn on a flow that was off. Check the flow's state after
  saving and turn it back off if needed.
