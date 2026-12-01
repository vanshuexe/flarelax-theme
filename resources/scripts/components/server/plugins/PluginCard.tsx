import React, { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faCheck, faSpinner, faPuzzlePiece } from '@fortawesome/free-solid-svg-icons';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { HangarPlugin } from '@/api/external/hangar';
import Can from '@/components/elements/Can';

const Card = styled.div`
    ${tw`flex flex-col rounded-xl bg-neutral-800 border border-neutral-700 p-4 transition-colors duration-150`};

    &:hover {
        ${tw`border-neutral-600`};
    }
`;

type State = 'idle' | 'installing' | 'done' | 'error';

interface Props {
    plugin: HangarPlugin;
    onInstall: (p: HangarPlugin) => Promise<void>;
    // True while some other card is installing — locks this button to avoid concurrent pulls.
    busy?: boolean;
    // True if a matching jar is already present in /plugins.
    installed?: boolean;
}

export default ({ plugin, onInstall, busy = false, installed = false }: Props) => {
    const [state, setState] = useState<State>(installed ? 'done' : 'idle');

    // If the installed-jar list resolves after mount, reflect it.
    useEffect(() => {
        if (installed) setState((s) => (s === 'idle' ? 'done' : s));
    }, [installed]);

    const install = async () => {
        setState('installing');
        try {
            await onInstall(plugin);
            setState('done');
        } catch (e) {
            setState('error');
        }
    };

    const locked = state === 'installing' || state === 'done' || (busy && state === 'idle');

    return (
        <Card>
            <div css={tw`flex items-start gap-3`}>
                <div
                    css={tw`w-12 h-12 rounded-lg bg-neutral-900 flex items-center justify-center overflow-hidden flex-shrink-0`}
                >
                    {plugin.icon ? (
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        <img src={plugin.icon} alt={''} css={tw`w-full h-full object-cover`} loading={'lazy'} />
                    ) : (
                        <FontAwesomeIcon icon={faPuzzlePiece} css={tw`text-neutral-500`} />
                    )}
                </div>
                <div css={tw`min-w-0 flex-1`}>
                    <p css={tw`font-semibold text-white truncate`}>{plugin.name}</p>
                    <p css={tw`text-2xs text-neutral-500 mt-0.5`}>
                        {plugin.downloads.toLocaleString()} downloads
                        {plugin.owner ? ` · ${plugin.owner}` : ''}
                    </p>
                </div>
            </div>
            <p css={tw`text-sm text-neutral-400 mt-3 line-clamp-2 flex-1`}>{plugin.description}</p>
            <Can action={'file.create'}>
                <button
                    onClick={install}
                    disabled={locked}
                    css={[
                        tw`mt-4 w-full py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150`,
                        state === 'done'
                            ? tw`bg-green-600 text-white`
                            : state === 'error'
                            ? tw`bg-red-600 hover:bg-red-500 text-white`
                            : tw`bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-60`,
                    ]}
                >
                    {state === 'installing' ? (
                        <>
                            <FontAwesomeIcon icon={faSpinner} spin /> Installing…
                        </>
                    ) : state === 'done' ? (
                        <>
                            <FontAwesomeIcon icon={faCheck} /> Installed
                        </>
                    ) : state === 'error' ? (
                        'Failed — retry'
                    ) : (
                        <>
                            <FontAwesomeIcon icon={faDownload} /> Install
                        </>
                    )}
                </button>
            </Can>
        </Card>
    );
};
