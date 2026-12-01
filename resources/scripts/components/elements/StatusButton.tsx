import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSignal } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';

const Link = styled.a`
    ${tw`hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-lg text-sm font-medium text-neutral-300 bg-neutral-800 border border-neutral-700 no-underline transition-colors duration-150`};

    &:hover {
        border-color: rgb(var(--primary-500));
        color: rgb(var(--primary-300));
    }
`;

export default () => {
    const status = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.status);

    if (!status?.enabled || !status.url) {
        return null;
    }

    const external = /^https?:\/\//i.test(status.url);

    return (
        <Link
            href={status.url}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
        >
            <FontAwesomeIcon icon={faSignal} css={tw`text-xs`} />
            {status.text || 'Status'}
        </Link>
    );
};
