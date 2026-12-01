import React, { useCallback, useEffect, useState } from 'react';
import getFileContents from '@/api/server/files/getFileContents';
import { httpErrorToHuman } from '@/api/http';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import saveFileContents from '@/api/server/files/saveFileContents';
import FileManagerBreadcrumbs from '@/components/server/files/FileManagerBreadcrumbs';
import { useHistory, useLocation, useParams } from 'react-router';
import FileNameModal from '@/components/server/files/FileNameModal';
import Can from '@/components/elements/Can';
import FlashMessageRender from '@/components/FlashMessageRender';
import PageContentBlock from '@/components/elements/PageContentBlock';
import { ServerError } from '@/components/elements/ScreenBlock';
import tw from 'twin.macro';
import Button from '@/components/elements/Button';
import modes from '@/modes';
import useFlash from '@/plugins/useFlash';
import { ServerContext } from '@/state/server';
import ErrorBoundary from '@/components/elements/ErrorBoundary';
import { encodePathSegments, hashToPath } from '@/helpers';
import { basename, dirname } from 'pathe';
import CodemirrorEditor from '@/components/elements/CodemirrorEditor';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { getFileIcon } from '@/lib/fileIcons';

const getNewFileDraftKey = (uuid: string, directory: string) => `pterodactyl:new-file:${uuid}:${directory}`;

export default () => {
    const [error, setError] = useState('');
    const { action } = useParams<{ action: 'new' | string }>();
    const [loading, setLoading] = useState(action === 'edit');
    const [content, setContent] = useState('');
    const [modalVisible, setModalVisible] = useState(false);
    const [mode, setMode] = useState('text/plain');

    const history = useHistory();
    const { hash } = useLocation();

    const id = ServerContext.useStoreState((state) => state.server.data!.id);
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const setDirectory = ServerContext.useStoreActions((actions) => actions.files.setDirectory);
    const { addError, clearFlashes } = useFlash();

    const filePath = hashToPath(hash);
    const editorFileName = basename(filePath) || (action === 'new' ? 'untitled' : 'file');
    const editorFile = getFileIcon({ name: editorFileName, isFile: true });
    const directory = action === 'new' ? filePath : dirname(filePath);
    const draftKey = action === 'new' ? getNewFileDraftKey(uuid, directory) : undefined;
    const saveDraft = useCallback(
        (value: string) => {
            if (!draftKey) return;

            if (value.length > 0) {
                sessionStorage.setItem(draftKey, value);
            } else {
                sessionStorage.removeItem(draftKey);
            }
        },
        [draftKey]
    );

    let fetchFileContent: null | (() => Promise<string>) = null;

    useEffect(() => {
        setDirectory(directory);
    }, [directory, setDirectory]);

    useEffect(() => {
        if (!draftKey) return;

        setContent(sessionStorage.getItem(draftKey) || '');
    }, [draftKey]);

    useEffect(() => {
        if (action === 'new') return;

        setError('');
        setLoading(true);
        getFileContents(uuid, filePath)
            .then(setContent)
            .catch((error) => {
                console.error(error);
                setError(httpErrorToHuman(error));
            })
            .then(() => setLoading(false));
    }, [action, uuid, filePath]);

    const save = async (name?: string) => {
        if (!fetchFileContent) {
            return;
        }

        setLoading(true);
        clearFlashes('files:view');

        let redirecting = false;

        try {
            const content = await fetchFileContent();

            await saveFileContents(uuid, name || filePath, content);

            if (name) {
                if (draftKey) {
                    sessionStorage.removeItem(draftKey);
                }

                history.push(`/server/${id}/files/edit#/${encodePathSegments(name)}`);
                redirecting = true;
                return;
            }
        } catch (error) {
            console.error(error);
            addError({ message: httpErrorToHuman(error), key: 'files:view' });
        } finally {
            if (!redirecting) {
                setLoading(false);
            }
        }
    };

    if (error) {
        return <ServerError message={error} onBack={() => history.goBack()} />;
    }

    return (
        <PageContentBlock>
            <FlashMessageRender byKey={'files:view'} css={tw`mb-4`} />
            <ErrorBoundary>
                <div css={tw`mb-4`}>
                    <FileManagerBreadcrumbs withinFileEditor isNewFile={action !== 'edit'} />
                </div>
            </ErrorBoundary>
            {hash.replace(/^#/, '').endsWith('.pteroignore') && (
                <div css={tw`mb-4 p-4 border-l-4 bg-neutral-900 rounded border-cyan-400`}>
                    <p css={tw`text-neutral-300 text-sm`}>
                        You&apos;re editing a <code css={tw`font-mono bg-black rounded py-px px-1`}>.pteroignore</code>{' '}
                        file. Any files or directories listed in here will be excluded from backups. Wildcards are
                        supported by using an asterisk (<code css={tw`font-mono bg-black rounded py-px px-1`}>*</code>).
                        You can negate a prior rule by prepending an exclamation point (
                        <code css={tw`font-mono bg-black rounded py-px px-1`}>!</code>).
                    </p>
                </div>
            )}
            <FileNameModal
                visible={modalVisible}
                onDismissed={() => setModalVisible(false)}
                onFileNamed={(name) => {
                    setModalVisible(false);
                    save(name);
                }}
            />
            <div css={tw`rounded-xl overflow-hidden border border-neutral-700 shadow-lg`}>
                {/* Editor window tab bar */}
                <div css={tw`flex items-center justify-between bg-neutral-950 border-b border-neutral-800`}>
                    <div css={tw`flex items-center`}>
                        <div css={tw`flex items-center gap-1.5 px-4`}>
                            <span css={tw`w-3 h-3 rounded-full bg-red-500`} />
                            <span css={tw`w-3 h-3 rounded-full bg-yellow-500`} />
                            <span css={tw`w-3 h-3 rounded-full bg-green-500`} />
                        </div>
                        <div
                            css={tw`flex items-center gap-2 px-4 py-2 bg-neutral-900 border-t-2 border-primary-500`}
                        >
                            <FontAwesomeIcon icon={editorFile.icon} className={editorFile.color} />
                            <span css={tw`font-mono text-sm text-neutral-200`}>{editorFileName}</span>
                        </div>
                    </div>
                    <div css={tw`px-3`}>
                        {action === 'edit' ? (
                            <Can action={'file.update'}>
                                <Button css={tw`text-xs px-4 py-1.5`} onClick={() => save()}>
                                    Save
                                </Button>
                            </Can>
                        ) : (
                            <Can action={'file.create'}>
                                <Button css={tw`text-xs px-4 py-1.5`} onClick={() => setModalVisible(true)}>
                                    Create File
                                </Button>
                            </Can>
                        )}
                    </div>
                </div>
                {/* Editor body */}
                <div css={tw`relative`}>
                    <SpinnerOverlay visible={loading} />
                    <CodemirrorEditor
                        mode={mode}
                        filename={hash.replace(/^#/, '')}
                        onModeChanged={setMode}
                        initialContent={content}
                        fetchContent={(value) => {
                            fetchFileContent = value;
                        }}
                        onContentSaved={() => {
                            if (action !== 'edit') {
                                setModalVisible(true);
                            } else {
                                save();
                            }
                        }}
                        onContentChanged={action === 'new' ? saveDraft : undefined}
                    />
                </div>
                {/* Status bar */}
                <div css={tw`flex items-center justify-between bg-primary-600 text-white text-xs pl-3`}>
                    <span css={tw`font-mono truncate mr-2`}>/{filePath.replace(/^\/+/, '')}</span>
                    <div css={tw`flex items-center`}>
                        <span css={tw`hidden sm:inline mr-2 opacity-80`}>Language</span>
                        <select
                            value={mode}
                            onChange={(e) => setMode(e.currentTarget.value)}
                            css={tw`bg-primary-700 text-white text-xs border-0 py-1 pl-2 pr-6 focus:outline-none focus:ring-0 cursor-pointer`}
                        >
                            {modes.map((m) => (
                                <option key={`${m.name}_${m.mime}`} value={m.mime}>
                                    {m.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
        </PageContentBlock>
    );
};
