import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useUndoExpensePayment } from '../useUndoExpensePayment';
import { UNDO_PAYMENT_ERROR_MESSAGES, ExpenseStatus } from '../../constants/expenses';
import type { ExpenseDTO } from '../../types/expenses';

const mockUndoPayment = vi.hoisted(() => vi.fn());
const mockToastError = vi.hoisted(() => vi.fn());

vi.mock('../../api/expenses-api', () => ({
  ExpensesApiService: class {
    undoPayment = mockUndoPayment;
  },
}));

vi.mock('sonner', () => ({
  toast: {
    error: mockToastError,
  },
}));

const reopenedExpense = {
  id: 'expense-1',
  status: ExpenseStatus.OPEN,
  paymentProof: null,
} as ExpenseDTO;

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return { Wrapper, queryClient };
}

describe('useUndoExpensePayment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUndoPayment.mockResolvedValue(reopenedExpense);
  });

  it('should call the undo-payment API with the expense id only', async () => {
    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useUndoExpensePayment(), { wrapper: Wrapper });

    result.current.mutate('expense-1');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(mockUndoPayment).toHaveBeenCalledWith('expense-1');
    expect(result.current.data?.status).toBe(ExpenseStatus.OPEN);
  });

  it('should invalidate the expenses list, the status summary and the report summary', async () => {
    const { Wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUndoExpensePayment(), { wrapper: Wrapper });

    result.current.mutate('expense-1');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['expenses'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['expenses-summary'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['expense-report-summary'] });
    expect(invalidateSpy).toHaveBeenCalledTimes(3);
  });

  it('should not invalidate and should toast the pt-BR message when the expense is not paid', async () => {
    mockUndoPayment.mockRejectedValue(
      new Error('Cannot undo payment of expense with status OPEN')
    );
    const { Wrapper, queryClient } = createWrapper();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useUndoExpensePayment(), { wrapper: Wrapper });

    result.current.mutate('expense-1');

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(invalidateSpy).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith(UNDO_PAYMENT_ERROR_MESSAGES.NOT_PAID);
  });

  it('should toast the generic message for an unknown error', async () => {
    mockUndoPayment.mockRejectedValue(new Error('Network Error'));
    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useUndoExpensePayment(), { wrapper: Wrapper });

    result.current.mutate('expense-1');

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });
    expect(mockToastError).toHaveBeenCalledWith(UNDO_PAYMENT_ERROR_MESSAGES.DEFAULT);
  });
});
