import React, { useEffect, useMemo, useState } from 'react';
import { Server } from '@/api/server/getServer';
import getServers from '@/api/getServers';
import getServerResourceUsage, { ServerPowerState } from '@/api/server/getServerResourceUsage';
import ServerCard from '@/components/dashboard/ServerCard';
import QuickLinks from '@/components/dashboard/QuickLinks';
import Hero from '@/components/dashboard/Hero';
import MaintenanceCountdown from '@/components/dashboard/MaintenanceCountdown';
import Spinner from '@/components/elements/Spinner';
import PageContentBlock from '@/components/elements/PageContentBlock';
import useFlash from '@/plugins/useFlash';
import { useStoreState } from 'easy-peasy';
import { usePersistedState } from '@/plugins/usePersistedState';
import Switch from '@/components/elements/Switch';
import { ip } from '@/lib/formatters';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import useSWR from 'swr';
import { PaginatedResult } from '@/api/http';
import Pagination from '@/components/elements/Pagination';
import { useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBan, faLayerGroup, faPlay, faSearch, faServer, faStop, faTimes } from '@fortawesome/free-solid-svg-icons';

const PER_PAGE = 14;

type StatusFilter = 'all' | 'active' | 'stopped' | 'suspended';
type KnownState = ServerPowerState | 'suspended' | 'unknown';

const STATUS_TABS: { value: StatusFilter; label: string; icon: typeof faServer }[] = [
    { value: 'all', label: 'All', icon: faLayerGroup },
    { value: 'active', label: 'Online', icon: faPlay },
    { value: 'stopped', label: 'Offline', icon: faStop },
    { value: 'suspended', label: 'Suspended', icon: faBan },
];

type Tone = 'primary' | 'online' | 'offline' | 'alert';

const TONES: Record<Tone, { color: string; bg: string }> = {
    primary: { color: 'rgb(var(--primary-400))', bg: 'rgb(var(--primary-500) / 0.12)' },
    online: { color: '#4ade80', bg: 'rgba(34, 197, 94, 0.12)' },
    offline: { color: '#94a3b8', bg: 'rgba(100, 116, 139, 0.14)' },
    alert: { color: '#f87171', bg: 'rgba(239, 68, 68, 0.12)' },
};

const Greeting = styled.div`
    ${tw`mb-6`};
`;

const StatCard = styled.div<{ $tone: Tone }>`
    ${tw`relative flex items-center gap-4 p-4 rounded-2xl border border-neutral-800 bg-neutral-900 overflow-hidden`};

    &::before {
        content: '';
        ${tw`absolute left-0 top-0 bottom-0 w-0.5`};
        background: ${(props) => TONES[props.$tone].color};
    }
`;

const StatIcon = styled.div<{ $tone: Tone }>`
    ${tw`flex items-center justify-center w-10 h-10 rounded-xl flex-shrink-0 text-lg`};
    color: ${(props) => TONES[props.$tone].color};
    background: ${(props) => TONES[props.$tone].bg};
`;

const SearchBox = styled.div`
    ${tw`relative flex items-center flex-1 min-w-[12rem] max-w-sm`};

    & > svg {
        ${tw`absolute left-3 text-neutral-500 text-sm pointer-events-none`};
    }
`;

const SearchInput = styled.input`
    ${tw`w-full h-10 pl-9 pr-9 rounded-xl border border-neutral-800 bg-neutral-900 text-sm text-neutral-100 placeholder-neutral-600 outline-none transition-colors duration-150`};

    &:focus {
        ${tw`border-primary-500`};
    }
`;

const ClearSearch = styled.button`
    ${tw`absolute right-2 text-neutral-500 hover:text-neutral-200 transition-colors`};
`;

const TabGroup = styled.div`
    ${tw`inline-flex items-center gap-1 p-1 rounded-xl border border-neutral-800 bg-neutral-900`};
`;

const TabButton = styled.button<{ $active: boolean }>`
    ${tw`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors duration-150`};
    ${(props) =>
        props.$active
            ? tw`bg-primary-600 text-white shadow-glow`
            : tw`text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800`};

    & > span {
        ${tw`text-2xs opacity-75`};
    }
`;

const NodeChip = styled.button<{ $active: boolean }>`
    ${tw`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer`};
    ${(props) =>
        props.$active
            ? tw`border-primary-500 bg-primary-600/20 text-primary-300`
            : tw`border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-600 hover:text-neutral-100`};

    & > span {
        ${tw`ml-2 text-2xs opacity-70`};
    }
`;

const EmptyState = styled.div`
    ${tw`flex flex-col items-center justify-center py-16 rounded-2xl border border-dashed border-neutral-800 bg-neutral-900/50 text-center`};

    & > .empty-icon {
        ${tw`flex items-center justify-center w-14 h-14 rounded-2xl mb-4 text-2xl`};
        color: rgb(var(--primary-400));
        background: rgb(var(--primary-500) / 0.12);
    }
`;

// The client API pages the list on the server, which would make a per-node filter only see one page.
// Admins therefore load the whole list once (up to 100 servers per request) and filter and
// page it here. Everyone else keeps the normal server-side paging below.
const loadEveryServer = async (type?: string): Promise<Server[]> => {
    const everything: Server[] = [];
    let current = 1;

    for (;;) {
        const result = await getServers({ page: current, perPage: 100, type });
        everything.push(...result.items);
        if (current >= result.pagination.totalPages) break;
        current++;
    }

    return everything;
};

// Live power state of the servers shown, asked from the nodes a few at a time. Servers the cards
// skip (suspended, node in maintenance, installing...) aren't asked.
const loadStates = async (servers: Server[]): Promise<Record<string, KnownState>> => {
    const states: Record<string, KnownState> = {};
    const queue = servers.filter(
        (server) =>
            server.status !== 'suspended' &&
            server.status !== 'installing' &&
            server.status !== 'restoring_backup' &&
            !server.isNodeUnderMaintenance &&
            !server.isTransferring
    );

    let next = 0;
    const worker = async () => {
        while (next < queue.length) {
            const server = queue[next++];
            try {
                const stats = await getServerResourceUsage(server.uuid);
                states[server.uuid] = stats.isSuspended ? 'suspended' : stats.status;
            } catch (error) {
                states[server.uuid] = 'unknown';
            }
        }
    };
    await Promise.all(Array.from({ length: 6 }, worker));

    return states;
};

// Same wording as the badge on each card: Online/Starting = active, Offline/Stopping = stopped.
// Servers in maintenance, installing, transferring or unreachable only show under "All servers".
const categoryOf = (server: Server, states?: Record<string, KnownState>): Exclude<StatusFilter, 'all'> | null => {
    if (server.status === 'suspended') return 'suspended';

    const state = states ? states[server.uuid] : undefined;
    if (!state) return null;
    if (state === 'suspended') return 'suspended';
    if (state === 'running' || state === 'starting') return 'active';
    if (state === 'offline' || state === 'stopping') return 'stopped';

    return null;
};

const sortServers = (items: Server[], sort?: string): Server[] => {
    if (!sort || sort === 'default') return items;

    const copy = [...items];
    if (sort === 'name') {
        copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'node') {
        copy.sort((a, b) => (a.node || '').localeCompare(b.node || '') || a.name.localeCompare(b.name));
    }

    return copy;
};

export default () => {
    const { search } = useLocation();
    const defaultPage = Number(new URLSearchParams(search).get('page') || '1');

    const [page, setPage] = useState(!isNaN(defaultPage) && defaultPage > 0 ? defaultPage : 1);
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const uuid = useStoreState((state) => state.user.data!.uuid);
    const username = useStoreState((state) => state.user.data!.username);
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const features = useStoreState((state) => state.settings.data?.appearance?.features);
    const [showOnlyAdmin, setShowOnlyAdmin] = usePersistedState(`${uuid}:show_all_servers`, false);
    const [query, setQuery] = useState('');

    const nodeStorageKey = `${uuid}:server_node_filter`;
    const [node, setNode] = useState<string>(() => {
        try {
            return localStorage.getItem(nodeStorageKey) || '';
        } catch (e) {
            return '';
        }
    });
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

    const today = useMemo(
        () =>
            new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }),
        []
    );

    useEffect(() => {
        try {
            localStorage.setItem(nodeStorageKey, node);
        } catch (e) {
            // The filter just isn't remembered between visits.
        }
    }, [nodeStorageKey, node]);

    // Everyone except admins: the original behaviour, one page at a time from the API.
    const { data: ownServers, error: ownError } = useSWR<PaginatedResult<Server>>(
        rootAdmin ? null : ['/api/client/servers', false, page],
        () => getServers({ page, perPage: PER_PAGE })
    );

    // Admins: the full list, filtered by node and status and paged in the browser.
    const { data: everyServer, error: adminError } = useSWR<Server[]>(
        rootAdmin ? ['/api/client/servers/all', !!showOnlyAdmin] : null,
        () => loadEveryServer(showOnlyAdmin ? 'admin' : undefined)
    );

    const nodes = useMemo(() => {
        const counts: Record<string, number> = {};
        (everyServer || []).forEach((server) => {
            counts[server.node] = (counts[server.node] || 0) + 1;
        });

        return Object.keys(counts)
            .sort((a, b) => a.localeCompare(b))
            .map((name) => ({ name, count: counts[name] }));
    }, [everyServer]);

    // A remembered node that no longer has any servers falls back to "All nodes".
    const activeNode = nodes.some((entry) => entry.name === node) ? node : '';

    const nodeServers = useMemo(
        () => (everyServer || []).filter((server) => !activeNode || server.node === activeNode),
        [everyServer, activeNode]
    );

    // Live states are fetched for the servers that are actually on screen, so the summary and
    // the filter tabs have real numbers without guessing.
    const stateServers = useMemo(
        () => (rootAdmin ? nodeServers : ownServers?.items || []),
        [rootAdmin, nodeServers, ownServers]
    );
    const { data: states } = useSWR<Record<string, KnownState>>(
        stateServers.length
            ? ['/api/client/servers/states', rootAdmin, !!showOnlyAdmin, activeNode, page, stateServers.length]
            : null,
        () => loadStates(stateServers),
        { refreshInterval: 60000, revalidateOnFocus: false }
    );

    const summary = useMemo(() => {
        const list = rootAdmin ? everyServer || [] : ownServers?.items || [];
        const total = rootAdmin ? everyServer?.length || 0 : ownServers?.pagination.total || 0;
        const counts = { total, online: 0, offline: 0, suspended: 0 };

        list.forEach((server) => {
            if (server.status === 'suspended') {
                counts.suspended++;
                return;
            }

            const state = states?.[server.uuid];
            if (state === 'running' || state === 'starting') counts.online++;
            else counts.offline++;
        });

        return counts;
    }, [rootAdmin, everyServer, ownServers, states]);

    const statusCounts = useMemo(() => {
        const counts: Record<StatusFilter, number> = { all: nodeServers.length, active: 0, stopped: 0, suspended: 0 };
        nodeServers.forEach((server) => {
            const category = categoryOf(server, states);
            if (category) counts[category]++;
        });

        return counts;
    }, [nodeServers, states]);

    const matchesQuery = (server: Server) => {
        const term = query.trim().toLowerCase();
        if (!term) return true;

        const allocation = server.allocations.find((item) => item.isDefault);
        const address = allocation ? `${allocation.alias || ip(allocation.ip)}:${allocation.port}` : '';

        return [server.name, server.node, address, server.description || ''].some((value) =>
            value.toLowerCase().includes(term)
        );
    };

    const adminServers: PaginatedResult<Server> | undefined = useMemo(() => {
        if (!everyServer) return undefined;

        const matching =
            statusFilter === 'all' ? nodeServers : nodeServers.filter((s) => categoryOf(s, states) === statusFilter);
        const items = matching.filter(matchesQuery).slice((page - 1) * PER_PAGE, page * PER_PAGE);

        return {
            items,
            pagination: {
                total: matching.length,
                count: items.length,
                perPage: PER_PAGE,
                currentPage: page,
                totalPages: Math.max(1, Math.ceil(matching.length / PER_PAGE)),
            },
        };
    }, [everyServer, nodeServers, statusFilter, states, page, query]);

    const ownFilteredServers: PaginatedResult<Server> | undefined = useMemo(() => {
        if (!ownServers) return undefined;

        const items = ownServers.items.filter(matchesQuery);
        return { items, pagination: { ...ownServers.pagination, count: items.length } };
    }, [ownServers, query]);

    const servers = rootAdmin ? adminServers : ownFilteredServers;
    const error = rootAdmin ? adminError : ownError;

    useEffect(() => {
        setPage(1);
    }, [showOnlyAdmin, activeNode, statusFilter, query]);

    useEffect(() => {
        if (!servers) return;
        if (servers.pagination.currentPage > 1 && !servers.items.length) {
            setPage(1);
        }
    }, [servers?.pagination.currentPage]);

    useEffect(() => {
        // Don't use react-router to handle changing this part of the URL, otherwise it
        // triggers a needless re-render. We just want to track this in the URL incase the
        // user refreshes the page.
        window.history.replaceState(null, document.title, `/${page <= 1 ? '' : `?page=${page}`}`);
    }, [page]);

    useEffect(() => {
        if (error) clearAndAddHttpError({ key: 'dashboard', error });
        if (!error) clearFlashes('dashboard');
    }, [error]);

    return (
        <PageContentBlock title={'Dashboard'} showFlashKey={'dashboard'}>
            <Greeting>
                <h2 css={tw`text-2xl sm:text-3xl font-bold text-white tracking-tight`}>
                    Welcome back, <span css={tw`text-primary-400`}>{username}</span>
                </h2>
                <p css={tw`mt-1 text-sm text-neutral-500`}>{today} &middot; Here is an overview of your servers.</p>
            </Greeting>

            <div css={tw`grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-6`}>
                <StatCard $tone={'primary'}>
                    <StatIcon $tone={'primary'}>
                        <FontAwesomeIcon icon={faServer} />
                    </StatIcon>
                    <div css={tw`min-w-0`}>
                        <p css={tw`text-2xl font-bold text-white leading-none`}>{summary.total}</p>
                        <p css={tw`text-xs text-neutral-500 mt-1`}>Total servers</p>
                    </div>
                </StatCard>
                <StatCard $tone={'online'}>
                    <StatIcon $tone={'online'}>
                        <FontAwesomeIcon icon={faPlay} />
                    </StatIcon>
                    <div css={tw`min-w-0`}>
                        <p css={tw`text-2xl font-bold text-white leading-none`}>{summary.online}</p>
                        <p css={tw`text-xs text-neutral-500 mt-1`}>Online</p>
                    </div>
                </StatCard>
                <StatCard $tone={'offline'}>
                    <StatIcon $tone={'offline'}>
                        <FontAwesomeIcon icon={faStop} />
                    </StatIcon>
                    <div css={tw`min-w-0`}>
                        <p css={tw`text-2xl font-bold text-white leading-none`}>{summary.offline}</p>
                        <p css={tw`text-xs text-neutral-500 mt-1`}>Offline</p>
                    </div>
                </StatCard>
                <StatCard $tone={'alert'}>
                    <StatIcon $tone={'alert'}>
                        <FontAwesomeIcon icon={faBan} />
                    </StatIcon>
                    <div css={tw`min-w-0`}>
                        <p css={tw`text-2xl font-bold text-white leading-none`}>{summary.suspended}</p>
                        <p css={tw`text-xs text-neutral-500 mt-1`}>Suspended</p>
                    </div>
                </StatCard>
            </div>

            <Hero />
            <MaintenanceCountdown />

            {rootAdmin && (
                <div css={tw`mb-3 flex justify-end items-center`}>
                    <p css={tw`uppercase text-2xs tracking-wide text-neutral-500 mr-2`}>
                        {showOnlyAdmin ? "Showing others' servers" : 'Showing your servers'}
                    </p>
                    <Switch
                        name={'show_all_servers'}
                        defaultChecked={showOnlyAdmin}
                        onChange={() => setShowOnlyAdmin((s) => !s)}
                    />
                </div>
            )}

            <div css={tw`mb-4 flex flex-wrap items-center gap-3`}>
                <SearchBox>
                    <FontAwesomeIcon icon={faSearch} />
                    <SearchInput
                        type={'search'}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder={'Search servers or IP…'}
                        aria-label={'Search servers'}
                    />
                    {query && (
                        <ClearSearch type={'button'} onClick={() => setQuery('')} aria-label={'Clear search'}>
                            <FontAwesomeIcon icon={faTimes} />
                        </ClearSearch>
                    )}
                </SearchBox>
                {rootAdmin && features?.status_filter !== false && (
                    <TabGroup>
                        {STATUS_TABS.map((tab) => (
                            <TabButton
                                key={tab.value}
                                type={'button'}
                                $active={statusFilter === tab.value}
                                onClick={() => setStatusFilter(tab.value)}
                            >
                                <FontAwesomeIcon icon={tab.icon} css={tw`text-2xs`} />
                                {tab.label}
                                <span>{statusCounts[tab.value]}</span>
                            </TabButton>
                        ))}
                    </TabGroup>
                )}
            </div>

            {rootAdmin && everyServer && features?.node_filter !== false && nodes.length > 1 && (
                <div css={tw`mb-5 flex flex-wrap items-center gap-2`}>
                    <p css={tw`uppercase text-2xs tracking-wide text-neutral-500 mr-1`}>Node</p>
                    <NodeChip type={'button'} $active={activeNode === ''} onClick={() => setNode('')}>
                        All nodes
                        <span>{everyServer.length}</span>
                    </NodeChip>
                    {nodes.map((entry) => (
                        <NodeChip
                            key={entry.name}
                            type={'button'}
                            $active={activeNode === entry.name}
                            onClick={() => setNode(entry.name)}
                        >
                            {entry.name}
                            <span>{entry.count}</span>
                        </NodeChip>
                    ))}
                </div>
            )}

            {!servers ? (
                <Spinner centered size={'large'} />
            ) : (
                <Pagination data={servers} onPageSelect={setPage}>
                    {({ items }) => {
                        const sorted = sortServers(items, features?.server_sort);

                        return sorted.length > 0 ? (
                            <div css={tw`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`}>
                                {sorted.map((server) => (
                                    <ServerCard key={server.uuid} server={server} />
                                ))}
                            </div>
                        ) : (
                            <EmptyState>
                                <span className={'empty-icon'}>
                                    <FontAwesomeIcon icon={query || statusFilter !== 'all' ? faSearch : faServer} />
                                </span>
                                <p css={tw`text-sm font-medium text-neutral-200`}>
                                    {query || statusFilter !== 'all'
                                        ? 'No servers match your filters'
                                        : 'No servers yet'}
                                </p>
                                <p css={tw`mt-1 text-xs text-neutral-500`}>
                                    {query || statusFilter !== 'all'
                                        ? 'Try a different name, address or status.'
                                        : showOnlyAdmin
                                        ? 'There are no other servers to display.'
                                        : 'There are no servers associated with your account.'}
                                </p>
                            </EmptyState>
                        );
                    }}
                </Pagination>
            )}

            <div css={tw`mt-6`}>
                <QuickLinks />
            </div>
        </PageContentBlock>
    );
};
