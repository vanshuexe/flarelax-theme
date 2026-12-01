import React, { memo, useCallback } from 'react';
import { useField } from 'formik';
import TitledGreyBox from '@/components/elements/TitledGreyBox';
import tw from 'twin.macro';
import Input from '@/components/elements/Input';
import isEqual from 'react-fast-compare';

interface Props {
    isEditable: boolean;
    title: string;
    permissions: string[];
    // The permissions in this group the signed-in user may grant. Defaults to all of them.
    editable?: string[];
    className?: string;
}

const PermissionTitleBox: React.FC<Props> = memo(({ isEditable, title, permissions, editable, className, children }) => {
    const [{ value }, , { setValue }] = useField<string[]>('permissions');
    const grantable = editable || permissions;
    const selectedCount = permissions.filter((p) => value.includes(p)).length;

    const onCheckboxClicked = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.currentTarget.checked) {
                setValue([...value, ...grantable.filter((p) => !value.includes(p))]);
            } else {
                setValue(value.filter((p) => !grantable.includes(p)));
            }
        },
        [grantable, value]
    );

    return (
        <TitledGreyBox
            title={
                <div css={tw`flex items-center`}>
                    <p css={tw`text-sm uppercase flex-1`}>{title}</p>
                    <span css={tw`mr-3 text-xs tabular-nums text-neutral-400`}>
                        {selectedCount}/{permissions.length}
                    </span>
                    {isEditable && grantable.length > 0 && (
                        <Input
                            type={'checkbox'}
                            aria-label={`Select all ${title} permissions`}
                            checked={grantable.every((p) => value.includes(p))}
                            onChange={onCheckboxClicked}
                        />
                    )}
                </div>
            }
            className={className}
        >
            {children}
        </TitledGreyBox>
    );
}, isEqual);

export default PermissionTitleBox;
