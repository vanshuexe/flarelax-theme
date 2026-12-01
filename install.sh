#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PANEL_DIR="${PANEL_DIR:-/var/www/pterodactyl}"
WEB_USER="${WEB_USER:-www-data}"
BACKUP=1
ASSUME_YES=0
SKIP_BUILD=0
BACKUP_DIR="${BACKUP_DIR:-}"

usage() {
    cat <<'EOF'
Usage: ./install.sh [options] [panel-directory]

Installs this theme into a Pterodactyl 1.15.1 panel.

Options:
  --yes, -y          Skip the confirmation prompt
  --no-backup        Do not back up files that will be replaced
  --skip-build       Only copy files (skip yarn install/build/artisan/chown)
  --panel=PATH       Panel directory (default: /var/www/pterodactyl)
  --web-user=USER    Owner for panel files (default: www-data)
  --backup-dir=PATH  Where to store the backup
  -h, --help         Show this help

Environment variables PANEL_DIR, WEB_USER and BACKUP_DIR are also accepted.
EOF
}

for arg in "$@"; do
    case "$arg" in
        --yes|-y) ASSUME_YES=1 ;;
        --no-backup) BACKUP=0 ;;
        --skip-build) SKIP_BUILD=1 ;;
        --panel=*) PANEL_DIR="${arg#*=}" ;;
        --web-user=*) WEB_USER="${arg#*=}" ;;
        --backup-dir=*) BACKUP_DIR="${arg#*=}" ;;
        -h|--help) usage; exit 0 ;;
        -*) printf 'Unknown option: %s\n' "$arg" >&2; usage >&2; exit 1 ;;
        *) PANEL_DIR="$arg" ;;
    esac
done

if [ -t 1 ]; then
    BLUE=$'\033[0;34m'; GREEN=$'\033[0;32m'; YELLOW=$'\033[1;33m'; RED=$'\033[0;31m'; NC=$'\033[0m'
else
    BLUE=''; GREEN=''; YELLOW=''; RED=''; NC=''
fi

info() { printf '%s[*]%s %s\n' "$BLUE" "$NC" "$*"; }
ok() { printf '%s[ok]%s %s\n' "$GREEN" "$NC" "$*"; }
warn() { printf '%s[warn]%s %s\n' "$YELLOW" "$NC" "$*"; }
fail() { printf '%s[error]%s %s\n' "$RED" "$NC" "$*" >&2; exit 1; }

[ -f "$REPO_DIR/tailwind.config.js" ] || fail "This does not look like the theme repository (tailwind.config.js missing)."
[ -d "$PANEL_DIR" ] || fail "Panel directory not found: $PANEL_DIR"
[ -f "$PANEL_DIR/artisan" ] || fail "$PANEL_DIR does not look like a Pterodactyl panel (artisan missing)."

FILES=()
while IFS= read -r -d '' path; do
    rel="${path#./}"
    case "$rel" in
        install.sh|README.md|LICENSE*|.git/*) continue ;;
    esac
    FILES+=("$rel")
done < <(cd "$REPO_DIR" && find . -type f -print0)

[ "${#FILES[@]}" -gt 0 ] || fail "No theme files found in $REPO_DIR"

printf '%s\n' "Theme source : $REPO_DIR"
printf '%s\n' "Panel target : $PANEL_DIR"
printf '%s\n' "Files to copy: ${#FILES[@]}"
if [ "$BACKUP" -eq 1 ]; then
    [ -n "$BACKUP_DIR" ] || BACKUP_DIR="$PANEL_DIR/storage/app/theme-backups/$(date +%Y%m%d-%H%M%S)"
    printf '%s\n' "Backup       : $BACKUP_DIR"
fi
if [ "$SKIP_BUILD" -eq 1 ]; then
    warn "Build steps will be skipped."
fi

if [ "$ASSUME_YES" -ne 1 ]; then
    printf '%s' "Continue? [y/N] "
    read -r answer
    case "$answer" in
        y|Y|yes|YES) ;;
        *) warn "Cancelled."; exit 0 ;;
    esac
fi

if [ "$BACKUP" -eq 1 ]; then
    info "Backing up files that will be replaced..."
    for rel in "${FILES[@]}"; do
        if [ -f "$PANEL_DIR/$rel" ]; then
            mkdir -p "$BACKUP_DIR/$(dirname "$rel")"
            cp -a "$PANEL_DIR/$rel" "$BACKUP_DIR/$rel"
        fi
    done
    ok "Backup saved."
fi

info "Copying theme files..."
for rel in "${FILES[@]}"; do
    mkdir -p "$PANEL_DIR/$(dirname "$rel")"
    cp -a "$REPO_DIR/$rel" "$PANEL_DIR/$rel"
done
ok "Copied ${#FILES[@]} files."

if [ "$SKIP_BUILD" -eq 0 ]; then
    command -v php >/dev/null 2>&1 || fail "php is required."
    command -v node >/dev/null 2>&1 || fail "node is required to build the frontend."
    command -v yarn >/dev/null 2>&1 || fail "yarn is required (npm install -g yarn)."

    cd "$PANEL_DIR"

    if [ ! -x node_modules/.bin/webpack ]; then
        info "Installing Node dependencies..."
        yarn install --frozen-lockfile
    fi

    info "Building production assets (this can take a minute)..."
    yarn build:production

    info "Clearing compiled views..."
    php artisan view:clear
    ok "Assets built and views cleared."

    if [ "$(id -u)" -eq 0 ] && [ -n "$WEB_USER" ]; then
        info "Setting ownership to $WEB_USER..."
        chown -R "$WEB_USER:$WEB_USER" "$PANEL_DIR"
        ok "Ownership updated."
    else
        warn "Skipping chown (run as root or set WEB_USER to fix ownership)."
    fi
fi

printf '\n%s\n' "Done. Open Admin -> Settings -> Appearance to configure the logo, banners and links."
if [ "$BACKUP" -eq 1 ]; then
    printf '%s\n' "To undo, copy the files from: $BACKUP_DIR"
fi
