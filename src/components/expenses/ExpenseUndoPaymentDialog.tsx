import { useCallback } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useUndoExpensePayment } from '@/hooks/useUndoExpensePayment';
import type { ExpenseDTO } from '@/types/expenses';

export interface ExpenseUndoPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  expense: ExpenseDTO;
}

/**
 * Confirmação para desfazer um pagamento registrado por engano. O texto avisa
 * que o comprovante é apagado: depois de confirmar, ele não volta.
 */
export function ExpenseUndoPaymentDialog({
  isOpen,
  onClose,
  expense,
}: ExpenseUndoPaymentDialogProps) {
  const { mutateAsync, isPending } = useUndoExpensePayment();

  const handleConfirm = useCallback(async () => {
    try {
      await mutateAsync(expense.id);
      toast.success('Pagamento desfeito. A despesa voltou a ficar em aberto');
      onClose();
    } catch {
      // A mensagem em pt-BR já é exibida por useUndoExpensePayment.onError.
    }
  }, [mutateAsync, expense.id, onClose]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open && !isPending) onClose();
    },
    [onClose, isPending]
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Desfazer pagamento</DialogTitle>
          <DialogDescription>
            O pagamento da despesa &quot;{expense.description}&quot; será desfeito e o comprovante
            anexado será removido. A despesa volta a aparecer como em aberto.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Voltar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            {isPending ? 'Desfazendo...' : 'Desfazer pagamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
