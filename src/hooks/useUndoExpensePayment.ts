import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ExpensesApiService } from '../api/expenses-api';
import { translateUndoPaymentError } from '../constants/expenses';
import type { ExpenseDTO } from '../types/expenses';

const expensesApiService = new ExpensesApiService();

/**
 * Desfaz o pagamento de uma despesa (POST /expenses/:id/undo-payment).
 *
 * Mesmas três invalidações do `usePayExpense`, no sentido inverso: a despesa
 * sai do card "Pagas" e volta para a lista, para "Abertas"/"Atrasadas" e para
 * os totais do relatório, que vivem em raízes de query diferentes.
 */
export function useUndoExpensePayment(): UseMutationResult<ExpenseDTO, Error, string, unknown> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (expenseId: string) => expensesApiService.undoPayment(expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary'] });
      queryClient.invalidateQueries({ queryKey: ['expense-report-summary'] });
    },
    onError: (error: Error) => {
      toast.error(translateUndoPaymentError(error.message));
    },
  });
}
