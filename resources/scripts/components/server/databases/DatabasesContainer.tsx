import React, { useEffect, useState } from 'react';
import getServerDatabases from '@/api/server/databases/getServerDatabases';
import { ServerContext } from '@/state/server';
import { httpErrorToHuman } from '@/api/http';
import FlashMessageRender from '@/components/FlashMessageRender';
import DatabaseRow from '@/components/server/databases/DatabaseRow';
import Spinner from '@/components/elements/Spinner';
import CreateDatabaseButton from '@/components/server/databases/CreateDatabaseButton';
import Can from '@/components/elements/Can';
import useFlash from '@/plugins/useFlash';
import tw from 'twin.macro';
import Fade from '@/components/elements/Fade';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { useDeepMemoize } from '@/plugins/useDeepMemoize';

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const databaseLimit = ServerContext.useStoreState((state) => state.server.data!.featureLimits.databases);

    const { addError, clearFlashes } = useFlash();
    const [loading, setLoading] = useState(true);

    const databases = useDeepMemoize(ServerContext.useStoreState((state) => state.databases.data));
    const setDatabases = ServerContext.useStoreActions((state) => state.databases.setDatabases);

    useEffect(() => {
        setLoading(!databases.length);
        clearFlashes('databases');

        getServerDatabases(uuid)
            .then((databases) => setDatabases(databases))
            .catch((error) => {
                console.error(error);
                addError({ key: 'databases', message: httpErrorToHuman(error) });
            })
            .then(() => setLoading(false));
    }, []);

    const canCreate = databaseLimit > 0 && databaseLimit !== databases.length;

    return (
        <ServerContentBlock title={'Databases'}>
            <FlashMessageRender byKey={'databases'} css={tw`mb-4`} />
            {!databases.length && loading ? (
                <Spinner size={'large'} centered />
            ) : (
                <Fade timeout={150}>
                    <>
                        {/* Manage panel */}
                        <div
                            css={tw`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-xl bg-neutral-800 border border-neutral-700 mb-4`}
                        >
                            <div css={tw`min-w-0`}>
                                <p css={tw`text-lg font-semibold text-white`}>Manage databases</p>
                                <p css={tw`text-sm text-neutral-400 mt-0.5`}>
                                    {databaseLimit > 0
                                        ? `${databases.length} of ${databaseLimit} databases have been allocated to this server.`
                                        : 'Databases cannot be created for this server.'}
                                </p>
                            </div>
                            <Can action={'database.create'}>
                                {canCreate && <CreateDatabaseButton css={tw`flex-shrink-0`} />}
                            </Can>
                        </div>

                        {/* Table */}
                        {databases.length > 0 ? (
                            <div css={tw`rounded-xl border border-neutral-700 bg-neutral-800 overflow-hidden`}>
                                <div
                                    css={tw`hidden md:flex items-center px-4 py-2 bg-neutral-900 border-b border-neutral-700 text-2xs uppercase tracking-wider text-neutral-500 font-semibold`}
                                >
                                    <span css={tw`flex-1 pl-10`}>Name</span>
                                    <span css={tw`flex-1`}>Username</span>
                                    <span css={tw`flex-1`}>Endpoint</span>
                                    <span css={tw`w-40`} />
                                </div>
                                {databases.map((database) => (
                                    <DatabaseRow key={database.id} database={database} />
                                ))}
                            </div>
                        ) : (
                            <p css={tw`text-center text-sm text-neutral-400 py-10`}>
                                {databaseLimit > 0
                                    ? 'It looks like you have no databases yet.'
                                    : 'Databases cannot be created for this server.'}
                            </p>
                        )}
                    </>
                </Fade>
            )}
        </ServerContentBlock>
    );
};
