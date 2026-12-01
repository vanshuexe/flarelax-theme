import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
    faCamera,
    faCodeBranch,
    faCommentAlt,
    faComments,
    faMusic,
    faPlay,
    faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';
import { SocialPlatform } from '@/state/settings';

const ICONS: Record<SocialPlatform, IconDefinition> = {
    discord: faComments,
    youtube: faPlay,
    x: faTimes,
    github: faCodeBranch,
    instagram: faCamera,
    tiktok: faMusic,
    reddit: faCommentAlt,
};

const Link = styled.a`
    ${tw`flex items-center justify-center w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-300 transition-all duration-150`};

    &:hover {
        border-color: rgb(var(--primary-500));
        color: rgb(var(--primary-300));
        transform: translateY(-2px);
    }
`;

export default ({ className }: { className?: string }) => {
    const socials = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.socials) || [];

    if (socials.length === 0) {
        return null;
    }

    return (
        <div css={tw`flex items-center justify-center gap-2`} className={className}>
            {socials.map((social) => (
                <Link
                    key={`${social.platform}-${social.url}`}
                    href={social.url}
                    target={'_blank'}
                    rel={'noopener noreferrer'}
                    aria-label={social.platform}
                >
                    <FontAwesomeIcon icon={ICONS[social.platform] || faComments} />
                </Link>
            ))}
        </div>
    );
};
