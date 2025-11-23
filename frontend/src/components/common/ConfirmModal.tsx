import React from 'react';

type Props = {
    visible: boolean;
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void | Promise<void>;
    onCancel: () => void;
};

const ConfirmModal: React.FC<Props> = ({ visible, title, message, confirmText = 'Xác nhận', cancelText = 'Hủy', onConfirm, onCancel }) => {
    if (!visible) return null;

    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
                <div className="modal-header">
                    <h3>{title || 'Xác nhận hành động'}</h3>
                    <button className="close" onClick={onCancel}>✕</button>
                </div>

                <div className="modal-body">
                    <div className="confirm-message">{message}</div>
                    <div className="confirm-spacer" />
                    <div className="confirm-actions">
                        <button className="btn btn-secondary" onClick={onCancel}>{cancelText}</button>
                        <button className="btn btn-danger" onClick={() => onConfirm()}>{confirmText}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ConfirmModal;
