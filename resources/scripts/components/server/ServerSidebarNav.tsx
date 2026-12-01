import React, { useEffect, useState } from 'react';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faTerminal,
    faFolder,
    faDatabase,
    faCalendarAlt,
    faUsers,
    faArchive,
    faNetworkWired,
    faRocket,
    faCog,
    faEye,
    faPlay,
    faRedo,
    faStop,
    faArrowLeft,
    faExternalLinkAlt,
    faCircle,
    faPuzzlePiece,
    faCodeBranch,
} from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import { ServerContext } from '@/state/server';
import Can from '@/components/elements/Can';
import { Dialog } from '@/components/elements/dialog';
import { PowerAction } from '@/components/server/console/ServerConsoleContainer';
import { NavItem, ExternalNavItem, NavSectionLabel } from '@/components/Sidebar';
import routes from '@/routers/routes';
import { ip } from '@/lib/formatters';
import { resolveGameArt } from '@/lib/gameArt';
import tw from 'twin.macro';

type Group = 'GENERAL' | 'MANAGEMENT' | 'ADDONS' | 'CONFIGURATION';

const META: Record<string, { icon: IconDefinition; group: Group }> = {
    '/': { icon: faTerminal, group: 'GENERAL' },
    '/activity': { icon: faEye, group: 'GENERAL' },
    '/files': { icon: faFolder, group: 'MANAGEMENT' },
    '/databases': { icon: faDatabase, group: 'MANAGEMENT' },
    '/backups': { icon: faArchive, group: 'MANAGEMENT' },
    '/network': { icon: faNetworkWired, group: 'MANAGEMENT' },
    '/plugins': { icon: faPuzzlePiece, group: 'ADDONS' },
    '/versions': { icon: faCodeBranch, group: 'ADDONS' },
    '/schedules': { icon: faCalendarAlt, group: 'CONFIGURATION' },
    '/users': { icon: faUsers, group: 'CONFIGURATION' },
    '/startup': { icon: faRocket, group: 'CONFIGURATION' },
    '/settings': { icon: faCog, group: 'CONFIGURATION' },
};

// The ADDONS group is Minecraft-only; it is skipped for non-Minecraft servers below.
const GROUP_ORDER: Group[] = ['GENERAL', 'MANAGEMENT', 'ADDONS', 'CONFIGURATION'];

const statusColor = (status: string | null): string => {
    if (status === 'running') return '#22c55e';
    if (status === 'offline' || status === null) return '#ef4444';
    return '#eab308';
};

const PowerRow = () => {
    const [open, setOpen] = useState(false);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const killable = status === 'stopping';

    const send = (action: PowerAction | 'kill-confirmed', e: React.MouseEvent) => {
        e.preventDefault();
        if (action === 'kill') return setOpen(true);
        if (instance) {
            setOpen(false);
            instance.send('set state', action === 'kill-confirmed' ? 'kill' : action);
        }
    };

    useEffect(() => {
        if (status === 'offline') setOpen(false);
    }, [status]);

    const btn = tw`flex-1 flex items-center justify-center h-9 rounded-lg text-sm transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed`;

    return (
        <div css={tw`flex gap-2 px-4 mt-3`}>
            <Dialog.Confirm
                open={open}
                hideCloseIcon
                onClose={() => setOpen(false)}
                title={'Forcibly Stop Process'}
                confirm={'Continue'}
                onConfirmed={send.bind(this, 'kill-confirmed')}
            >
                Forcibly stopping a server can lead to data corruption.
            </Dialog.Confirm>
            <Can action={'control.start'}>
                <button
                    css={[btn, tw`bg-green-600 hover:bg-green-500 text-white`]}
                    disabled={status !== 'offline'}
                    onClick={send.bind(this, 'start')}
                    title={'Start'}
                >
                    <FontAwesomeIcon icon={faPlay} />
                </button>
            </Can>
            <Can action={'control.restart'}>
                <button
                    css={[btn, tw`bg-neutral-700 hover:bg-neutral-600 text-neutral-100`]}
                    disabled={!status}
                    onClick={send.bind(this, 'restart')}
                    title={'Restart'}
                >
                    <FontAwesomeIcon icon={faRedo} />
                </button>
            </Can>
            <Can action={'control.stop'}>
                <button
                    css={[btn, tw`bg-red-600 hover:bg-red-500 text-white`]}
                    disabled={status === 'offline'}
                    onClick={send.bind(this, killable ? 'kill' : 'stop')}
                    title={killable ? 'Kill' : 'Stop'}
                >
                    <FontAwesomeIcon icon={faStop} />
                </button>
            </Can>
        </div>
    );
};

const ServerSidebarNav = ({ baseUrl }: { baseUrl: string }) => {
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const features = useStoreState((state) => state.settings.data?.appearance?.features);
    const server = ServerContext.useStoreState((state) => state.server.data);
    const status = ServerContext.useStoreState((state) => state.status.value);

    const to = (value: string) => {
        if (value === '/') return baseUrl;
        return `${baseUrl.replace(/\/*$/, '')}/${value.replace(/^\/+/, '')}`;
    };

    if (!server) {
        return (
            <div css={tw`flex flex-col`}>
                <NavItem to={'/'} exact>
                    <FontAwesomeIcon icon={faArrowLeft} />
                    Back to Servers
                </NavItem>
            </div>
        );
    }

    const defaultAllocation = server.allocations.find((a) => a.isDefault);

    // The ADDONS section (plugin installer) only applies to Minecraft servers.
    const isMinecraft =
        (server.eggFeatures || []).includes('eula') ||
        resolveGameArt({ dockerImage: server.dockerImage, invocation: server.invocation, name: server.name })
            .category === 'minecraft';

    return (
        <div css={tw`flex flex-col`}>
            {/* Server identity block */}
            <div css={tw`px-5 pt-1 pb-1`}>
                <div css={tw`flex items-center gap-2`}>
                    <FontAwesomeIcon icon={faCircle} css={tw`text-[8px]`} style={{ color: statusColor(status) }} />
                    <p css={tw`text-base font-semibold text-white truncate`}>{server.name}</p>
                </div>
                {defaultAllocation && (
                    <p css={tw`text-xs text-neutral-500 mt-0.5 truncate`}>
                        {defaultAllocation.alias || ip(defaultAllocation.ip)}:{defaultAllocation.port}
                    </p>
                )}
            </div>

            <PowerRow />

            <NavItem to={'/'} exact css={tw`mt-4`}>
                <FontAwesomeIcon icon={faArrowLeft} />
                All Servers
            </NavItem>

            {GROUP_ORDER.map((group) => {
                if (group === 'ADDONS' && !isMinecraft) return null;

                const items = routes.server.filter(
                    (r) => r.name && META[r.path]?.group === group && (!r.feature || features?.[r.feature] !== false)
                );
                if (!items.length) return null;

                return (
                    <React.Fragment key={group}>
                        <NavSectionLabel>{group}</NavSectionLabel>
                        {items.map((route) => {
                            const link = (
                                <NavItem key={route.path} to={to(route.path)} exact={route.exact}>
                                    <FontAwesomeIcon icon={META[route.path].icon} />
                                    {route.name}
                                </NavItem>
                            );
                            return route.permission ? (
                                <Can key={route.path} action={route.permission} matchAny>
                                    {link}
                                </Can>
                            ) : (
                                link
                            );
                        })}
                    </React.Fragment>
                );
            })}

            {rootAdmin && (
                <>
                    <NavSectionLabel>ADMIN</NavSectionLabel>
                    <ExternalNavItem
                        href={`/admin/servers/view/${server.internalId}`}
                        target={'_blank'}
                        rel={'noreferrer'}
                    >
                        <FontAwesomeIcon icon={faExternalLinkAlt} />
                        Admin View
                    </ExternalNavItem>
                </>
            )}
        </div>
    );
};

export default ServerSidebarNav;
