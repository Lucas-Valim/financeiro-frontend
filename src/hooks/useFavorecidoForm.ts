import { useCallback, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  favorecidoFormSchema,
  defaultFavorecidoFormValues,
} from '../schemas/favorecido-form-schema';
import type { FavorecidoFormData } from '../schemas/favorecido-form-schema';
import { favorecidosApiService } from '../api/favorecidos-api';
import type { CreateFavorecidoInput, FavorecidoDTO } from '../types/favorecidos';
import { ORGANIZATION_ID } from '../constants/expenses';

// The API answers errors with a message only, so its text decides which field
// shows it. The namesake 409 ("Já existe um favorecido com o nome …") is checked
// first: it would otherwise match the generic "já existe" of the document rule.
const NAMESAKE_CONFLICT_FRAGMENT = 'já existe um favorecido com o nome';
const DOCUMENT_ERROR_FRAGMENTS = ['já cadastrado', 'já existe', 'documento inválido', 'documento'];

type FieldWithServerError = 'name' | 'document';

function resolveServerErrorField(errorMessage: string): FieldWithServerError | null {
  const normalizedMessage = errorMessage.toLowerCase();

  if (normalizedMessage.includes(NAMESAKE_CONFLICT_FRAGMENT)) {
    return 'name';
  }

  if (DOCUMENT_ERROR_FRAGMENTS.some((fragment) => normalizedMessage.includes(fragment))) {
    return 'document';
  }

  return null;
}

type FavorecidoPayload = Omit<CreateFavorecidoInput, 'organizationId'>;

/**
 * The same body serves create and update: empty fields go as `null` so the
 * backend clears them. `form.getValues()` returns the raw input, so the Pix key
 * is trimmed here too (a key of only spaces is no key).
 */
function toFavorecidoPayload(formData: FavorecidoFormData): FavorecidoPayload {
  return {
    name: formData.name,
    document: formData.document || null,
    zipCode: formData.zipCode || null,
    street: formData.street || null,
    number: formData.number || null,
    city: formData.city || null,
    state: formData.state || null,
    phone: formData.phone || null,
    email: formData.email || null,
    pixKey: formData.pixKey.trim() || null,
  };
}

interface UseFavorecidoFormParams {
  favorecido?: FavorecidoDTO | null;
  organizationId?: string;
  onSuccess?: (created: FavorecidoDTO) => void;
}

interface UseFavorecidoFormReturn {
  form: UseFormReturn<FavorecidoFormData>;
  isDirty: boolean;
  isSubmitting: boolean;
  onSubmit: () => Promise<void>;
  resetForm: () => void;
}

export function useFavorecidoForm({
  favorecido = null,
  organizationId = ORGANIZATION_ID,
  onSuccess,
}: UseFavorecidoFormParams): UseFavorecidoFormReturn {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const getInitialValues = useCallback((): FavorecidoFormData => {
    if (favorecido) {
      return {
        name: favorecido.name,
        document: favorecido.document ?? '',
        zipCode: favorecido.zipCode ?? '',
        street: favorecido.street ?? '',
        number: favorecido.number ?? '',
        city: favorecido.city ?? '',
        state: favorecido.state ?? '',
        phone: favorecido.phone ?? '',
        email: favorecido.email ?? '',
        pixKey: favorecido.pixKey ?? '',
      };
    }
    return defaultFavorecidoFormValues;
  }, [favorecido]);

  const form = useForm<FavorecidoFormData>({
    // @ts-expect-error - Zod v4 resolver type inference issue with react-hook-form.
    resolver: zodResolver(favorecidoFormSchema),
    defaultValues: getInitialValues(),
    mode: 'onChange',
  });

  const { formState, reset } = form;
  const isDirty = formState.isDirty;

  const isEditMode = Boolean(favorecido?.id);

  const saveFavorecido = useCallback(
    (payload: FavorecidoPayload): Promise<FavorecidoDTO> =>
      favorecido?.id
        ? favorecidosApiService.update({ id: favorecido.id, organizationId, ...payload })
        : favorecidosApiService.create({ organizationId, ...payload }),
    [favorecido?.id, organizationId]
  );

  const showSaveError = useCallback(
    (error: unknown) => {
      const errorMessage = error instanceof Error ? error.message : '';
      const errorField = resolveServerErrorField(errorMessage);

      if (errorField) {
        form.setError(errorField, { message: errorMessage });
        return;
      }
      toast.error(errorMessage || 'Ocorreu um erro ao salvar o favorecido');
    },
    [form]
  );

  const onSubmit = useCallback(async () => {
    const isValid = await form.trigger();
    if (!isValid) {
      return;
    }

    const formData = form.getValues();
    setIsSubmitting(true);

    try {
      const result = await saveFavorecido(toFavorecidoPayload(formData));
      toast.success(isEditMode ? 'Favorecido atualizado com sucesso' : 'Favorecido criado com sucesso');
      await queryClient.invalidateQueries({ queryKey: ['favorecidos', organizationId] });
      reset(formData);
      onSuccess?.(result);
    } catch (error) {
      showSaveError(error);
    } finally {
      setIsSubmitting(false);
    }
  }, [form, isEditMode, saveFavorecido, showSaveError, organizationId, queryClient, reset, onSuccess]);

  const resetForm = useCallback(() => {
    reset(getInitialValues());
  }, [reset, getInitialValues]);

  return {
    form: form as unknown as UseFormReturn<FavorecidoFormData>,
    isDirty,
    isSubmitting,
    onSubmit,
    resetForm,
  };
}
