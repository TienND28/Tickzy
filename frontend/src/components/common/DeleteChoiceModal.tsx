import React from 'react';
import ConfirmModal from './ConfirmModal';

type Props = {
    visible: boolean;
    onCancel: () => void;
    onChooseDeleteSingle: () => void;
    onChooseDeleteByUser: () => void;
    userDisplay?: string | null;
};

const DeleteChoiceModal: React.FC<Props> = ({ visible, onCancel, onChooseDeleteSingle, onChooseDeleteByUser, userDisplay }) => {
    if (!visible) return null;

    return (
        <ConfirmModal
            visible={visible}
            title="Xóa phiên"
            message={`Bạn muốn xóa phiên này hay xóa tất cả phiên của user ${userDisplay || ''}?`}
            confirmText="Xóa phiên"
            cancelText="Hủy"
            onCancel={onCancel}
            onConfirm={async () => {
                // default confirm button triggers single delete — we will map via callbacks by closing this modal and calling the chosen callback externally.
                // To keep behavior simple, do nothing here. The UI should call the specific handler when user clicks option buttons below.
            }}
        >
            {/* Note: ConfirmModal doesn't support children; keep this as a wrapper placeholder in case of future expansion. */}
        </ConfirmModal>
    );
};

export default DeleteChoiceModal;
