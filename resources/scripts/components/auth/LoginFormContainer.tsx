import React, { forwardRef } from 'react';
import { Form } from 'formik';
import styled from 'styled-components/macro';
import tw from 'twin.macro';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFire } from '@fortawesome/free-solid-svg-icons';
import FlashMessageRender from '@/components/FlashMessageRender';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';

type Props = React.DetailedHTMLProps<React.FormHTMLAttributes<HTMLFormElement>, HTMLFormElement> & {
    title?: string;
    subtitle?: string;
};

const Backdrop = styled.div<{ $image?: string }>`
    position: fixed;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    background: ${(props) =>
                props.$image
                    ? `linear-gradient(rgba(7, 10, 18, 0.78), rgba(7, 10, 18, 0.9)), url('${props.$image}') center / cover no-repeat,`
                    : ''}
            radial-gradient(ellipse 70% 55% at 50% -15%, rgba(var(--primary-500), 0.28), transparent 70%),
        radial-gradient(ellipse 45% 45% at 100% 100%, rgba(var(--primary-500), 0.14), transparent 70%),
        radial-gradient(ellipse 45% 45% at 0% 100%, rgba(var(--primary-600), 0.12), transparent 70%), #070a12;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        background-image: linear-gradient(rgba(148, 163, 184, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(148, 163, 184, 0.045) 1px, transparent 1px);
        background-size: 56px 56px;
        -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 100%);
        mask-image: radial-gradient(ellipse 70% 60% at 50% 40%, black 30%, transparent 100%);
    }
`;

export default forwardRef<HTMLFormElement, Props>(({ title, subtitle, children, ...props }, ref) => {
    // Logo from Admin -> Settings -> Appearance, else the stock Pterodactyl artwork.
    const logo = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.logo);
    const appName = useStoreState((state: ApplicationStore) => state.settings.data?.name);
    const background = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.login?.background);

    return (
        <>
            <Backdrop $image={background} />
            <div css={tw`w-full max-w-md`}>
                <div
                    css={tw`bg-neutral-900/80 backdrop-blur-xl border border-neutral-800 rounded-2xl shadow-xl p-8 sm:p-10`}
                >
                    <div css={tw`flex flex-col items-center mb-8`}>
                        {logo ? (
                            <img
                                src={logo}
                                alt={appName || 'FlareLax'}
                                css={tw`h-16 w-16 object-contain select-none`}
                            />
                        ) : (
                            <span
                                css={tw`flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 via-primary-600 to-cyan-500 text-white shadow-glow`}
                            >
                                <FontAwesomeIcon icon={faFire} css={tw`text-2xl`} />
                            </span>
                        )}
                        <span css={tw`mt-3 text-2xl font-header font-bold tracking-tight text-white`}>
                            {appName || 'FlareLax'}
                        </span>
                        <span css={tw`mt-1 text-2xs uppercase tracking-widest text-neutral-500`}>Technologies</span>
                        {title && <h1 css={tw`mt-6 text-xl font-medium text-neutral-300 text-center`}>{title}</h1>}
                        {subtitle && <p css={tw`mt-1 text-sm text-neutral-500 text-center`}>{subtitle}</p>}
                    </div>
                    <FlashMessageRender css={tw`mb-4`} />
                    <Form {...props} ref={ref}>
                        {children}
                    </Form>
                </div>
                <p css={tw`text-center text-neutral-500 text-xs mt-6`}>
                    <span css={tw`text-neutral-300 font-semibold`}>FlareLax</span>
                    &nbsp;&copy; 2015 - {new Date().getFullYear()} &middot;&nbsp;
                    <a
                        rel={'noopener nofollow noreferrer'}
                        href={'https://pterodactyl.io'}
                        target={'_blank'}
                        css={tw`no-underline text-neutral-500 hover:text-primary-400 transition-colors`}
                    >
                        Powered by Pterodactyl
                    </a>
                </p>
            </div>
        </>
    );
});
