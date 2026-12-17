<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## SajiGo decisions
- Data is read and written from the browser with the generated Cloud client; access is enforced by row-level policies (owner or `has_role(..., 'admin')`), not by server functions. Why: keeps one access rule per table.
- Order totals, package snapshot and initial status are set by the `orders_before_insert` database trigger; the UI total is display only. Why: clients must not set prices.
- Signed-in pages live under `src/routes/_authenticated/`; admin pages under `_authenticated/admin/`, gated by `isAdmin` from the layout's route context.
- A username without "@" on the sign-in form maps to `<username>@sajigo.app`. Why: auth requires an email; admin signs in by username.
- Packages store an illustration key (`packages.image`) resolved by `src/lib/menu-images.ts`. Why: illustrations are bundled assets.
