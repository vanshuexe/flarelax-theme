import React, { useMemo } from 'react';
import { useField } from 'formik';
import tw from 'twin.macro';
import Button from '@/components/elements/Button';

interface Props {
    // Every permission shown in the form (the hidden websocket.* group is left out).
    available: string[];
    // The subset the signed-in user is allowed to grant.
    editable: string[];
}

interface Preset {
    id: string;
    label: string;
    description: string;
    pick: (permission: string) => boolean;
}

const PRESETS: Preset[] = [
    {
        id: 'console',
        label: 'Console & power',
        description: 'Console, start, stop, restart and the activity log.',
        pick: (p) => p.startsWith('control.') || p === 'activity.read',
    },
    {
        id: 'files',
        label: 'Console + files',
        description: 'Console and power controls, plus the full file manager and SFTP.',
        pick: (p) => p.startsWith('control.') || p.startsWith('file.') || p === 'activity.read',
    },
    {
        id: 'manager',
        label: 'All except users',
        description: 'Every permission except managing other subusers.',
        pick: (p) => !p.startsWith('user.'),
    },
    {
        id: 'view',
        label: 'View only',
        description: 'Can see everything but change nothing.',
        pick: (p) => /\.(read|read-content)$/.test(p),
    },
];

const PermissionToolbar = ({ available, editable }: Props) => {
    const [{ value }, , { setValue }] = useField<string[]>('permissions');

    const grantable = useMemo(() => available.filter((p) => editable.includes(p)), [available, editable]);
    const presets = useMemo(
        () => PRESETS.map((preset) => ({ ...preset, list: grantable.filter(preset.pick) })).filter((p) => p.list.length),
        [grantable]
    );

    const selectedCount = available.filter((p) => value.includes(p)).length;
    const mine = grantable.filter((p) => value.includes(p));
    const allSelected = grantable.length > 0 && mine.length === grantable.length;

    // Only the permissions this user may grant are touched; anything else on the subuser stays as it is.
    const replaceWith = (next: string[]) => setValue([...value.filter((p) => !grantable.includes(p)), ...next]);
    const isExactly = (list: string[]) => list.length === mine.length && list.every((p) => value.includes(p));

    return (
        <div css={tw`mb-4 rounded border border-neutral-600 bg-neutral-900 p-3 sm:p-4`}>
            <div css={tw`flex flex-wrap items-center justify-between gap-3`}>
                <div>
                    <p css={tw`text-sm uppercase text-neutral-100`}>Quick select</p>
                    <p css={tw`mt-1 text-xs text-neutral-400`}>
                        {selectedCount} of {available.length} permissions selected
                    </p>
                </div>
                <div css={tw`flex flex-wrap gap-2`}>
                    <Button
                        type={'button'}
                        size={'xsmall'}
                        disabled={allSelected}
                        onClick={() => replaceWith(grantable)}
                    >
                        Select all
                    </Button>
                    <Button
                        type={'button'}
                        size={'xsmall'}
                        isSecondary
                        disabled={mine.length === 0}
                        onClick={() => replaceWith([])}
                    >
                        Clear all
                    </Button>
                </div>
            </div>
            {presets.length > 0 && (
                <div css={tw`mt-3 border-t border-neutral-700 pt-3`}>
                    <div css={tw`flex flex-wrap items-center gap-2`}>
                        <span css={tw`mr-1 text-xs uppercase text-neutral-400`}>Presets</span>
                        {presets.map((preset) => {
                            const active = isExactly(preset.list);
                            return (
                                <button
                                    key={preset.id}
                                    type={'button'}
                                    title={preset.description}
                                    aria-pressed={active}
                                    onClick={() => replaceWith(preset.list)}
                                    css={[
                                        tw`rounded-full border px-3 py-1 text-xs transition-colors duration-150`,
                                        active
                                            ? tw`border-primary-500 bg-primary-600 text-primary-50`
                                            : tw`border-neutral-500 text-neutral-200 hover:border-primary-400 hover:text-neutral-50`,
                                    ]}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>
                    <p css={tw`mt-2 text-xs text-neutral-400`}>
                        A preset replaces the current selection. You can still tick or untick single permissions below.
                    </p>
                </div>
            )}
        </div>
    );
};

export default PermissionToolbar;
