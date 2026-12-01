import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faBars,
    faBolt,
    faChevronDown,
    faCogs,
    faLayerGroup,
    faSearch,
    faSignOutAlt,
    faUserCircle,
} from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';
import http from '@/api/http';
import useEventListener from '@/plugins/useEventListener';
import Sidebar from '@/components/Sidebar';
import SearchContainer from '@/components/dashboard/search/SearchContainer';
import Avatar from '@/components/Avatar';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import SiteNotice from '@/components/elements/SiteNotice';
import SiteFooter from '@/components/elements/SiteFooter';
import StatusButton from '@/components/elements/StatusButton';
import SupportButton from '@/components/elements/SupportButton';
import ChangelogModal from '@/components/elements/ChangelogModal';

const TopBar = styled.header`
    ${tw`sticky top-0 z-20 flex items-center gap-1 sm:gap-2 h-16 px-3 sm:px-6 bg-neutral-900/90 border-b border-neutral-800 backdrop-blur-md`};
`;

const menuItem = tw`flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-neutral-300 no-underline hover:text-white hover:bg-neutral-800 transition-colors duration-150`;

const UserMenu = () => {
    const username = useStoreState((state: ApplicationStore) => state.user.data?.username);
    const rootAdmin = useStoreState((state: ApplicationStore) => state.user.data?.rootAdmin);
    const location = useLocation();
    const menu = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => setOpen(false), [location.pathname]);

    useEventListener('mousedown', (e: MouseEvent) => {
        if (menu.current && !menu.current.contains(e.target as Node)) {
            setOpen(false);
        }
    });

    useEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
            setOpen(false);
        }
    });

    const onTriggerLogout = () => {
        setLoggingOut(true);
        http.post('/auth/logout').finally(() => {
            // @ts-expect-error this is valid
            window.location = '/';
        });
    };

    return (
        <div css={tw`relative flex-shrink-0`} ref={menu}>
            <SpinnerOverlay visible={loggingOut} />
            <button
                type={'button'}
                onClick={() => setOpen((value) => !value)}
                aria-label={'Account menu'}
                aria-haspopup={'menu'}
                aria-expanded={open}
                className={'group'}
                css={tw`flex items-center gap-2 h-10 pl-1 pr-1 sm:pr-2 rounded-lg border border-transparent hover:border-neutral-700 hover:bg-neutral-800 transition-colors duration-150`}
            >
                <span
                    css={tw`flex items-center w-8 h-8 rounded-full ring-2 ring-transparent group-hover:ring-primary-500 transition-all duration-150`}
                >
                    <Avatar.User />
                </span>
                <span css={tw`hidden lg:block text-sm font-medium text-neutral-200 max-w-[8rem] truncate`}>
                    {username}
                </span>
                <FontAwesomeIcon
                    icon={faChevronDown}
                    css={[
                        tw`hidden lg:block text-xs text-neutral-500 transition-transform duration-150`,
                        open && tw`rotate-180`,
                    ]}
                />
            </button>
            {open && (
                <div
                    role={'menu'}
                    css={tw`absolute right-0 top-full mt-2 w-56 p-1.5 origin-top-right rounded-xl border border-neutral-700/80 bg-neutral-900/95 backdrop-blur-md shadow-2xl z-50`}
                >
                    <div css={tw`px-3 py-2 border-b border-neutral-800 mb-1`}>
                        <p css={tw`text-sm font-medium text-white truncate`}>{username}</p>
                        <p css={tw`text-2xs text-neutral-500`}>{rootAdmin ? 'Administrator' : 'Member'}</p>
                    </div>
                    <NavLink to={'/'} exact css={menuItem} role={'menuitem'}>
                        <FontAwesomeIcon icon={faLayerGroup} css={tw`w-4`} />
                        Dashboard
                    </NavLink>
                    <NavLink to={'/account'} css={menuItem} role={'menuitem'}>
                        <FontAwesomeIcon icon={faUserCircle} css={tw`w-4`} />
                        Account Settings
                    </NavLink>
                    {rootAdmin && (
                        <a href={'/admin'} rel={'noreferrer'} css={menuItem} role={'menuitem'}>
                            <FontAwesomeIcon icon={faCogs} css={tw`w-4`} />
                            Admin
                        </a>
                    )}
                    <div css={tw`h-px bg-neutral-800 my-1`} />
                    <button
                        type={'button'}
                        onClick={onTriggerLogout}
                        css={tw`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-neutral-300 hover:text-red-300 hover:bg-red-500/10 transition-colors duration-150`}
                        role={'menuitem'}
                    >
                        <FontAwesomeIcon icon={faSignOutAlt} css={tw`w-4`} />
                        Sign Out
                    </button>
                </div>
            )}
        </div>
    );
};

export default ({
    children,
    sidebar,
    showSearch = true,
}: {
    children: React.ReactNode;
    sidebar?: React.ReactNode;
    showSearch?: boolean;
}) => {
    const name = useStoreState((state: ApplicationStore) => state.settings.data!.name);
    const logo = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.logo);
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    // Always close the mobile drawer when navigating so the destination page opens with the
    // sidebar collapsed; the user re-opens it with the hamburger when they need it.
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    useEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
            setMobileOpen(false);
        }
    });

    const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ /' : 'Ctrl /';

    return (
        <div css={tw`flex min-h-screen bg-neutral-900`}>
            <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)}>
                {sidebar}
            </Sidebar>
            <div css={tw`flex-1 flex flex-col min-w-0`}>
                <SiteNotice />
                <TopBar>
                    <div css={tw`flex items-center gap-1 sm:gap-2 min-w-0 flex-1 lg:flex-none`}>
                        <button
                            onClick={() => setMobileOpen(true)}
                            aria-label={'Open menu'}
                            css={tw`lg:hidden flex items-center justify-center flex-shrink-0 w-10 h-10 -ml-1 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 active:bg-neutral-700 transition-colors`}
                        >
                            <FontAwesomeIcon icon={faBars} css={tw`text-lg`} />
                        </button>
                        <Link
                            to={'/'}
                            aria-label={`${name} home`}
                            className={'group'}
                            css={tw`flex items-center gap-2.5 min-w-0 no-underline`}
                        >
                            {logo ? (
                                <img src={logo} alt={''} css={tw`w-8 h-8 rounded-lg object-contain flex-shrink-0`} />
                            ) : (
                                <span
                                    css={tw`flex items-center justify-center w-8 h-8 rounded-lg bg-primary-600 text-white shadow-glow flex-shrink-0`}
                                >
                                    <FontAwesomeIcon icon={faBolt} css={tw`text-sm`} />
                                </span>
                            )}
                            <span
                                css={tw`text-base sm:text-lg font-header font-semibold text-neutral-100 group-hover:text-white tracking-tight truncate`}
                            >
                                {name}
                            </span>
                        </Link>
                    </div>
                    <div css={tw`flex-1 flex justify-end sm:justify-center min-w-0 px-2 sm:px-4`}>
                        {showSearch && (
                            <SearchContainer>
                                {(open) => (
                                    <button
                                        type={'button'}
                                        onClick={open}
                                        aria-label={'Search'}
                                        css={tw`flex items-center justify-center sm:justify-start gap-2 h-9 w-9 sm:w-full sm:max-w-sm px-0 sm:px-3 rounded-lg border border-transparent sm:border-neutral-700/80 bg-neutral-800/60 hover:bg-neutral-800 hover:border-neutral-600 text-neutral-400 hover:text-neutral-100 transition-colors duration-150`}
                                    >
                                        <FontAwesomeIcon icon={faSearch} css={tw`text-sm flex-shrink-0`} />
                                        <span css={tw`hidden sm:inline text-sm`}>Search servers&hellip;</span>
                                        <kbd
                                            css={tw`hidden md:inline-block ml-auto px-1.5 py-0.5 text-2xs text-neutral-500 border border-neutral-600 rounded`}
                                        >
                                            {shortcut}
                                        </kbd>
                                    </button>
                                )}
                            </SearchContainer>
                        )}
                    </div>
                    <div css={tw`flex items-center gap-1 sm:gap-2 flex-shrink-0`}>
                        <StatusButton />
                        <UserMenu />
                    </div>
                </TopBar>
                <div css={tw`flex-1 flex flex-col`}>{children}</div>
                <SiteFooter />
            </div>
            <SupportButton />
            <ChangelogModal />
        </div>
    );
};
