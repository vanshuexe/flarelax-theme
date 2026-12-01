import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import useSWR from 'swr';
import { PaginatedResult } from '@/api/http';
import Pagination from '@/components/elements/Pagination';
import { useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons';

const PER_PAGE = 14;

type StatusFilter = 'all' | 'active' | 'stopped' | 'suspended';
type KnownState = ServerPowerState | 'suspended' | 'unknown';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All servers' },
    { value: 'active', label: 'Active' },
    { value: 'stopped', label: 'Stopped' },
    { value: 'suspended', label: 'Suspended' },
];

// Node filter buttons, shown to admins only.
const NodeChip = styled.button<{ $active: boolean }>`
    ${tw`inline-flex items-center px-3 py-1 rounded text-xs font-medium border transition-colors duration-150 cursor-pointer`};
    ${(props) =>
        props.$active
            ? tw`bg-primary-600 border-primary-500 text-white`
            : tw`bg-neutral-800 border-neutral-700 text-neutral-200 hover:border-primary-500`};

    & > span {
        ${tw`ml-2 text-2xs opacity-75`};
    }
`;

const DropdownButton = styled.button`
    ${tw`inline-flex items-center px-3 py-1 rounded text-xs font-medium border border-neutral-700 bg-neutral-800 text-neutral-200 transition-colors duration-150 cursor-pointer hover:border-primary-500`};
`;

const DropdownItem = styled.button<{ $active: boolean }>`
    ${tw`w-full flex items-center justify-between px-3 py-2 text-xs text-left cursor-pointer transition-colors duration-150`};
    ${(props) => (props.$active ? tw`bg-neutral-700 text-white` : tw`text-neutral-200 hover:bg-neutral-700`)};
`;

// A small custom dropdown (not the browser's native select) so it matches the theme.
const StatusDropdown = ({
    value,
    counts,
    countsReady,
    onChange,
    onOpen,
}: {
    value: StatusFilter;
    counts: Record<StatusFilter, number>;
    countsReady: boolean;
    onChange: (value: StatusFilter) => void;
    onOpen: () => void;
}) => {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const close = (event: MouseEvent) => {
            if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', escape);

        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', escape);
        };
    }, [open]);

    const current = STATUS_OPTIONS.find((option) => option.value === value) || STATUS_OPTIONS[0];

    // "All" and "Suspended" are known from the server list. "Active" and "Stopped" need each
    // server's live state, which is only fetched once this menu is opened.
    const countText = (option: StatusFilter) =>
        option === 'all' || option === 'suspended' || countsReady ? String(counts[option]) : '…';

    return (
        <div ref={box} css={tw`relative`}>
            <DropdownButton
                type={'button'}
                aria-haspopup={'listbox'}
                aria-expanded={open}
                onClick={() => {
                    if (!open) onOpen();
                    setOpen((state) => !state);
                }}
            >
                <span css={tw`text-neutral-400 mr-2 uppercase`}>Status</span>
                {current.label}
                <FontAwesomeIcon icon={faChevronDown} css={tw`ml-2 text-2xs`} />
            </DropdownButton>
            {open && (
                <div
                    role={'listbox'}
                    css={tw`absolute right-0 mt-1 w-52 z-30 rounded border border-neutral-700 bg-neutral-800 shadow-lg overflow-hidden`}
                >
                    {STATUS_OPTIONS.map((option) => (
                        <DropdownItem
                            key={option.value}
                            type={'button'}
                            role={'option'}
                            aria-selected={value === option.value}
                            $active={value === option.value}
                            onClick={() => {
                                onChange(option.value);
                                setOpen(false);
                            }}
                        >
                            <span>
                                {value === option.value && <FontAwesomeIcon icon={faCheck} css={tw`mr-2 text-2xs`} />}
                                {option.label}
                            </span>
                            <span css={tw`text-2xs opacity-75`}>{countText(option.value)}</span>
                        </DropdownItem>
                    ))}
                </div>
            )}
        </div>
    );
};

// The API pages the list on the server, which would make a per-node filter only see one page.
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

// Live power state of every server, asked from the nodes a few at a time. Servers that the
// cards themselves skip (suspended, node in maintenance, installing...) are not asked.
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
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const features = useStoreState((state) => state.settings.data?.appearance?.features);
    const [showOnlyAdmin, setShowOnlyAdmin] = usePersistedState(`${uuid}:show_all_servers`, false);

    const nodeStorageKey = `${uuid}:server_node_filter`;
    const [node, setNode] = useState<string>(() => {
        try {
            return localStorage.getItem(nodeStorageKey) || '';
        } catch (e) {
            return '';
        }
    });
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [statesWanted, setStatesWanted] = useState(false);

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

    // Live states are only fetched once the status menu has been opened (or a live filter is on).
    const needStates = !!everyServer && (statesWanted || statusFilter === 'active' || statusFilter === 'stopped');
    const { data: states } = useSWR<Record<string, KnownState>>(
        needStates ? ['/api/client/servers/states', !!showOnlyAdmin] : null,
        () => loadStates(everyServer!),
        { refreshInterval: 60000, revalidateOnFocus: false }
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

    const statusCounts = useMemo(() => {
        const counts: Record<StatusFilter, number> = { all: nodeServers.length, active: 0, stopped: 0, suspended: 0 };
        nodeServers.forEach((server) => {
            const category = categoryOf(server, states);
            if (category) counts[category]++;
        });

        return counts;
    }, [nodeServers, states]);

    const adminServers: PaginatedResult<Server> | undefined = useMemo(() => {
        if (!everyServer) return undefined;

        const matching =
            statusFilter === 'all' ? nodeServers : nodeServers.filter((s) => categoryOf(s, states) === statusFilter);
        const items = matching.slice((page - 1) * PER_PAGE, page * PER_PAGE);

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
    }, [everyServer, nodeServers, statusFilter, states, page]);

    // "Active" and "Stopped" can't be answered until the live states have arrived.
    const waitingForStates = rootAdmin && (statusFilter === 'active' || statusFilter === 'stopped') && !states;

    const servers = rootAdmin ? adminServers : ownServers;
    const error = rootAdmin ? adminError : ownError;

    useEffect(() => {
        setPage(1);
    }, [showOnlyAdmin, activeNode, statusFilter]);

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
            <Hero />
            <MaintenanceCountdown />
            <QuickLinks />
            {rootAdmin && (
                <div css={tw`mb-2 flex justify-end items-center`}>
                    <p css={tw`uppercase text-xs text-neutral-400 mr-2`}>
                        {showOnlyAdmin ? "Showing others' servers" : 'Showing your servers'}
                    </p>
                    <Switch
                        name={'show_all_servers'}
                        defaultChecked={showOnlyAdmin}
                        onChange={() => setShowOnlyAdmin((s) => !s)}
                    />
                </div>
            )}
            {rootAdmin && everyServer && (
                <div css={tw`mb-4 flex flex-wrap items-center gap-2`}>
                    {features?.node_filter !== false && nodes.length > 1 && (
                        <>
                            <p css={tw`uppercase text-xs text-neutral-400 mr-1`}>Node</p>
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
                        </>
                    )}
                    {features?.status_filter !== false && (
                        <div css={tw`ml-auto`}>
                            <StatusDropdown
                                value={statusFilter}
                                counts={statusCounts}
                                countsReady={!!states}
                                onChange={setStatusFilter}
                                onOpen={() => setStatesWanted(true)}
                            />
                        </div>
                    )}
                </div>
            )}
            {!servers || waitingForStates ? (
                <Spinner centered size={'large'} />
            ) : (
                <Pagination data={servers} onPageSelect={setPage}>
                    {({ items }) => {
                        const sorted = sortServers(items, features?.server_sort);

                        return sorted.length > 0 ? (
                            <div css={tw`grid grid-cols-1 md:grid-cols-2 gap-4`}>
                                {sorted.map((server) => (
                                    <ServerCard key={server.uuid} server={server} />
                                ))}
                            </div>
                        ) : (
                            <p css={tw`text-center text-sm text-neutral-400`}>
                                {rootAdmin && statusFilter !== 'all'
                                    ? 'No servers match this filter.'
                                    : showOnlyAdmin
                                    ? 'There are no other servers to display.'
                                    : 'There are no servers associated with your account.'}
                            </p>
                        );
                    }}
                </Pagination>
            )}
        </PageContentBlock>
    );
};
