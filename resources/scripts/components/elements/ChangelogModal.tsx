import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBullhorn, faTimes } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';

const Overlay = styled.div`
    ${tw`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-70`};
`;

const Card = styled.div`
    ${tw`relative w-full max-w-lg rounded-2xl bg-neutral-900 border border-neutral-700 shadow-xl`};
`;

const Header = styled.div`
    ${tw`flex items-center gap-3 px-6 py-4 border-b border-neutral-800`};
`;

const Close = styled.button`
    ${tw`ml-auto flex items-center justify-center w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors`};
`;

export default () => {
    const changelog = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.changelog);
    const [open, setOpen] = useState(false);

    const key = changelog?.version ? `flarelax:changelog:${changelog.version}` : '';

    useEffect(() => {
        if (!changelog?.enabled || !changelog.body || !key) {
            return;
        }
        try {
            if (localStorage.getItem(key) !== '1') {
                setOpen(true);
            }
        } catch {
            setOpen(true);
        }
    }, [changelog?.enabled, changelog?.body, key]);

    if (!open || !changelog) {
        return null;
    }

    const dismiss = () => {
        try {
            if (key) localStorage.setItem(key, '1');
        } catch {
            // Ignore storage failures; the popup just shows again next visit.
        }
        setOpen(false);
    };

    return (
        <Overlay onClick={dismiss}>
            <Card onClick={(event) => event.stopPropagation()}>
                <Header>
                    <span
                        css={tw`flex items-center justify-center w-8 h-8 rounded-lg text-white`}
                        style={{ background: 'rgb(var(--primary-600))' }}
                    >
                        <FontAwesomeIcon icon={faBullhorn} css={tw`text-sm`} />
                    </span>
                    <p css={tw`font-semibold text-white`}>{changelog.title || "What's new"}</p>
                    <Close type={'button'} onClick={dismiss} aria-label={'Close'}>
                        <FontAwesomeIcon icon={faTimes} />
                    </Close>
                </Header>
                <div
                    css={tw`px-6 py-5 text-sm text-neutral-300 whitespace-pre-line leading-relaxed max-h-[60vh] overflow-y-auto`}
                >
                    {changelog.body}
                </div>
                <div css={tw`px-6 py-4 border-t border-neutral-800 flex justify-end`}>
                    <button
                        type={'button'}
                        onClick={dismiss}
                        css={tw`px-4 py-2 rounded-lg text-sm font-medium text-white`}
                        style={{ background: 'rgb(var(--primary-600))' }}
                    >
                        Got it
                    </button>
                </div>
            </Card>
        </Overlay>
    );
};
