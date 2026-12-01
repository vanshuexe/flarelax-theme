import React, { useEffect, useState } from 'react';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import FlashMessageRender from '@/components/FlashMessageRender';
import Spinner from '@/components/elements/Spinner';
import { ServerContext } from '@/state/server';
import useFlash from '@/plugins/useFlash';
import http from '@/api/http';
import { getTypes, getVersions, getBuild, McType, McVersion } from '@/api/external/mcjars';
import pullFile from '@/api/server/files/pullFile';
import decompressFiles from '@/api/server/files/decompressFiles';
import deleteFiles from '@/api/server/files/deleteFiles';
import loadDirectory from '@/api/server/files/loadDirectory';
import updateStartupVariable from '@/api/server/updateStartupVariable';
import setSelectedDockerImage from '@/api/server/setSelectedDockerImage';
import sendPowerState from '@/api/server/sendPowerState';
import { Dialog } from '@/components/elements/dialog';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFlask, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';
import tw from 'twin.macro';
import styled from 'styled-components/macro';

const FLASH_KEY = 'versions';

const TypeCard = styled.button<{ $selected: boolean }>`
    ${tw`flex items-center gap-3 p-3 rounded-xl bg-neutral-800 border text-left transition-all duration-150`};
    ${(props) => (props.$selected ? tw`border-primary-500 shadow-glow` : tw`border-neutral-700 hover:border-neutral-600`)};

    & img {
        ${tw`w-9 h-9 rounded-md object-contain flex-shrink-0`};
    }
`;

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [types, setTypes] = useState<McType[]>([]);
    const [loadingTypes, setLoadingTypes] = useState(true);
    const [selectedType, setSelectedType] = useState<string | null>(null);

    const [versions, setVersions] = useState<McVersion[]>([]);
    const [loadingVersions, setLoadingVersions] = useState(false);
    const [selectedVersionKey, setSelectedVersionKey] = useState<string>('');
    const [includeSnapshots, setIncludeSnapshots] = useState(false);
    const [cleanInstall, setCleanInstall] = useState(false);

    const [confirmOpen, setConfirmOpen] = useState(false);
    const [installing, setInstalling] = useState(false);
    const [status, setStatus] = useState('');

    useEffect(() => {
        getTypes()
            .then((t) => setTypes(t.filter((x) => x.builds > 0)))
            .catch(() => {
                clearFlashes(FLASH_KEY);
                addFlash({
                    key: FLASH_KEY,
                    type: 'error',
                    title: 'Version Changer',
                    message: 'Could not reach the version index. Please try again shortly.',
                });
            })
            .then(() => setLoadingTypes(false));
    }, []);

    const selectType = (key: string) => {
        setSelectedType(key);
        setSelectedVersionKey('');
        setVersions([]);
        setLoadingVersions(true);
        getVersions(key)
            .then(setVersions)
            .catch(() => undefined)
            .then(() => setLoadingVersions(false));
    };

    const selectedTypeObj = types.find((t) => t.key === selectedType) || null;
    const filteredVersions = versions.filter((v) => includeSnapshots || v.channel === 'RELEASE');
    const selectedVersion = versions.find((v) => v.version === selectedVersionKey) || null;

    const doInstall = async () => {
        if (!selectedVersion || !selectedTypeObj) return;
        setConfirmOpen(false);
        setInstalling(true);
        clearFlashes(FLASH_KEY);
        try {
            setStatus('Resolving build…');
            const build = await getBuild(selectedVersion.latestBuildId);

            setStatus('Stopping the server…');
            await sendPowerState(uuid, 'kill').catch(() => undefined);

            if (cleanInstall) {
                setStatus('Deleting existing files…');
                const files = await loadDirectory(uuid, '/').catch(() => []);
                if (files.length) {
                    await deleteFiles(
                        uuid,
                        '/',
                        files.map((f) => f.name)
                    ).catch(() => undefined);
                }
            } else {
                // Old Forge/NeoForge libraries can conflict with a new install.
                await deleteFiles(uuid, '/', ['libraries']).catch(() => undefined);
            }

            for (const chunk of build.installation) {
                for (const step of chunk) {
                    if (step.type === 'download' && step.url) {
                        setStatus(`Downloading ${step.file || 'server.jar'}…`);
                        await pullFile(uuid, step.url, {
                            directory: '/',
                            filename: step.file,
                            useHeader: false,
                            foreground: true,
                        });
                    } else if (step.type === 'unzip' && step.file) {
                        setStatus('Extracting files…');
                        await decompressFiles(
                            uuid,
                            step.location && step.location !== '.' ? step.location : '/',
                            step.file
                        );
                    } else if (step.type === 'remove' && step.location) {
                        await deleteFiles(uuid, '/', [step.location]).catch(() => undefined);
                    }
                }
            }

            setStatus('Finalizing…');
            await updateStartupVariable(uuid, 'SERVER_JARFILE', 'server.jar').catch(() => undefined);

            // Best-effort: switch the Docker image to one matching the required Java version.
            try {
                const { data } = await http.get(`/api/client/servers/${uuid}/startup`);
                const images: Record<string, string> = data.meta?.docker_images || {};
                const match = Object.values(images).find((img) => {
                    const tag = img.split(':').pop() || '';
                    return parseInt(tag.replace(/[^0-9]/g, ''), 10) === build.java;
                });
                if (match) await setSelectedDockerImage(uuid, match);
            } catch (e) {
                /* ignore — Java switch is optional */
            }

            addFlash({
                key: FLASH_KEY,
                type: 'success',
                title: 'Version Changer',
                message: `${selectedTypeObj.name} ${selectedVersion.version} was installed (Java ${build.java}). Start the server to boot the new version.`,
            });
        } catch (e) {
            addFlash({
                key: FLASH_KEY,
                type: 'error',
                title: 'Version Changer',
                message: 'The version change failed partway through. Check the file manager and try again.',
            });
        } finally {
            setInstalling(false);
            setStatus('');
        }
    };

    return (
        <ServerContentBlock title={'Versions'}>
            <FlashMessageRender byKey={FLASH_KEY} css={tw`mb-4`} />

            <Dialog.Confirm
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                title={'Change server version?'}
                confirm={'Install'}
                onConfirmed={doInstall}
            >
                This will <strong>stop the server</strong> and install{' '}
                <strong>
                    {selectedTypeObj?.name} {selectedVersion?.version}
                </strong>
                {cleanInstall ? (
                    <>
                        , <strong>deleting all existing files (including worlds)</strong>
                    </>
                ) : null}
                . Your startup jar will be set to <code>server.jar</code>.
            </Dialog.Confirm>

            <div css={tw`p-5 rounded-xl bg-neutral-800 border border-neutral-700 mb-4`}>
                <p css={tw`text-lg font-semibold text-white`}>Version Changer</p>
                <p css={tw`text-sm text-neutral-400 mt-0.5`}>
                    Switch this server between Paper, Purpur, Fabric, Forge, NeoForge, Vanilla and more.
                </p>
            </div>

            {loadingTypes ? (
                <Spinner size={'large'} centered />
            ) : (
                <>
                    {/* Software grid */}
                    <div css={tw`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3`}>
                        {types.map((t) => (
                            <TypeCard key={t.key} $selected={selectedType === t.key} onClick={() => selectType(t.key)}>
                                {t.icon ? <img src={t.icon} alt={''} loading={'lazy'} /> : null}
                                <div css={tw`min-w-0`}>
                                    <p css={tw`font-medium text-sm text-white truncate`}>{t.name}</p>
                                    <p css={tw`text-2xs text-neutral-500`}>
                                        {t.experimental ? 'Experimental' : t.deprecated ? 'Deprecated' : `${t.builds} builds`}
                                    </p>
                                </div>
                            </TypeCard>
                        ))}
                    </div>

                    {/* Version selection */}
                    {selectedType && (
                        <div css={tw`mt-5 p-5 rounded-xl bg-neutral-800 border border-neutral-700`}>
                            {loadingVersions ? (
                                <Spinner size={'small'} centered />
                            ) : (
                                <>
                                    <div css={tw`flex flex-col sm:flex-row sm:items-end gap-4`}>
                                        <div css={tw`flex-1 min-w-0`}>
                                            <label css={tw`block text-xs uppercase tracking-wide text-neutral-500 mb-1`}>
                                                Version
                                            </label>
                                            <select
                                                value={selectedVersionKey}
                                                onChange={(e) => setSelectedVersionKey(e.currentTarget.value)}
                                                css={tw`w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-neutral-100 focus:outline-none focus:border-primary-500`}
                                            >
                                                <option value={''}>Select a version…</option>
                                                {filteredVersions.map((v) => (
                                                    <option key={v.version} value={v.version}>
                                                        {v.version}
                                                        {v.channel === 'SNAPSHOT' ? ' (snapshot)' : ''} · Java {v.java}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <button
                                            disabled={!selectedVersion}
                                            onClick={() => setConfirmOpen(true)}
                                            css={tw`px-6 py-2 rounded-lg bg-primary-600 hover:bg-primary-500 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed`}
                                        >
                                            Install
                                        </button>
                                    </div>
                                    <div css={tw`flex flex-wrap items-center gap-4 mt-4 text-sm`}>
                                        <label css={tw`flex items-center gap-2 cursor-pointer text-neutral-300`}>
                                            <input
                                                type={'checkbox'}
                                                checked={includeSnapshots}
                                                onChange={(e) => setIncludeSnapshots(e.currentTarget.checked)}
                                            />
                                            <FontAwesomeIcon icon={faFlask} css={tw`text-neutral-500`} /> Show snapshots
                                        </label>
                                        <label css={tw`flex items-center gap-2 cursor-pointer text-neutral-300`}>
                                            <input
                                                type={'checkbox'}
                                                checked={cleanInstall}
                                                onChange={(e) => setCleanInstall(e.currentTarget.checked)}
                                            />
                                            <FontAwesomeIcon icon={faExclamationTriangle} css={tw`text-yellow-500`} />{' '}
                                            Clean install (deletes ALL files, incl. worlds)
                                        </label>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* Install progress overlay */}
            {installing && (
                <div css={tw`fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70`}>
                    <div css={tw`bg-neutral-800 border border-neutral-700 rounded-xl px-8 py-6 text-center`}>
                        <Spinner size={'large'} centered />
                        <p css={tw`mt-4 text-sm text-neutral-200`}>{status || 'Working…'}</p>
                        <p css={tw`mt-1 text-2xs text-neutral-500`}>Do not close this page.</p>
                    </div>
                </div>
            )}
        </ServerContentBlock>
    );
};
