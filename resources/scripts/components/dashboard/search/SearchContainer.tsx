import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch } from '@fortawesome/free-solid-svg-icons';
import useEventListener from '@/plugins/useEventListener';
import SearchModal from '@/components/dashboard/search/SearchModal';
import Tooltip from '@/components/elements/tooltip/Tooltip';

interface Props {
    children?: (open: () => void) => React.ReactElement;
}

export default ({ children }: Props) => {
    const [visible, setVisible] = useState(false);

    useEventListener('keydown', (e: KeyboardEvent) => {
        if (['input', 'textarea'].indexOf(((e.target as HTMLElement).tagName || 'input').toLowerCase()) < 0) {
            if (!visible && (e.metaKey || e.ctrlKey) && e.key === '/') {
                e.preventDefault();
                setVisible(true);
            }
        }
    });

    const open = () => setVisible(true);

    return (
        <>
            {visible && <SearchModal appear visible={visible} onDismissed={() => setVisible(false)} />}
            {children ? (
                children(open)
            ) : (
                <Tooltip placement={'bottom'} content={'Search'}>
                    <button type={'button'} aria-label={'Search'} className={'navigation-link'} onClick={open}>
                        <FontAwesomeIcon icon={faSearch} />
                    </button>
                </Tooltip>
            )}
        </>
    );
};
