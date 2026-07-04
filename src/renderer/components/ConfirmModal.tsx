import React from 'react';

interface Props {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  title,
  description,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  destructive = false,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onCancel}
      />
      {/* Dialog */}
      <div className="relative bg-surface border border-border rounded w-[480px] p-6">
        <h2 className="text-h2 text-text mb-2">{title}</h2>
        {description && <p className="text-body text-secondary mb-6">{description}</p>}
        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} className="btn btn-ghost">{cancelLabel}</button>
          <button
            onClick={onConfirm}
            className={`btn ${destructive ? 'btn-destructive border border-error/30' : 'btn-primary'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
