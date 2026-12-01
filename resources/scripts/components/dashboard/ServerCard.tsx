import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Server } from '@/api/server/getServer';
import getServerResourceUsage, { ServerPowerState, ServerStats } from '@/api/server/getServerResourceUsage';
import { bytesToString, ip, mbToBytes } from '@/lib/formatters';
import { resolveGameArt } from '@/lib/gameArt';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import tw from 'twin.macro';
import styled from 'styled-components/macro';

const Card = styled(Link)`
    ${tw`relative flex flex-col rounded-xl overflow-hidden border border-neutral-700 no-underline text-neutral-100`};
    transition: border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;

    &:hover {
        ${tw`border-primary-500 shadow-glow`};
        transform: translateY(-2px);
    }

    &:hover .manage-btn {
        ${tw`bg-primary-600 bg-opacity-90`};
    }
`;

const Background = styled.div<{ $gradient: string; $banner: string }>`
    ${tw`absolute inset-0`};
    background: url('${(props) => props.$banner}') center / cover no-repeat, ${(props) => props.$gradient};

    &::after {
        content: '';
        ${tw`absolute inset-0`};
        background: linear-gradient(180deg, rgba(7, 10, 18, 0.82) 0%, rgba(7, 10, 18, 0.93) 100%);
    }
`;

const StatusPill = styled.span<{ $status: ServerPowerState | undefined }>`
    ${tw`text-xs font-semibold px-2.5 py-1 rounded flex-shrink-0 text-white`};
    ${({ $status }) =>
        $status === 'running'
            ? tw`bg-green-600`
            : $status === 'starting' || $status === 'stopping'
            ? tw`bg-yellow-600`
            : tw`bg-red-600`};
`;

const ManageButton = styled.div.attrs({ className: 'manage-btn' })`
    ${tw`w-full text-center py-2.5 mt-4 rounded-lg text-sm font-medium bg-neutral-700 bg-opacity-50 transition-colors duration-150`};
`;

const Info = ({ label, value }: { label: string; value: string }) => (
    <div css={tw`truncate`}>
        <span css={tw`text-neutral-400`}>{label}: </span>
        <span css={tw`text-white font-medium`}>{value}</span>
    </div>
);

type Timer = ReturnType<typeof setInterval>;

export default ({ server, className }: { server: Server; className?: string }) => {
    const interval = useRef<Timer>(null) as React.MutableRefObject<Timer>;
    const [isSuspended, setIsSuspended] = useState(server.status === 'suspended');
    const [stats, setStats] = useState<ServerStats | null>(null);
    const showResources = useStoreState(
        (state: ApplicationStore) => state.settings.data?.appearance?.features?.server_resources
    );

    const art = resolveGameArt(server);

    const getStats = () =>
        getServerResourceUsage(server.uuid)
            .then((data) => setStats(data))
            .catch((error) => console.error(error));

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

    const cpuLimit = server.limits.cpu !== 0 ? server.limits.cpu + '%' : 'Unlimited';
    const memoryLimit = server.limits.memory !== 0 ? bytesToString(mbToBytes(server.limits.memory)) : 'Unlimited';
    const diskLimit = server.limits.disk !== 0 ? bytesToString(mbToBytes(server.limits.disk)) : 'Unlimited';

    const defaultAllocation = server.allocations.find((alloc) => alloc.isDefault);
    const ipStr = defaultAllocation
        ? `${defaultAllocation.alias || ip(defaultAllocation.ip)}:${defaultAllocation.port}`
        : 'N/A';

    const statusLabel = isSuspended
        ? 'Suspended'
        : server.isNodeUnderMaintenance
        ? 'Maintenance'
        : server.isTransferring
        ? 'Transferring'
        : server.status === 'installing'
        ? 'Installing'
        : server.status === 'restoring_backup'
        ? 'Restoring'
        : stats
        ? stats.status === 'running'
            ? 'Online'
            : stats.status === 'starting'
            ? 'Starting'
            : stats.status === 'stopping'
            ? 'Stopping'
            : 'Offline'
        : '...';

    const cpuValue = stats ? `${stats.cpuUsagePercent.toFixed(2)}%` : '—';
    const ramValue = stats ? bytesToString(stats.memoryUsageInBytes) : '—';
    const diskValue = stats ? bytesToString(stats.diskUsageInBytes) : '—';

    return (
        <Card to={`/server/${server.id}`} className={className}>
            <Background $gradient={art.gradient} $banner={art.banner} />
            <div css={tw`relative z-10 p-5 flex flex-col`}>
                <div css={tw`flex items-start justify-between gap-3`}>
                    <p css={tw`text-lg font-bold text-white truncate`}>{server.name}</p>
                    <StatusPill $status={isSuspended ? 'offline' : stats?.status}>{statusLabel}</StatusPill>
                </div>
                <div css={tw`grid grid-cols-2 gap-x-4 gap-y-2 mt-4 text-sm`}>
                    <Info label={'IP'} value={ipStr} />
                    {showResources !== false && (
                        <>
                            <Info label={'CPU'} value={`${cpuValue} / ${cpuLimit}`} />
                            <Info label={'RAM'} value={`${ramValue} / ${memoryLimit}`} />
                            <Info label={'Disk'} value={`${diskValue} / ${diskLimit}`} />
                        </>
                    )}
                </div>
                <ManageButton>Manage server</ManageButton>
            </div>
        </Card>
    );
};
