import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faNetworkWired } from '@fortawesome/free-solid-svg-icons';
import { Server } from '@/api/server/getServer';
import getServerResourceUsage, { ServerStats } from '@/api/server/getServerResourceUsage';
import { bytesToString, ip, mbToBytes } from '@/lib/formatters';
import { resolveGameArt } from '@/lib/gameArt';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import tw from 'twin.macro';
import styled from 'styled-components/macro';

type Tone = 'online' | 'pending' | 'offline' | 'alert';

const TONES: Record<Tone, { text: string; bg: string; bar: string }> = {
    online: { text: '#4ade80', bg: 'rgba(34, 197, 94, 0.14)', bar: '#22c55e' },
    pending: { text: '#fbbf24', bg: 'rgba(245, 158, 11, 0.14)', bar: '#f59e0b' },
    offline: { text: '#94a3b8', bg: 'rgba(100, 116, 139, 0.16)', bar: '#64748b' },
    alert: { text: '#f87171', bg: 'rgba(239, 68, 68, 0.14)', bar: '#ef4444' },
};

const Card = styled(Link)`
    ${tw`relative flex flex-col rounded-2xl overflow-hidden border border-neutral-800 bg-neutral-900 no-underline text-neutral-100`};
    transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;

    &:hover {
        ${tw`border-primary-500 shadow-glow`};
        transform: translateY(-3px);
    }
`;

const Banner = styled.div<{ $image: string }>`
    ${tw`relative h-24 flex-shrink-0 overflow-hidden`};
    background: url('${(props) => props.$image}') center / cover no-repeat, rgb(var(--primary-900));

    &::after {
        content: '';
        ${tw`absolute inset-0`};
        background: linear-gradient(180deg, rgba(7, 10, 18, 0.3) 0%, rgba(15, 22, 38, 0.98) 100%);
    }
`;

const IconTile = styled.div`
    ${tw`absolute left-4 bottom-3 z-10 flex items-center justify-center w-11 h-11 rounded-xl border border-white/10 bg-neutral-900/90 text-primary-400 shadow-lg`};
    font-size: 1.1rem;
`;

const StatusBadge = styled.span<{ $tone: Tone }>`
    ${tw`absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-2xs font-semibold`};
    color: ${(props) => TONES[props.$tone].text};
    background: ${(props) => TONES[props.$tone].bg};
    border: 1px solid ${(props) => TONES[props.$tone].text}33;

    &::before {
        content: '';
        ${tw`w-1.5 h-1.5 rounded-full`};
        background: ${(props) => TONES[props.$tone].bar};
    }
`;

const Body = styled.div`
    ${tw`relative z-10 flex flex-1 flex-col p-4 pt-3`};
`;

const Title = styled.p`
    ${tw`text-base font-semibold text-white truncate`};
`;

const Meta = styled.p`
    ${tw`text-2xs text-neutral-500 truncate`};
`;

const Address = styled.div`
    ${tw`mt-3 flex items-center gap-2 px-2.5 py-2 rounded-lg bg-neutral-800/70 text-xs text-neutral-300`};

    & svg {
        ${tw`text-primary-400 flex-shrink-0`};
    }
`;

const Bar = styled.div<{ $percent: number; $tone: Tone }>`
    ${tw`h-1 rounded-full bg-neutral-800 overflow-hidden`};

    &::after {
        content: '';
        display: block;
        height: 100%;
        width: ${(props) => Math.max(0, Math.min(100, props.$percent))}%;
        border-radius: 9999px;
        background: ${(props) =>
            props.$percent > 90
                ? TONES.alert.bar
                : props.$percent > 70
                ? TONES.pending.bar
                : props.$tone === 'online'
                ? TONES.online.bar
                : TONES.offline.bar};
        transition: width 400ms ease;
    }
`;

const Resource = ({ label, value, percent }: { label: string; value: string; percent: number }) => (
    <div css={tw`min-w-0`}>
        <div css={tw`flex items-baseline justify-between gap-1 mb-1`}>
            <span css={tw`text-2xs uppercase tracking-wide text-neutral-500`}>{label}</span>
            <span css={tw`text-2xs text-neutral-300 truncate`}>{value}</span>
        </div>
        <Bar $percent={percent} $tone={'online'} />
    </div>
);

const Footer = styled.div`
    ${tw`mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400`};

    & svg {
        ${tw`text-primary-400 transition-transform duration-150`};
    }
`;

type Timer = ReturnType<typeof setInterval>;

export default ({ server, className }: { server: Server; className?: string }) => {
    const interval = useRef<Timer>(null) as React.MutableRefObject<Timer>;
    const [isSuspended, setIsSuspended] = useState(server.status === 'suspended');
    const [stats, setStats] = useState<ServerStats | null>(null);
    const [statsFailed, setStatsFailed] = useState(false);
    const showResources = useStoreState(
        (state: ApplicationStore) => state.settings.data?.appearance?.features?.server_resources
    );

    const art = resolveGameArt(server);

    const getStats = () =>
        getServerResourceUsage(server.uuid)
            .then((data) => {
                setStats(data);
                setStatsFailed(false);
            })
            .catch(() => {
                setStats(null);
                setStatsFailed(true);
            });

    useEffect(() => {
        setIsSuspended(stats?.isSuspended || server.status === 'suspended');
    }, [stats?.isSuspended, server.status]);

    useEffect(() => {
        if (isSuspended || server.isNodeUnderMaintenance) return;

        getStats().then(() => {
            interval.current = setInterval(() => getStats(), 30000);
        });

        return () => {
            interval.current && clearInterval(interval.current);
        };
    }, [isSuspended, server.isNodeUnderMaintenance]);

    const cpuLimit = server.limits.cpu !== 0 ? server.limits.cpu : 0;
    const memoryLimit = mbToBytes(server.limits.memory);
    const diskLimit = mbToBytes(server.limits.disk);

    const defaultAllocation = server.allocations.find((alloc) => alloc.isDefault);
    const ipStr = defaultAllocation
        ? `${defaultAllocation.alias || ip(defaultAllocation.ip)}:${defaultAllocation.port}`
        : 'N/A';

    let statusLabel = '—';
    let tone: Tone = 'offline';

    if (isSuspended) {
        statusLabel = 'Suspended';
        tone = 'alert';
    } else if (server.isNodeUnderMaintenance) {
        statusLabel = 'Maintenance';
        tone = 'pending';
    } else if (server.isTransferring) {
        statusLabel = 'Transferring';
        tone = 'pending';
    } else if (server.status === 'installing') {
        statusLabel = 'Installing';
        tone = 'pending';
    } else if (server.status === 'restoring_backup') {
        statusLabel = 'Restoring';
        tone = 'pending';
    } else if (statsFailed) {
        statusLabel = 'Offline';
        tone = 'offline';
    } else if (!stats) {
        statusLabel = 'Checking…';
        tone = 'offline';
    } else if (stats.status === 'running') {
        statusLabel = 'Online';
        tone = 'online';
    } else if (stats.status === 'starting' || stats.status === 'stopping') {
        statusLabel = stats.status === 'starting' ? 'Starting' : 'Stopping';
        tone = 'pending';
    } else {
        statusLabel = 'Offline';
        tone = 'offline';
    }

    const percent = (used: number, limit: number) => (limit > 0 ? (used / limit) * 100 : 0);

    return (
        <Card to={`/server/${server.id}`} className={className}>
            <Banner $image={art.banner}>
                <IconTile>
                    <FontAwesomeIcon icon={art.icon} />
                </IconTile>
                <StatusBadge $tone={tone}>{statusLabel}</StatusBadge>
            </Banner>
            <Body>
                <Title title={server.name}>{server.name}</Title>
                <Meta>{`${art.label} · ${server.node}`}</Meta>
                <Address>
                    <FontAwesomeIcon icon={faNetworkWired} />
                    <span css={tw`truncate font-mono`}>{ipStr}</span>
                </Address>
                {showResources !== false && (
                    <div css={tw`grid grid-cols-3 gap-3 mt-4`}>
                        <Resource
                            label={'CPU'}
                            value={
                                stats ? `${stats.cpuUsagePercent.toFixed(0)}%${cpuLimit ? `/${cpuLimit}%` : ''}` : '—'
                            }
                            percent={percent(stats?.cpuUsagePercent || 0, cpuLimit)}
                        />
                        <Resource
                            label={'RAM'}
                            value={
                                stats
                                    ? `${bytesToString(stats.memoryUsageInBytes)}/${
                                          memoryLimit ? bytesToString(memoryLimit) : '∞'
                                      }`
                                    : '—'
                            }
                            percent={percent(stats?.memoryUsageInBytes || 0, memoryLimit)}
                        />
                        <Resource
                            label={'Disk'}
                            value={
                                stats
                                    ? `${bytesToString(stats.diskUsageInBytes)}/${
                                          diskLimit ? bytesToString(diskLimit) : '∞'
                                      }`
                                    : '—'
                            }
                            percent={percent(stats?.diskUsageInBytes || 0, diskLimit)}
                        />
                    </div>
                )}
                <Footer>
                    <span>Manage server</span>
                    <FontAwesomeIcon icon={faArrowRight} />
                </Footer>
            </Body>
        </Card>
    );
};
