<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Application architecture

- Use TanStack Start file routes with one named TSX/CSS pair per content page; this preserves the supported runtime and keeps page files colocated.
- Render shared administration navigation through MetorShell in the root route; every template page uses consistent navigation and design tokens.
- Keep collected template tables in a shared static data module and session-only state in page controls; this is a frontend template demonstration, not a connected production administration system.
- Define semantic colors in the global stylesheet and layout styles in colocated component CSS files; styling remains reusable across the full template.
- Use reusable AdminPage and ComponentPage renderers behind individual leaf routes; shared controls stay consistent across the template's many screens.
