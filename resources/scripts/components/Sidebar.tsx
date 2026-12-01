import * as React from 'react';
import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup, faCogs, faUserCircle, faSignOutAlt, faBolt, faTimes } from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import http from '@/api/http';
import { useState } from 'react';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import Avatar from '@/components/Avatar';

const SidebarWrapper = styled.div<{ $open: boolean }>`
    ${tw`fixed inset-y-0 left-0 z-40 flex flex-col w-72 max-w-[85vw] bg-neutral-950 border-r border-neutral-800 shadow-2xl`};
    will-change: transform;
    transition: transform 220ms cubic-bezier(0.4, 0, 0.2, 1);
    transform: ${(props) => (props.$open ? 'translateX(0)' : 'translateX(-100%)')};

    @media (min-width: 1024px) {
        ${tw`w-64 shadow-none`};
        position: sticky;
        top: 0;
        height: 100vh;
        transform: none;
        flex-shrink: 0;
    }
`;

const Backdrop = styled.div<{ $visible: boolean }>`
    ${tw`fixed inset-0 z-30 bg-black/70 backdrop-blur-sm transition-opacity duration-200`};
    opacity: ${(props) => (props.$visible ? 1 : 0)};
    pointer-events: ${(props) => (props.$visible ? 'auto' : 'none')};

    @media (min-width: 1024px) {
        display: none;
    }
`;

const Brand = styled.div`
    ${tw`flex items-center justify-between h-16 px-5 border-b border-neutral-800 flex-shrink-0`};
`;

export const NavItem = styled(NavLink)`
    ${tw`flex items-center gap-3 px-4 py-2.5 mx-3 rounded-lg text-sm font-medium text-neutral-400 no-underline transition-colors duration-150`};

    & svg {
        ${tw`w-4 h-4 flex-shrink-0`};
    }

    &:hover {
        ${tw`text-neutral-100 bg-neutral-800`};
    }

    &.active {
        ${tw`text-white bg-primary-600 shadow-glow`};
    }
`;

export const ExternalNavItem = styled.a`
    ${tw`flex items-center gap-3 px-4 py-2.5 mx-3 rounded-lg text-sm font-medium text-neutral-400 no-underline transition-colors duration-150`};

    & svg {
        ${tw`w-4 h-4 flex-shrink-0`};
    }

    &:hover {
        ${tw`text-neutral-100 bg-neutral-800`};
    }
`;

export const NavSectionLabel = styled.p`
    ${tw`px-6 pt-5 pb-2 text-2xs font-semibold uppercase tracking-wider text-neutral-600`};
`;

interface Props {
    mobileOpen: boolean;
    onClose: () => void;
    children?: React.ReactNode;
}

export default ({ mobileOpen, onClose, children }: Props) => {
    const name = useStoreState((state: ApplicationStore) => state.settings.data!.name);
    const logo = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.logo);
    const rootAdmin = useStoreState((state: ApplicationStore) => state.user.data!.rootAdmin);
    const username = useStoreState((state: ApplicationStore) => state.user.data?.username);
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const onTriggerLogout = () => {
        setIsLoggingOut(true);
        http.post('/auth/logout').finally(() => {
            // @ts-expect-error this is valid
            window.location = '/';
        });
    };

    return (
        <>
            <Backdrop $visible={mobileOpen} onClick={onClose} aria-hidden={'true'} />
            <SidebarWrapper $open={mobileOpen}>
                <SpinnerOverlay visible={isLoggingOut} />
                <Brand>
                    <NavLink to={'/'} onClick={onClose} css={tw`flex items-center gap-2 no-underline min-w-0`}>
                        {logo ? (
                            <img src={logo} alt={''} css={tw`w-8 h-8 rounded-lg object-contain flex-shrink-0`} />
                        ) : (
                            <span
                                css={tw`flex items-center justify-center w-8 h-8 rounded-lg bg-primary-600 text-white shadow-glow flex-shrink-0`}
                            >
                                <FontAwesomeIcon icon={faBolt} css={tw`text-sm`} />
                            </span>
                        )}
                        <span css={tw`text-lg font-header font-semibold text-white tracking-tight truncate`}>
                            {name}
                        </span>
                    </NavLink>
                    <button
                        onClick={onClose}
                        aria-label={'Close menu'}
                        css={tw`lg:hidden text-neutral-400 hover:text-white p-2 -mr-2 flex-shrink-0`}
                    >
                        <FontAwesomeIcon icon={faTimes} css={tw`text-lg`} />
                    </button>
                </Brand>
                <div css={tw`flex-1 py-3 flex flex-col overflow-y-auto`} onClick={onClose}>
                    {children || (
                        <>
                            <NavSectionLabel>Menu</NavSectionLabel>
                            <NavItem to={'/'} exact>
                                <FontAwesomeIcon icon={faLayerGroup} />
                                Dashboard
                            </NavItem>
                            <NavItem to={'/account'}>
                                <FontAwesomeIcon icon={faUserCircle} />
                                Account
                            </NavItem>
                            {rootAdmin && (
                                <>
                                    <NavSectionLabel>Administration</NavSectionLabel>
                                    <ExternalNavItem href={'/admin'} rel={'noreferrer'}>
                                        <FontAwesomeIcon icon={faCogs} />
                                        Admin
                                    </ExternalNavItem>
                                </>
                            )}
                        </>
                    )}
                </div>
                <div css={tw`border-t border-neutral-800 p-3 flex-shrink-0`}>
                    <div css={tw`flex items-center gap-3 px-3 py-2 mb-1`}>
                        <span css={tw`flex items-center w-8 h-8 rounded-full overflow-hidden flex-shrink-0`}>
                            <Avatar.User />
                        </span>
                        <div css={tw`min-w-0`}>
                            <p css={tw`text-sm font-medium text-neutral-100 truncate`}>{username}</p>
                            <p css={tw`text-2xs text-neutral-500`}>{rootAdmin ? 'Administrator' : 'Member'}</p>
                        </div>
                    </div>
                    <button
                        onClick={onTriggerLogout}
                        css={tw`flex items-center gap-3 px-4 py-2.5 w-full rounded-lg text-sm font-medium text-neutral-400 hover:text-red-300 hover:bg-red-500/10 transition-colors duration-150`}
                    >
                        <FontAwesomeIcon icon={faSignOutAlt} css={tw`w-4 h-4`} />
                        Sign Out
                    </button>
                </div>
            </SidebarWrapper>
        </>
    );
};
