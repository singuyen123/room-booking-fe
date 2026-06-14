import { FormEvent, useState } from 'react';
import {
  useCreateUser,
  useDeleteUser,
  useDepartments,
  useUpdateUser,
  useUsers,
} from '@/hooks/queries';
import type { UserInput } from '@/api/endpoints';
import { getErrorMessage } from '@/api/client';
import { UserRole, type User } from '@/types';
import { useToast } from '@/components/Toast';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { Badge, Button, Field, Input, Select } from '@/components/ui';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/states';
import { useI18n } from '@/i18n/I18nContext';

const roleTones: Record<UserRole, 'violet' | 'blue' | 'slate'> = {
  [UserRole.ADMIN]: 'violet',
  [UserRole.MANAGER]: 'blue',
  [UserRole.MEMBER]: 'slate',
};

export function UsersPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, isLoading, error } = useUsers();
  const { data: departments } = useDepartments();

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);

  const del = useDeleteUser({
    onSuccess: () => {
      toast.success(t('user.deleted'));
      setDeleting(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deptName = (id: string | null) =>
    id ? departments?.find((d) => d.id === id)?.name ?? '—' : '—';

  return (
    <>
      <PageHeader
        title={t('user.title')}
        subtitle={t('user.subtitle')}
        actions={<Button onClick={() => setCreating(true)}>{t('user.addBtn')}</Button>}
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState message={t('user.empty')} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">{t('common.name')}</th>
                <th className="px-4 py-3 font-medium">{t('auth.email')}</th>
                <th className="px-4 py-3 font-medium">{t('user.colRole')}</th>
                <th className="px-4 py-3 font-medium">{t('user.colDept')}</th>
                <th className="px-4 py-3 font-medium">{t('common.status')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge tone={roleTones[u.role]}>{t(`role.${u.role}`)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{deptName(u.departmentId)}</td>
                  <td className="px-4 py-3">
                    {u.isActive ? (
                      <Badge tone="green">{t('common.active')}</Badge>
                    ) : (
                      <Badge tone="slate">{t('common.inactive')}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" onClick={() => setEditing(u)}>
                        {t('common.edit')}
                      </Button>
                      <Button variant="ghost" className="text-rose-600" onClick={() => setDeleting(u)}>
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
        <UserFormModal
          user={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={t('user.deleteTitle')}
        message={t('user.deleteMsg', { name: deleting?.name ?? '', email: deleting?.email ?? '' })}
        confirmLabel={t('common.delete')}
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function UserFormModal({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const { data: departments } = useDepartments();
  const isEdit = !!user;

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(user?.role ?? UserRole.MEMBER);
  const [departmentId, setDepartmentId] = useState(user?.departmentId ?? '');
  const [isActive, setIsActive] = useState(user?.isActive ?? true);

  const create = useCreateUser({
    onSuccess: () => {
      toast.success(t('user.created'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const update = useUpdateUser({
    onSuccess: () => {
      toast.success(t('user.updated'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const pending = create.isPending || update.isPending;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const base: UserInput = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || null,
      role,
      departmentId: departmentId || null,
      isActive,
    };
    if (isEdit && user) {
      const body: Partial<UserInput> = { ...base };
      if (password) body.password = password;
      update.mutate({ id: user.id, body });
    } else {
      create.mutate({ ...base, password });
    }
  }

  return (
    <Modal
      open
      title={isEdit ? t('user.formEdit') : t('user.formAdd')}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="user-form" loading={pending}>
            {isEdit ? t('common.save') : t('common.create')}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} className="space-y-4">
        <Field label={t('user.fullName')} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required />
        </Field>
        <Field label={t('auth.email')} required>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={180}
            required
          />
        </Field>
        <Field label={t('user.phone')}>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+84 901 234 567" />
        </Field>
        <Field
          label={isEdit ? t('user.passwordNew') : t('auth.password')}
          required={!isEdit}
          hint={isEdit ? t('user.hintEditPwd') : t('user.hintNewPwd')}
        >
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required={!isEdit}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('user.colRole')}>
            <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              {Object.values(UserRole).map((r) => (
                <option key={r} value={r}>
                  {t(`role.${r}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('user.colDept')}>
            <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
              <option value="">{t('common.none')}</option>
              {departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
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
