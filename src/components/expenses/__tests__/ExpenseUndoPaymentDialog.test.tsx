import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExpenseUndoPaymentDialog } from '../ExpenseUndoPaymentDialog';
import { ExpenseStatus } from '@/constants/expenses';
import type { ExpenseDTO } from '@/types/expenses';

const mockMutateAsync = vi.hoisted(() => vi.fn());
const mockToastSuccess = vi.hoisted(() => vi.fn());
const mockIsPending = vi.hoisted(() => ({ value: false }));

vi.mock('@/hooks/useUndoExpensePayment', () => ({
  useUndoExpensePayment: () => ({
    mutateAsync: mockMutateAsync,
    isPending: mockIsPending.value,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: mockToastSuccess,
    error: vi.fn(),
  },
}));

const paidExpense = {
  id: 'expense-1',
  description: 'NF 42208',
  status: ExpenseStatus.PAID,
} as ExpenseDTO;

describe('ExpenseUndoPaymentDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsPending.value = false;
    mockMutateAsync.mockResolvedValue({ ...paidExpense, status: ExpenseStatus.OPEN });
  });

  it('renders nothing when isOpen is false', () => {
    render(<ExpenseUndoPaymentDialog isOpen={false} onClose={vi.fn()} expense={paidExpense} />);

    expect(screen.queryByText('Desfazer pagamento')).not.toBeInTheDocument();
  });

  it('warns that the proof will be removed and names the expense', () => {
    render(<ExpenseUndoPaymentDialog isOpen onClose={vi.fn()} expense={paidExpense} />);

    expect(screen.getByRole('heading', { name: 'Desfazer pagamento' })).toBeInTheDocument();
    expect(screen.getByText(/NF 42208/)).toBeInTheDocument();
    expect(screen.getByText(/comprovante\s+anexado será removido/)).toBeInTheDocument();
  });

  it('undoes the payment, toasts success and closes on confirm', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ExpenseUndoPaymentDialog isOpen onClose={onClose} expense={paidExpense} />);

    await user.click(screen.getByRole('button', { name: 'Desfazer pagamento' }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(mockMutateAsync).toHaveBeenCalledWith('expense-1');
    expect(mockToastSuccess).toHaveBeenCalledWith(
      'Pagamento desfeito. A despesa voltou a ficar em aberto'
    );
  });

  it('keeps the dialog open and does not toast success when the request fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mockMutateAsync.mockRejectedValue(new Error('boom'));
    render(<ExpenseUndoPaymentDialog isOpen onClose={onClose} expense={paidExpense} />);

    await user.click(screen.getByRole('button', { name: 'Desfazer pagamento' }));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it('closes on "Voltar" without undoing anything', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ExpenseUndoPaymentDialog isOpen onClose={onClose} expense={paidExpense} />);

    await user.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('disables both buttons while the request is pending', () => {
    mockIsPending.value = true;
    render(<ExpenseUndoPaymentDialog isOpen onClose={vi.fn()} expense={paidExpense} />);

    expect(screen.getByRole('button', { name: 'Voltar' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Desfazendo...' })).toBeDisabled();
  });
});
