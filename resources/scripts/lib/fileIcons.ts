import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
    faFileCode,
    faFileAlt,
    faFileArchive,
    faFileImage,
    faFileImport,
    faFileAudio,
    faFileVideo,
    faFilePdf,
    faFileCsv,
    faFolder,
    faCog,
    faDatabase,
    faTerminal,
    faCoffee,
    faLock,
    faKey,
    faBook,
} from '@fortawesome/free-solid-svg-icons';

export interface FileIcon {
    icon: IconDefinition;
    color: string;
}

// Config files get a distinctive "gear" icon so they read as settings you can open & edit.
const CONFIG: FileIcon = { icon: faCog, color: 'text-emerald-400' };
const CODE = (color: string): FileIcon => ({ icon: faFileCode, color });

const BY_EXT: Record<string, FileIcon> = {
    // Config
    yml: CONFIG,
    yaml: CONFIG,
    properties: CONFIG,
    conf: CONFIG,
    config: CONFIG,
    cfg: CONFIG,
    ini: { icon: faCog, color: 'text-neutral-300' },
    toml: { icon: faCog, color: 'text-orange-400' },
    env: { icon: faKey, color: 'text-yellow-300' },
    lock: { icon: faLock, color: 'text-neutral-400' },
    // Code
    js: CODE('text-yellow-400'),
    mjs: CODE('text-yellow-400'),
    cjs: CODE('text-yellow-400'),
    ts: CODE('text-blue-400'),
    tsx: CODE('text-blue-400'),
    jsx: CODE('text-cyan-400'),
    json: CODE('text-amber-400'),
    html: CODE('text-orange-400'),
    htm: CODE('text-orange-400'),
    css: CODE('text-sky-400'),
    scss: CODE('text-pink-400'),
    xml: CODE('text-lime-400'),
    php: CODE('text-indigo-400'),
    py: CODE('text-green-400'),
    rb: CODE('text-red-400'),
    go: CODE('text-cyan-300'),
    rs: CODE('text-orange-300'),
    lua: CODE('text-blue-300'),
    c: CODE('text-blue-300'),
    cpp: CODE('text-blue-300'),
    h: CODE('text-blue-300'),
    vue: CODE('text-emerald-400'),
    // Java / Minecraft
    jar: { icon: faCoffee, color: 'text-orange-300' },
    java: { icon: faCoffee, color: 'text-orange-300' },
    class: { icon: faCoffee, color: 'text-orange-200' },
    mcmeta: CODE('text-emerald-300'),
    // Shell
    sh: { icon: faTerminal, color: 'text-green-400' },
    bash: { icon: faTerminal, color: 'text-green-400' },
    // Docs / text
    md: { icon: faBook, color: 'text-sky-300' },
    txt: { icon: faFileAlt, color: 'text-neutral-300' },
    log: { icon: faFileAlt, color: 'text-neutral-500' },
    csv: { icon: faFileCsv, color: 'text-green-400' },
    pdf: { icon: faFilePdf, color: 'text-red-500' },
    // Data
    sql: { icon: faDatabase, color: 'text-indigo-300' },
    db: { icon: faDatabase, color: 'text-indigo-300' },
    sqlite: { icon: faDatabase, color: 'text-indigo-300' },
    // Images
    png: { icon: faFileImage, color: 'text-pink-400' },
    jpg: { icon: faFileImage, color: 'text-pink-400' },
    jpeg: { icon: faFileImage, color: 'text-pink-400' },
    gif: { icon: faFileImage, color: 'text-pink-400' },
    webp: { icon: faFileImage, color: 'text-pink-400' },
    svg: { icon: faFileImage, color: 'text-pink-300' },
    ico: { icon: faFileImage, color: 'text-pink-300' },
    // Audio / video
    mp3: { icon: faFileAudio, color: 'text-purple-300' },
    wav: { icon: faFileAudio, color: 'text-purple-300' },
    ogg: { icon: faFileAudio, color: 'text-purple-300' },
    mp4: { icon: faFileVideo, color: 'text-fuchsia-300' },
    mov: { icon: faFileVideo, color: 'text-fuchsia-300' },
    // Archives (fallback also handled by isArchive)
    zip: { icon: faFileArchive, color: 'text-yellow-500' },
    tar: { icon: faFileArchive, color: 'text-yellow-500' },
    gz: { icon: faFileArchive, color: 'text-yellow-500' },
    rar: { icon: faFileArchive, color: 'text-yellow-500' },
};

// A few well-known filenames without a useful extension.
const BY_NAME: Record<string, FileIcon> = {
    dockerfile: CODE('text-sky-400'),
    '.gitignore': { icon: faCog, color: 'text-neutral-400' },
    '.env': { icon: faKey, color: 'text-yellow-300' },
    'server.properties': CONFIG,
    'eula.txt': CONFIG,
};

export function getFileIcon(opts: {
    name: string;
    isFile: boolean;
    isSymlink?: boolean;
    isArchive?: boolean;
}): FileIcon {
    if (!opts.isFile) return { icon: faFolder, color: 'text-primary-400' };
    if (opts.isSymlink) return { icon: faFileImport, color: 'text-cyan-300' };

    const lower = opts.name.toLowerCase();
    if (BY_NAME[lower]) return BY_NAME[lower];

    if (opts.isArchive) return { icon: faFileArchive, color: 'text-yellow-500' };

    const dot = lower.lastIndexOf('.');
    const ext = dot > -1 ? lower.substring(dot + 1) : '';
    return BY_EXT[ext] || { icon: faFileAlt, color: 'text-neutral-400' };
}
