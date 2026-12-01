import React, { useEffect, useState } from 'react';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import FlashMessageRender from '@/components/FlashMessageRender';
import Spinner from '@/components/elements/Spinner';
import { ServerContext } from '@/state/server';
import useFlash from '@/plugins/useFlash';
import { searchPlugins, getLatestVersion, HangarPlugin } from '@/api/external/hangar';
import createDirectory from '@/api/server/files/createDirectory';
import loadDirectory from '@/api/server/files/loadDirectory';
import pullFile from '@/api/server/files/pullFile';
import PluginCard from '@/components/server/plugins/PluginCard';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import tw from 'twin.macro';

const PAGE_SIZE = 12;
const FLASH_KEY = 'plugins';

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [query, setQuery] = useState('');
    const [debounced, setDebounced] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [plugins, setPlugins] = useState<HangarPlugin[]>([]);
    const [total, setTotal] = useState(0);
    // Normalised filenames already present in /plugins, and a global lock so only one install
    // runs at a time (concurrent pulls make Wings 500 and trip the API rate-limiter).
    const [installedNorm, setInstalledNorm] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        loadDirectory(uuid, '/plugins')
            .then((files) => setInstalledNorm(files.filter((f) => f.isFile).map((f) => norm(f.name))))
            .catch(() => undefined);
    }, [uuid]);

    const isInstalled = (p: HangarPlugin) => {
        const slug = norm(p.slug);
        const name = norm(p.name);
        return installedNorm.some((f) => (slug.length >= 3 && f.includes(slug)) || (name.length >= 3 && f.includes(name)));
    };

    // Debounce the search input and reset to page 1 when it changes.
    useEffect(() => {
        const t = setTimeout(() => {
            setDebounced(query);
            setPage(1);
        }, 400);
        return () => clearTimeout(t);
    }, [query]);

    useEffect(() => {
        let active = true;
        setLoading(true);
        searchPlugins(debounced, page, PAGE_SIZE)
            .then((res) => {
                if (!active) return;
                setPlugins(res.items);
                setTotal(res.total);
            })
            .catch(() => {
                if (!active) return;
                clearFlashes(FLASH_KEY);
                addFlash({
                    key: FLASH_KEY,
                    type: 'error',
                    title: 'Plugins',
                    message: 'Could not reach the plugin repository. Please try again in a moment.',
                });
                setPlugins([]);
                setTotal(0);
            })
            .then(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [debounced, page]);

    const install = async (plugin: HangarPlugin) => {
        setBusy(true);
        try {
            await runInstall(plugin);
        } finally {
            setBusy(false);
        }
    };

    const runInstall = async (plugin: HangarPlugin) => {
        clearFlashes(FLASH_KEY);
        const version = await getLatestVersion(plugin.owner, plugin.slug);
        if (!version) {
            addFlash({
                key: FLASH_KEY,
                type: 'error',
                title: 'Plugins',
                message: `No downloadable file was found for ${plugin.name}.`,
            });
            throw new Error('no version');
        }
        const url = version.directUrl || version.externalUrl;
        if (!url) {
            addFlash({
                key: FLASH_KEY,
                type: 'error',
                title: 'Plugins',
                message: `${plugin.name} could not be resolved to a direct download.`,
            });
            throw new Error('no url');
        }
        // Ensure the plugins/ directory exists (ignored if it already does).
        await createDirectory(uuid, '/', 'plugins').catch(() => undefined);
        try {
            // Foreground pull with an explicit filename → Wings fetches synchronously and any
            // failure surfaces here rather than failing silently in the background.
            await pullFile(uuid, url, {
                directory: '/plugins',
                filename: version.filename,
                useHeader: false,
                foreground: true,
            });
        } catch (error: any) {
            const status = error?.response?.status;
            addFlash({
                key: FLASH_KEY,
                type: 'error',
                title: 'Plugins',
                message:
                    status === 429
                        ? 'You are installing too quickly — please wait a few seconds between installs.'
                        : `Could not install ${plugin.name} right now. The server may be busy — wait a moment and try again.`,
            });
            throw error;
        }
        setInstalledNorm((prev) => [...prev, norm(version.filename)]);
        addFlash({
            key: FLASH_KEY,
            type: 'success',
            title: 'Plugins',
            message: `${plugin.name} (${version.name}) installed to /plugins as ${version.filename}. Restart the server to load it.`,
        });
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <ServerContentBlock title={'Plugins'}>
            <FlashMessageRender byKey={FLASH_KEY} css={tw`mb-4`} />

            <div
                css={tw`flex flex-col sm:flex-row sm:items-center gap-4 p-5 rounded-xl bg-neutral-800 border border-neutral-700 mb-4`}
            >
                <div css={tw`min-w-0 flex-1`}>
                    <p css={tw`text-lg font-semibold text-white`}>Plugin Installer</p>
                    <p css={tw`text-sm text-neutral-400 mt-0.5`}>
                        Browse and install plugins from PaperMC Hangar straight into your server.
                    </p>
                </div>
                <div css={tw`flex items-center w-full sm:w-72 bg-neutral-900 border border-neutral-700 rounded-lg px-3`}>
                    <FontAwesomeIcon icon={faSearch} css={tw`text-neutral-500 text-sm mr-2 flex-shrink-0`} />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.currentTarget.value)}
                        placeholder={'Search plugins…'}
                        css={tw`flex-1 min-w-0 bg-transparent py-2 text-sm text-neutral-100 focus:outline-none`}
                    />
                </div>
            </div>

            {loading ? (
                <Spinner size={'large'} centered />
            ) : plugins.length === 0 ? (
                <p css={tw`text-center text-sm text-neutral-400 py-10`}>
                    No plugins found{debounced ? ` for “${debounced}”` : ''}.
                </p>
            ) : (
                <>
                    <div css={tw`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4`}>
                        {plugins.map((p) => (
                            <PluginCard
                                key={`${p.owner}/${p.slug}`}
                                plugin={p}
                                onInstall={install}
                                busy={busy}
                                installed={isInstalled(p)}
                            />
                        ))}
                    </div>
                    {totalPages > 1 && (
                        <div css={tw`flex items-center justify-center gap-4 mt-6`}>
                            <button
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                css={tw`px-4 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm hover:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed`}
                            >
                                Prev
                            </button>
                            <span css={tw`text-sm text-neutral-400`}>
                                Page {page} of {totalPages}
                            </span>
                            <button
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => p + 1)}
                                css={tw`px-4 py-2 rounded-lg bg-neutral-800 border border-neutral-700 text-sm hover:border-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed`}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </ServerContentBlock>
    );
};
