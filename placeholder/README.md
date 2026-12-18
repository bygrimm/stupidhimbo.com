# placeholder

A moss green copy of `rosenthalhub/` — same layout, same content, new palette.
Lives at `stupidhimbo.com/placeholder/` as a stand-in while the next multimuse is decided.

```
index.html            all the text — one commented block per section
style.css             all the styling — colours at the very top
assets/images/        banner.gif (the strip on MUSELIST) + any future faceclaim images
fonts/                Fira Mono · Anonymous Pro · Courier Prime (local woff2)
```

## Where to edit what

- **colours** → the `:root` block at the top of `style.css`.
  - `--accent` deep moss — chips, banners, marks, bottom strip
  - `--accent-alt` leaf green — secondary buttons, top strip
  - `--accent-soft` lichen — highlight on dark, BIOGRAPHY banner
  - `--accent-text` moss ink — bold text on the paper card
  - `--paper` the light card
  - `--panel-light` the BIOGRAPHY panel
  - `--dark` the STATS panel
  - `--page-bg` outside the card
- **images** → drop a file into `assets/images/` and point `src` at it —
  `banner.gif` is the strip at the top of MUSELIST.
- **text** → open `index.html` and Cmd-F the phrase. Each section sits between a
  `<!-- === SECTION === -->` banner.
- **add a muse** → copy a whole `<section class="section" id="…">` block, give it a new
  id, add a button in the MUSELIST roster plus its `<li>` row, then add the button to
  the roster.
- **placeholder links** → `href="#"` marks the ones waiting on the new blog's tags
  (rules, prompts, starter calls, meme calls, coming soon). Swap in the real tag urls
  when they exist. `blogroll` already points at `#blogroll`.

## Notes

- Sections switch on the hash (`#muselist`, `#finnick`, `#ollie`, `#blogroll`) — same
  as carrd. The switcher is the small `<script>` at the bottom of `index.html`.
- **TBA fields** carry an HTML comment naming the open conflict:
  - Finnick — age (notes: 24 · stat block: Twenty–6), date of birth (March 4th vs
    Sagittarius sun), place of birth (the Bronx vs Portland).
  - Ollie — faceclaim (intent only), moniker (never locked; the killdeer is a draft).
  Pick one and replace `tba`.
- Source material: `~/projects/rosenthal-lore/rosenthal-lore-dossier.md` (canon only
  on the page; everything ambiguous is either TBA or left off).
- Design base: the `ekspose.carrd.co` mirror, `~/mirrors/ekspose.carrd.co/`.
