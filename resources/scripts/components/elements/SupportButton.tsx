import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLifeRing } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';

const Button = styled.a`
    ${tw`fixed bottom-5 right-5 z-30 flex items-center gap-2 px-4 h-12 rounded-full text-white font-medium text-sm no-underline transition-all duration-150`};
    background: rgb(var(--primary-600));
    box-shadow: 0 10px 34px -10px rgb(var(--primary-500) / 0.6);

    &:hover {
        filter: brightness(1.1);
        transform: translateY(-2px);
    }
`;

export default () => {
    const support = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.support);

    if (!support?.enabled || !support.url) {
        return null;
    }

    const external = /^https?:\/\//i.test(support.url);

    return (
        <Button
            href={support.url}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
        >
            <FontAwesomeIcon icon={faLifeRing} />
            <span css={tw`hidden sm:inline`}>{support.label || 'Need help?'}</span>
        </Button>
    );
};
