/**
 * Same limit as the backend `pix_key` column: an e-mail key (77 characters) is
 * the longest of the five Pix key types.
 */
export const PIX_KEY_MAX_LENGTH = 77;

export const LINKED_EXPENSES_ERROR_MESSAGE =
  'Não é possível excluir este favorecido pois existem despesas vinculadas a ele';
