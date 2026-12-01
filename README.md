# pterodactyl-theme

A dark blue theme with add-ons for **Pterodactyl Panel 1.15.1**.

## What's included

- **Layout:** sidebar navigation, with a server menu that changes to fit the open server and has power controls.
- **Dashboard:** server cards in a grid with a banner per game type and live stats, plus quick link cards.
- **Server pages:** restyled console and graphs, file manager with file-type icons, and databases page.
- **Admin → Settings → Appearance** (no code needed):
  - logo, by link or upload;
  - a banner for Minecraft, game servers, Discord bots and other servers, by link or upload (empty uses the built-in artwork);
  - up to 4 dashboard quick links, each with a title, short text, link and icon.
- **Subusers:** a quick select bar (select all, clear all, presets) and per-group counts when adding or editing a subuser.
- **Plugin Installer:** searches and installs Minecraft plugins from Hangar.
- **Version Changer:** switches a Minecraft server between Paper, Purpur, Fabric, Forge, NeoForge and Vanilla versions, using MCJars.

## Requirements

- Pterodactyl Panel 1.15.1. Other versions have not been tested.
- Node.js and Yarn, as for building Pterodactyl from source.

## Quick install

```bash
git clone https://github.com/vanshuexe/flarelax-theme
cd pterodactyl-theme
./install.sh
```

The script backs up replaced files, copies the theme, builds the frontend, clears the view cache and fixes ownership. Use `./install.sh --help` for options (custom panel path, no backup, skip build, non-interactive mode).

## Manual install

1. Back up the panel: the panel folder and its database.
2. Copy everything in this repository except the `README.md` and `LICENSE-PTERODACTYL.md` files into the panel folder (usually `/var/www/pterodactyl`), keeping the folder paths. Existing panel files with the same name are replaced.
3. Build the frontend:

   ```bash
   cd /var/www/pterodactyl
   yarn install --frozen-lockfile
   yarn build:production
   ```

4. Clear the view cache and fix ownership:

   ```bash
   php artisan view:clear
   chown -R www-data:www-data /var/www/pterodactyl/*
   ```

5. Open **Admin → Settings → Appearance** to set the logo, banners and quick links.

Updating Pterodactyl replaces the panel files this theme changes. Re-apply the theme after an update.

## What's in the repository

| Path | Contents |
| --- | --- |
| `app/`, `routes/admin.php`, `resources/views/` | The Appearance settings tab and the page wrapper |
| `resources/scripts/` | The React frontend: layout, dashboard, server pages and add-ons |
| `public/themes/pterodactyl/banners/` | Default banner artwork (SVG) |
| `tailwind.config.js` | Colour palette |

## License

This theme changes files from [Pterodactyl Panel](https://github.com/pterodactyl/panel), which is released under the MIT License. That license is in `LICENSE-PTERODACTYL.md`, and it must stay with the changed files.
