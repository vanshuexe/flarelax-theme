// Lightweight client for PaperMC's Hangar plugin repository (https://hangar.papermc.io).
// Public, CORS-enabled API — called directly from the browser. No API key required.

const BASE = 'https://hangar.papermc.io/api/v1';

export interface HangarPlugin {
    slug: string;
    owner: string;
    name: string;
    description: string;
    icon: string;
    downloads: number;
    category: string;
}

export interface PluginSearchResult {
    items: HangarPlugin[];
    total: number;
}

export async function searchPlugins(query: string, page: number, pageSize: number): Promise<PluginSearchResult> {
    const offset = (page - 1) * pageSize;
    const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(offset),
        sort: '-downloads',
    });
    if (query.trim().length > 0) {
        params.set('query', query.trim());
    }

    const res = await fetch(`${BASE}/projects?${params.toString()}`, {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        throw new Error(`Hangar search failed (${res.status})`);
    }
    const data = await res.json();

    return {
        total: data.pagination?.count ?? 0,
        items: (data.result || []).map((p: any) => ({
            slug: p.namespace?.slug ?? p.name,
            owner: p.namespace?.owner ?? '',
            name: p.name,
            description: p.description ?? '',
            icon: p.avatarUrl ?? '',
            downloads: p.stats?.downloads ?? 0,
            category: p.category ?? '',
        })),
    };
}

export interface ResolvedVersion {
    name: string;
    platform: string;
    filename: string;
    // Direct CDN url (no redirect) if the plugin is Hangar-hosted; null for externally-hosted plugins.
    directUrl: string | null;
    externalUrl: string | null;
}

const CDN = 'https://hangarcdn.papermc.io';

// Resolves the newest version of a plugin, the platform to use, its filename, and a direct
// (redirect-free) download URL so Wings can fetch the jar without following redirects.
export async function getLatestVersion(owner: string, slug: string): Promise<ResolvedVersion | null> {
    const res = await fetch(`${BASE}/projects/${encodeURIComponent(slug)}/versions?limit=1`, {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        return null;
    }
    const data = await res.json();
    const version = (data.result || [])[0];
    if (!version || !version.downloads) {
        return null;
    }

    const platforms = Object.keys(version.downloads);
    if (platforms.length === 0) {
        return null;
    }
    const platform = platforms.includes('PAPER') ? 'PAPER' : platforms[0];
    const dl = version.downloads[platform] || {};
    const fileInfo = dl.fileInfo || {};
    const filename: string = fileInfo.name || `${slug}.jar`;
    const externalUrl: string | null = dl.externalUrl || null;

    // Hangar-hosted files live at a predictable CDN path (this is exactly what /download 301s to).
    const directUrl = externalUrl
        ? null
        : `${CDN}/plugins/${owner}/${slug}/versions/${encodeURIComponent(version.name)}/${platform}/${filename}`;

    return { name: version.name, platform, filename, directUrl, externalUrl };
}
