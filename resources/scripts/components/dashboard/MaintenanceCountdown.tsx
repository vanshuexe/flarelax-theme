import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWrench } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';

const Card = styled.div`
    ${tw`flex items-start sm:items-center gap-3 rounded-xl border px-4 py-3 mb-6 text-sm`};
    border-color: rgb(var(--primary-500) / 0.35);
    background-color: rgb(var(--primary-500) / 0.08);
    color: rgb(var(--primary-100));
`;

const format = (ms: number): string => {
    if (ms <= 0) return 'any moment now';

    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;

    return `${minutes}m ${seconds}s`;
};

export default () => {
    const maintenance = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.maintenance);
    const [now, setNow] = useState(Date.now());

    const endsAt = maintenance?.ends_at ? new Date(maintenance.ends_at).getTime() : 0;

    useEffect(() => {
        if (!maintenance?.enabled) return;

        const timer = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(timer);
    }, [maintenance?.enabled]);

    if (!maintenance?.enabled) {
        return null;
    }

    if (endsAt && !isNaN(endsAt) && now >= endsAt) {
        return null;
    }

    return (
        <Card role={'status'}>
            <FontAwesomeIcon icon={faWrench} css={tw`mt-0.5 sm:mt-0 flex-shrink-0`} />
            <div css={tw`min-w-0`}>
                <p css={tw`font-semibold text-current`}>{maintenance.title || 'Scheduled maintenance'}</p>
                <p css={tw`text-current opacity-80`}>{maintenance.message}</p>
            </div>
            <span css={tw`ml-auto flex-shrink-0 font-mono text-xs font-semibold whitespace-nowrap`}>
                {endsAt && !isNaN(endsAt) ? format(endsAt - now) : 'In progress'}
            </span>
        </Card>
    );
};
