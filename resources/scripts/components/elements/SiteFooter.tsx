import React from 'react';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';
import SocialLinks from '@/components/elements/SocialLinks';

const Wrapper = styled.footer`
    ${tw`mt-auto border-t border-neutral-800 px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-500`};
`;

const Links = styled.div`
    ${tw`flex items-center gap-4`};

    & a {
        ${tw`text-neutral-400 no-underline transition-colors duration-150`};

        &:hover {
            color: rgb(var(--primary-300));
        }
    }
`;

export default () => {
    const footer = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.footer);
    const socials = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.socials) || [];
    const name = useStoreState((state: ApplicationStore) => state.settings.data?.name) || 'Panel';

    if (!footer?.enabled && socials.length === 0) {
        return null;
    }

    const text = footer?.text || `${name} © ${new Date().getFullYear()}`;

    return (
        <Wrapper>
            <span>{text}</span>
            <div css={tw`flex flex-col sm:flex-row items-center gap-3`}>
                {footer?.links && footer.links.length > 0 && (
                    <Links>
                        {footer.links.map((link) => (
                            <a
                                key={`${link.label}-${link.url}`}
                                href={link.url}
                                target={/^https?:\/\//i.test(link.url) ? '_blank' : undefined}
                                rel={'noopener noreferrer'}
                            >
                                {link.label}
                            </a>
                        ))}
                    </Links>
                )}
                <SocialLinks />
            </div>
        </Wrapper>
    );
};
