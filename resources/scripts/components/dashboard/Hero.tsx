import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';

const Wrapper = styled.div`
    ${tw`relative overflow-hidden rounded-2xl border border-neutral-700 mb-6`};
    background: linear-gradient(135deg, rgb(var(--primary-700)), rgb(var(--primary-900)));
`;

const Bg = styled.div<{ $image: string }>`
    ${tw`absolute inset-0`};
    background-image: url('${(props) => props.$image}');
    background-size: cover;
    background-position: center;

    &::after {
        content: '';
        ${tw`absolute inset-0`};
        background: linear-gradient(90deg, rgba(7, 10, 18, 0.88) 0%, rgba(7, 10, 18, 0.5) 100%);
    }
`;

const Content = styled.div`
    ${tw`relative z-10 p-6 sm:p-10 max-w-2xl`};
`;

const CTA = styled.a`
    ${tw`inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-lg text-sm font-semibold text-white no-underline transition-all duration-150`};
    background: rgb(var(--primary-500));

    &:hover {
        filter: brightness(1.1);
        transform: translateY(-1px);
    }
`;

export default () => {
    const hero = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.hero);

    if (!hero?.enabled || (!hero.title && !hero.subtitle)) {
        return null;
    }

    const external = /^https?:\/\//i.test(hero.button_url);

    return (
        <Wrapper>
            {hero.image && <Bg $image={hero.image} />}
            <Content>
                {hero.title && <h2 css={tw`text-2xl sm:text-3xl font-bold text-white`}>{hero.title}</h2>}
                {hero.subtitle && <p css={tw`mt-2 text-sm sm:text-base text-neutral-300`}>{hero.subtitle}</p>}
                {hero.button_text && hero.button_url && (
                    <CTA
                        href={hero.button_url}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
                    >
                        {hero.button_text}
                        <FontAwesomeIcon icon={faArrowRight} css={tw`text-xs`} />
                    </CTA>
                )}
            </Content>
        </Wrapper>
    );
};
