import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
    faBullhorn,
    faExclamationTriangle,
    faExclamationCircle,
    faWrench,
    faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import { ApplicationStore } from '@/state';
import { SiteNoticeType } from '@/state/settings';

const icons: Record<SiteNoticeType, IconDefinition> = {
    announcement: faBullhorn,
    warning: faExclamationTriangle,
    outage: faExclamationCircle,
    maintenance: faWrench,
};

const Bar = styled.div<{ $type: SiteNoticeType }>`
    ${tw`flex items-start sm:items-center gap-3 border-b px-4 py-2.5 text-sm`};

    ${(props) => props.$type === 'warning' && tw`border-yellow-500/30 bg-yellow-500/10 text-yellow-100`};
    ${(props) => props.$type === 'outage' && tw`border-red-500/30 bg-red-500/10 text-red-100`};
    ${(props) => props.$type === 'maintenance' && tw`border-cyan-500/30 bg-cyan-500/10 text-cyan-100`};
    ${(props) =>
        (props.$type === 'announcement' || !icons[props.$type]) &&
        `
            border-color: rgb(var(--primary-500) / 0.3);
            background-color: rgb(var(--primary-500) / 0.12);
            color: rgb(var(--primary-100));
        `};
`;

const NoticeLink = styled.a`
    ${tw`flex-shrink-0 font-medium underline hover:opacity-80 transition-opacity`};
`;

const Dismiss = styled.button`
    ${tw`flex-shrink-0 rounded p-1 -mr-1 text-current opacity-70 hover:opacity-100 transition-opacity`};
`;

const inWindow = (startsAt: string, endsAt: string): boolean => {
    const now = Date.now();
    const start = startsAt ? new Date(startsAt).getTime() : 0;
    const end = endsAt ? new Date(endsAt).getTime() : 0;

    if (start && !isNaN(start) && now < start) return false;
    if (end && !isNaN(end) && now >= end) return false;

    return true;
};

export default () => {
    const notice = useStoreState((state: ApplicationStore) => state.settings.data?.appearance?.notice);
    const rootAdmin = useStoreState((state: ApplicationStore) => state.user.data?.rootAdmin);

    const dismissKey = notice ? `flarelax:notice:${notice.type}:${notice.starts_at}:${notice.message}` : '';
    const [dismissed, setDismissed] = useState(() => {
        try {
            return !!dismissKey && localStorage.getItem(dismissKey) === '1';
        } catch {
            return false;
        }
    });

    if (!notice || !notice.enabled || !notice.message) {
        return null;
    }

    if (notice.audience === 'admins' && !rootAdmin) {
        return null;
    }

    if (!inWindow(notice.starts_at, notice.ends_at)) {
        return null;
    }

    if (!notice.sticky && dismissed) {
        return null;
    }

    const dismiss = () => {
        try {
            localStorage.setItem(dismissKey, '1');
        } catch {
            // Storage may be unavailable; hide it for this page view only.
        }
        setDismissed(true);
    };

    const isExternal = /^https?:\/\//i.test(notice.link_url);

    return (
        <Bar $type={notice.type} role={'status'}>
            <FontAwesomeIcon icon={icons[notice.type] || faBullhorn} css={tw`mt-0.5 sm:mt-0 text-sm flex-shrink-0`} />
            <span css={tw`flex-1 min-w-0 leading-snug`}>{notice.message}</span>
            {notice.link_url !== '' && (
                <NoticeLink
                    href={notice.link_url}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                >
                    {notice.link_text || 'Learn more'}
                </NoticeLink>
            )}
            {!notice.sticky && (
                <Dismiss type={'button'} onClick={dismiss} aria-label={'Dismiss notice'}>
                    <FontAwesomeIcon icon={faTimes} css={tw`text-xs`} />
                </Dismiss>
            )}
        </Bar>
    );
};
