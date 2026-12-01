import React, { memo } from 'react';
import { ServerContext } from '@/state/server';
import Can from '@/components/elements/Can';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import isEqual from 'react-fast-compare';
import Spinner from '@/components/elements/Spinner';
import Features from '@feature/Features';
import Console from '@/components/server/console/Console';
import StatGraphs from '@/components/server/console/StatGraphs';
import PowerButtons from '@/components/server/console/PowerButtons';
import ServerDetailsBlock from '@/components/server/console/ServerDetailsBlock';
import { Alert } from '@/components/elements/alert';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { resolveGameArt } from '@/lib/gameArt';

export type PowerAction = 'start' | 'stop' | 'restart' | 'kill';

const ServerConsoleContainer = () => {
    const name = ServerContext.useStoreState((state) => state.server.data!.name);
    const description = ServerContext.useStoreState((state) => state.server.data!.description);
    const dockerImage = ServerContext.useStoreState((state) => state.server.data!.dockerImage);
    const invocation = ServerContext.useStoreState((state) => state.server.data!.invocation);
    const isInstalling = ServerContext.useStoreState((state) => state.server.isInstalling);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data!.isTransferring);
    const eggFeatures = ServerContext.useStoreState((state) => state.server.data!.eggFeatures, isEqual);
    const isNodeUnderMaintenance = ServerContext.useStoreState((state) => state.server.data!.isNodeUnderMaintenance);

    const art = resolveGameArt({ dockerImage, invocation, name });

    return (
        <ServerContentBlock title={'Console'}>
            {(isNodeUnderMaintenance || isInstalling || isTransferring) && (
                <Alert type={'warning'} className={'mb-4'}>
                    {isNodeUnderMaintenance
                        ? 'The node of this server is currently under maintenance and all actions are unavailable.'
                        : isInstalling
                        ? 'This server is currently running its installation process and most actions are unavailable.'
                        : 'This server is currently being transferred to another node and all actions are unavailable.'}
                </Alert>
            )}
            <div
                className={'relative rounded-xl overflow-hidden mb-4 border border-neutral-700'}
                style={{ background: `url('${art.banner}') center / cover no-repeat, ${art.gradient}` }}
            >
                <div
                    className={'absolute inset-0'}
                    style={{
                        background:
                            'linear-gradient(90deg, rgba(7,10,18,0.88) 0%, rgba(7,10,18,0.5) 55%, rgba(7,10,18,0.2) 100%)',
                    }}
                />
                <div className={'relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6'}>
                    <div className={'min-w-0'}>
                        <div className={'flex items-center gap-2 mb-1'}>
                            <FontAwesomeIcon icon={art.icon} className={'text-primary-300'} />
                            <span className={'text-2xs uppercase tracking-wide text-neutral-300 font-semibold'}>
                                {art.label}
                            </span>
                        </div>
                        <h1 className={'font-header font-semibold text-2xl sm:text-3xl text-white leading-tight line-clamp-1'}>
                            {name}
                        </h1>
                        {description ? (
                            <p className={'text-sm text-neutral-300 line-clamp-2 mt-1'}>{description}</p>
                        ) : null}
                    </div>
                    <div className={'flex-shrink-0'}>
                        <Can action={['control.start', 'control.stop', 'control.restart']} matchAny>
                            <PowerButtons className={'flex sm:justify-end space-x-2'} />
                        </Can>
                    </div>
                </div>
            </div>
            <div className={'grid grid-cols-4 gap-2 sm:gap-4 mb-4'}>
                <div className={'flex col-span-4 lg:col-span-3'}>
                    <Spinner.Suspense>
                        <Console />
                    </Spinner.Suspense>
                </div>
                <ServerDetailsBlock className={'col-span-4 lg:col-span-1 order-last lg:order-none'} />
            </div>
            <div className={'grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-4'}>
                <Spinner.Suspense>
                    <StatGraphs />
                </Spinner.Suspense>
            </div>
            <Features enabled={eggFeatures} />
        </ServerContentBlock>
    );
};

export default memo(ServerConsoleContainer, isEqual);
