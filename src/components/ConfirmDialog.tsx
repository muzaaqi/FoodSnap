import { Button, Dialog } from 'heroui-native';
import { View } from 'react-native';

export type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  isDestructive = false,
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !isLoading) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content className="rounded-2xl border border-border bg-overlay p-5">
          <View className="mb-5 gap-1.5">
            <Dialog.Title className="font-display-medium text-lg text-foreground">
              {title}
            </Dialog.Title>
            <Dialog.Description className="font-sans text-sm text-muted">
              {description}
            </Dialog.Description>
          </View>

          <View className="flex-row justify-end gap-2.5">
            <Button
              variant="secondary"
              isDisabled={isLoading}
              onPress={onClose}
              className="min-h-11 rounded-2xl"
            >
              {cancelLabel}
            </Button>
            <Button
              variant={isDestructive ? 'danger' : 'primary'}
              isDisabled={isLoading}
              onPress={onConfirm}
              className="min-h-11 rounded-2xl"
            >
              {confirmLabel}
            </Button>
          </View>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}
