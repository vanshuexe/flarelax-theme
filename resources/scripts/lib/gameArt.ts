import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faCubes, faRobot, faGamepad, faServer } from '@fortawesome/free-solid-svg-icons';
import { Appearance } from '@/state/settings';

export type GameCategory = 'minecraft' | 'discord-bot' | 'game' | 'generic';

export interface GameArt {
    category: GameCategory;
    label: string;
    icon: IconDefinition;
    gradient: string;
    /**
     * Banner background image. Ships with original SVG art per category; admins can set
     * their own picture per category in Admin -> Settings -> Appearance.
     */
    banner: string;
}

const BANNER_BASE = '/themes/pterodactyl/banners';

const ART: Record<GameCategory, GameArt> = {
    minecraft: {
        category: 'minecraft',
        label: 'Minecraft',
        icon: faCubes,
        gradient: 'linear-gradient(135deg, #16a34a 0%, #14532d 100%)',
        banner: `${BANNER_BASE}/minecraft.svg`,
    },
    'discord-bot': {
        category: 'discord-bot',
        label: 'Discord Bot',
        icon: faRobot,
        gradient: 'linear-gradient(135deg, #6366f1 0%, #312e81 100%)',
        banner: `${BANNER_BASE}/discord-bot.svg`,
    },
    game: {
        category: 'game',
        label: 'Game Server',
        icon: faGamepad,
        gradient: 'linear-gradient(135deg, #2563eb 0%, #1e3a8a 100%)',
        banner: `${BANNER_BASE}/game.svg`,
    },
    generic: {
        category: 'generic',
        label: 'Server',
        icon: faServer,
        gradient: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
        banner: `${BANNER_BASE}/generic.svg`,
    },
};

/**
 * The Pterodactyl client API doesn't expose which egg/nest a server belongs to, only its
 * Docker image and startup invocation. This heuristically matches those against known game
 * software so the dashboard can show relevant art. Extend the patterns below if a specific
 * egg gets misclassified.
 */
const RULES: Array<{ category: GameCategory; test: RegExp }> = [
    { category: 'discord-bot', test: /discord|djs|discord\.py|discordbot/i },
    {
        category: 'minecraft',
        test: /minecraft|paper|forge|spigot|bukkit|purpur|pocketmine|bedrock|fabric|ftb|curseforge|mohist|magma|sponge|velocity|waterfall|bungee|geyser|nukkit|java|\.jar|craft/i,
    },
    {
        category: 'game',
        test: /rust|ark|palworld|terraria|valheim|csgo|source|garrysmod|gmod|factorio|satisfactory|7dtd|squad|arma|unturned|teamspeak|samp|steamcmd/i,
    },
];

// Banner pictures chosen in the admin Appearance tab, injected into the page by the panel.
function customBanner(category: GameCategory): string | undefined {
    const appearance = (window as unknown as { SiteConfiguration?: { appearance?: Appearance } }).SiteConfiguration
        ?.appearance;

    return appearance?.banners?.[category] || undefined;
}

function withBanner(art: GameArt): GameArt {
    const banner = customBanner(art.category);

    return banner ? { ...art, banner } : art;
}

export function resolveGameArt(server: { dockerImage?: string; invocation?: string; name?: string }): GameArt {
    const haystack = `${server.dockerImage || ''} ${server.invocation || ''} ${server.name || ''}`.toLowerCase();

    for (const rule of RULES) {
        if (rule.test.test(haystack)) {
            return withBanner(ART[rule.category]);
        }
    }

    return withBanner(ART.generic);
}
