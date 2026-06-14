import { FormEvent, useState } from 'react';
import {
  useCreateDepartment,
  useDeleteDepartment,
  useDepartments,
  useUpdateDepartment,
} from '@/hooks/queries';
import type { DepartmentInput } from '@/api/endpoints';
import { getErrorMessage } from '@/api/client';
import type { Department } from '@/types';
import { useToast } from '@/components/Toast';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { Badge, Button, Field, Input, Textarea } from '@/components/ui';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/states';
import { formatDate } from '@/lib/format';
import { useI18n } from '@/i18n/I18nContext';

export function DepartmentsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, isLoading, error } = useDepartments();

  const [editing, setEditing] = useState<Department | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Department | null>(null);

  const del = useDeleteDepartment({
    onSuccess: () => {
      toast.success(t('dept.deleted'));
      setDeleting(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <>
      <PageHeader
        title={t('dept.title')}
        subtitle={t('dept.subtitle')}
        actions={<Button onClick={() => setCreating(true)}>{t('dept.addBtn')}</Button>}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState message={t('dept.empty')} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">{t('common.name')}</th>
                <th className="px-4 py-3 font-medium">{t('common.description')}</th>
                <th className="px-4 py-3 font-medium">{t('common.status')}</th>
                <th className="px-4 py-3 font-medium">{t('common.createdAt')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{d.name}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-slate-500">
                    {d.description || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {d.isActive ? (
                      <Badge tone="green">{t('common.active')}</Badge>
                    ) : (
                      <Badge tone="slate">{t('common.inactive')}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(d.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" onClick={() => setEditing(d)}>
                        {t('common.edit')}
                      </Button>
                      <Button variant="ghost" className="text-rose-600" onClick={() => setDeleting(d)}>
                        {t('common.delete')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(creating || editing) && (
        <DepartmentFormModal
          department={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={t('dept.deleteTitle')}
        message={t('dept.deleteMsg', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function DepartmentFormModal({
  department,
  onClose,
}: {
  department: Department | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const isEdit = !!department;
  const [name, setName] = useState(department?.name ?? '');
  const [description, setDescription] = useState(department?.description ?? '');
  const [isActive, setIsActive] = useState(department?.isActive ?? true);

  const create = useCreateDepartment({
    onSuccess: () => {
      toast.success(t('dept.created'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const update = useUpdateDepartment({
    onSuccess: () => {
      toast.success(t('dept.updated'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const pending = create.isPending || update.isPending;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body: DepartmentInput = {
      name: name.trim(),
      description: description.trim() || null,
      isActive,
    };
    if (isEdit && department) update.mutate({ id: department.id, body });
    else create.mutate(body);
  }

  return (
    <Modal
      open
      title={isEdit ? t('dept.formEdit') : t('dept.formAdd')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="dept-form" loading={pending}>
            {isEdit ? t('common.save') : t('common.create')}
          </Button>
        </>
      }
    >
      <form id="dept-form" onSubmit={onSubmit} className="space-y-4">
        <Field label={t('common.name')} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} required />
        </Field>
        <Field label={t('common.description')}>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={2000}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-300"
          />
          {t('common.isActive')}
        </label>
      </form>
    </Modal>
  );
}
