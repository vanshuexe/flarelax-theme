// Lightweight client for the MCJars API (https://versions.mcjars.app) — a unified index of
// Minecraft server software (Paper, Purpur, Fabric, Forge, NeoForge, Vanilla, …). Public and
// CORS-enabled, so it is called directly from the browser.

const BASE = 'https://versions.mcjars.app';

export interface McType {
    key: string; // e.g. "PAPER"
    name: string;
    icon: string;
    color: string;
    homepage: string;
    description: string;
    deprecated: boolean;
    experimental: boolean;
    builds: number;
}

export interface McVersion {
    version: string; // e.g. "1.21.4"
    channel: 'RELEASE' | 'SNAPSHOT';
    java: number;
    builds: number;
    latestBuildId: number;
}

export interface InstallStep {
    type: 'download' | 'unzip' | 'remove';
    url?: string;
    file?: string;
    location?: string;
}

export interface McBuild {
    installation: InstallStep[][];
    java: number;
}

export async function getTypes(): Promise<McType[]> {
    const res = await fetch(`${BASE}/api/v1/types`, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
        throw new Error(`Failed to load software list (${res.status})`);
    }
    const data = await res.json();
    return Object.entries(data.types || {}).map(([key, t]: [string, any]) => ({
        key,
        name: t.name,
        icon: t.icon,
        color: t.color,
        homepage: t.homepage,
        description: t.description,
        deprecated: !!t.deprecated,
        experimental: !!t.experimental,
        builds: t.builds ?? 0,
    }));
}

export async function getVersions(type: string): Promise<McVersion[]> {
    const res = await fetch(
        `${BASE}/api/v2/builds/${type.toUpperCase()}?fields=id,type,versionId,buildNumber`,
        { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) {
        throw new Error(`Failed to load versions (${res.status})`);
    }
    const data = await res.json();
    return Object.entries(data.builds || {})
        .map(([version, v]: [string, any]) => ({
            version,
            channel: v.type === 'SNAPSHOT' ? 'SNAPSHOT' : 'RELEASE',
            java: v.java ?? 21,
            builds: v.builds ?? 1,
            latestBuildId: v.latest?.id,
        }))
        .filter((v) => !!v.latestBuildId)
        .reverse() as McVersion[]; // newest first
}

export async function getBuild(buildId: number): Promise<McBuild> {
    const res = await fetch(`${BASE}/api/v2/build?fields=id,type,versionId,buildNumber,installation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: buildId }),
    });
    if (!res.ok) {
        throw new Error(`Failed to resolve build (${res.status})`);
    }
    const data = await res.json();
    return {
        installation: data.build?.installation || [],
        java: data.version?.java ?? 21,
    };
}
