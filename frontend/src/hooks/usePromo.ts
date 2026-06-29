import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { promoApi, type CreatePromoPayload, type ValidatePromoPayload } from '../api/promo.api';
import type { Promo } from '../types';

export const usePromos = () =>
  useQuery({ queryKey: ['promos'], queryFn: promoApi.getAll });

export const useActivePromos = () =>
  useQuery({ queryKey: ['promos', 'active'], queryFn: promoApi.getActive });

export const usePromo = (id: string) =>
  useQuery({ queryKey: ['promos', id], queryFn: () => promoApi.getById(id), enabled: !!id });

export const useCreatePromo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePromoPayload) => promoApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promos'] }),
  });
};

export const useUpdatePromo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CreatePromoPayload> }) =>
      promoApi.update(id, payload),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ['promos'] });
      qc.invalidateQueries({ queryKey: ['promos', id] });
    },
  });
};

export const useDeletePromo = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => promoApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promos'] }),
  });
};

export const useValidatePromo = () =>
  useMutation({
    mutationFn: (payload: ValidatePromoPayload) => promoApi.validate(payload),
  });

export const useValidatePromoForKasir = () =>
  useMutation({
    mutationFn: ({ promoId, items }: { promoId: string; items: ValidatePromoPayload['items'] }) =>
      promoApi.validateForKasir(promoId, items),
  });

export { type Promo };
