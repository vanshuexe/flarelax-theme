import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faBook, faCreditCard, faGlobe, faLifeRing, faSignal } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';
import { QuickLinkIcon } from '@/state/settings';

const Card = styled.a`
    ${tw`flex items-center justify-between gap-3 p-4 rounded-xl bg-neutral-800 border border-neutral-700 no-underline text-neutral-100 transition-all duration-150`};

    &:hover {
        ${tw`border-primary-500 shadow-glow`};
        transform: translateY(-2px);
    }

    & .ql-icon {
        ${tw`text-primary-400 text-2xl flex items-center flex-shrink-0 transition-colors duration-150`};
    }

    &:hover .ql-icon {
        ${tw`text-primary-300`};
    }
`;

const DiscordGlyph = () => (
    <svg viewBox={'0 0 640 512'} width={'26'} height={'26'} fill={'currentColor'} aria-hidden={'true'}>
        <path d='M524.5 69.8a1.5 1.5 0 0 0-.8-.7A485.1 485.1 0 0 0 404.1 32a1.8 1.8 0 0 0-1.9.9 337.5 337.5 0 0 0-14.9 30.6 447.8 447.8 0 0 0-134.4 0 309.5 309.5 0 0 0-15.1-30.6 1.9 1.9 0 0 0-1.9-.9A483.7 483.7 0 0 0 116.1 69.1a1.7 1.7 0 0 0-.8.7C39.1 183.7 18.2 294.7 28.4 404.4a2 2 0 0 0 .8 1.4A487.7 487.7 0 0 0 176 479.9a1.9 1.9 0 0 0 2.1-.7A348.2 348.2 0 0 0 208.1 430.4a1.9 1.9 0 0 0-1-2.6 321.2 321.2 0 0 1-45.9-21.9 1.9 1.9 0 0 1-.2-3.1c3.1-2.3 6.2-4.7 9.1-7.1a1.8 1.8 0 0 1 1.9-.3c96.2 43.9 200.4 43.9 295.5 0a1.8 1.8 0 0 1 1.9.2c2.9 2.4 6 4.9 9.1 7.2a1.9 1.9 0 0 1-.2 3.1 301.4 301.4 0 0 1-45.9 21.8 1.9 1.9 0 0 0-1 2.6 391.1 391.1 0 0 0 30 48.8 1.9 1.9 0 0 0 2.1.7A486 486 0 0 0 610.7 405.7a1.9 1.9 0 0 0 .8-1.4C623.7 277.6 590.9 167.5 524.5 69.8zM222.5 337.6c-28.7 0-52.3-26.3-52.3-58.6s23.2-58.6 52.3-58.6c29.4 0 52.9 26.5 52.3 58.6 0 32.3-23.2 58.6-52.3 58.6zm193.4 0c-28.7 0-52.3-26.3-52.3-58.6s23.2-58.6 52.3-58.6c29.4 0 52.9 26.5 52.3 58.6 0 32.3-23 58.6-52.3 58.6z' />
    </svg>
);

const ICONS: Record<Exclude<QuickLinkIcon, 'discord'>, IconDefinition> = {
    billing: faCreditCard,
    status: faSignal,
    support: faLifeRing,
    website: faGlobe,
    docs: faBook,
};

// Static class lists so twin.macro can compile them: fill the row whatever the number of cards.
const COLUMNS = [tw`lg:grid-cols-1`, tw`lg:grid-cols-2`, tw`lg:grid-cols-3`, tw`lg:grid-cols-4`];

// The cards are set in Admin -> Settings -> Appearance. Nothing is shown until at least one is added.
export default () => {
    const links = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.links) || [];
    const enabled = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.features?.quick_links);

    if (enabled === false || links.length === 0) {
        return null;
    }

    return (
        <div css={[tw`grid grid-cols-2 gap-3 sm:gap-4 mb-6`, COLUMNS[Math.min(links.length, 4) - 1]]}>
            {links.map((link, index) => (
                <Card key={`${index}-${link.url}`} href={link.url} target={'_blank'} rel={'noreferrer'}>
                    <div css={tw`min-w-0`}>
                        <p css={tw`font-medium text-sm sm:text-base truncate`}>{link.title}</p>
                        {link.subtitle && <p css={tw`text-xs text-neutral-400 truncate`}>{link.subtitle}</p>}
                    </div>
                    <span className={'ql-icon'}>
                        {link.icon === 'discord' ? (
                            <DiscordGlyph />
                        ) : (
                            <FontAwesomeIcon icon={ICONS[link.icon] || faGlobe} />
                        )}
                    </span>
                </Card>
            ))}
        </div>
    );
};
