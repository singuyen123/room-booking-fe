import { FormEvent, useState } from 'react';
import clsx from 'clsx';
import {
  useCreateLocation,
  useDeleteLocation,
  useDepartments,
  useLocationTree,
  useUpdateLocation,
} from '@/hooks/queries';
import type { LocationInput } from '@/api/endpoints';
import { getErrorMessage } from '@/api/client';
import { LocationType, WEEKDAY_ORDER, WeekDay, type Location } from '@/types';
import { useToast } from '@/components/Toast';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { Badge, Button, Field, Input, Select, Textarea } from '@/components/ui';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/states';
import { formatOpenDays, formatTime, weekDayLabel } from '@/lib/format';
import { useI18n } from '@/i18n/I18nContext';

const typeTones: Record<LocationType, 'blue' | 'amber' | 'green'> = {
  [LocationType.BUILDING]: 'blue',
  [LocationType.FLOOR]: 'amber',
  [LocationType.ROOM]: 'green',
};

/**
 * What type a new child of `parentType` must be (null parent => BUILDING).
 * ROOMs may nest inside ROOMs (e.g. a pod inside a hall), so a ROOM's child is
 * also a ROOM — matching the backend's ALLOWED_PARENT_TYPES invariant.
 */
function childTypeOf(parentType: LocationType | null): LocationType | null {
  if (parentType === null) return LocationType.BUILDING;
  if (parentType === LocationType.BUILDING) return LocationType.FLOOR;
  if (parentType === LocationType.FLOOR) return LocationType.ROOM;
  if (parentType === LocationType.ROOM) return LocationType.ROOM;
  return null;
}

interface FormPreset {
  type: LocationType;
  parentId: string | null;
  parentName?: string;
}

export function LocationsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { data, isLoading, error } = useLocationTree();
  // The tree endpoint returns only `departmentId` (no joined department), so
  // resolve owning-department names from the departments list for display.
  const { data: departments } = useDepartments();
  const deptName = (id: string | null) =>
    id ? departments?.find((d) => d.id === id)?.name : undefined;

  const [editing, setEditing] = useState<Location | null>(null);
  const [preset, setPreset] = useState<FormPreset | null>(null);
  const [deleting, setDeleting] = useState<Location | null>(null);

  const del = useDeleteLocation({
    onSuccess: (res) => {
      const removed = (res as { removedDescendants?: number })?.removedDescendants ?? 0;
      toast.success(removed > 0 ? t('loc.deletedWith', { count: removed }) : t('loc.deleted'));
      setDeleting(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <>
      <PageHeader
        title={t('loc.title')}
        subtitle={t('loc.subtitle')}
        actions={
          <Button onClick={() => setPreset({ type: LocationType.BUILDING, parentId: null })}>
            {t('loc.addBuilding')}
          </Button>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState message={t('loc.empty')} />
      ) : (
        <div className="card divide-y divide-slate-100">
          {data.map((node) => (
            <TreeNode
              key={node.id}
              node={node}
              depth={0}
              deptName={deptName}
              onAddChild={(parent) => {
                const ct = childTypeOf(parent.type);
                if (ct) setPreset({ type: ct, parentId: parent.id, parentName: parent.name });
              }}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      {(preset || editing) && (
        <LocationFormModal
          location={editing}
          preset={preset}
          onClose={() => {
            setPreset(null);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={t('loc.deleteTitle')}
        message={t('loc.deleteMsg', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        loading={del.isPending}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function TreeNode({
  node,
  depth,
  deptName,
  onAddChild,
  onEdit,
  onDelete,
}: {
  node: Location;
  depth: number;
  deptName: (id: string | null) => string | undefined;
  onAddChild: (parent: Location) => void;
  onEdit: (node: Location) => void;
  onDelete: (node: Location) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(depth < 1);
  const children = node.children ?? [];
  const hasChildren = children.length > 0;
  const childType = childTypeOf(node.type);
  const canAddChild = childType !== null;
  const department = node.department?.name ?? deptName(node.departmentId);

  return (
    <div>
      <div
        className="flex items-center gap-2 px-4 py-2.5 hover:bg-slate-50"
        style={{ paddingLeft: `${16 + depth * 22}px` }}
      >
        <button
          onClick={() => setOpen((o) => !o)}
          className={clsx(
            'flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-slate-600',
            !hasChildren && 'invisible',
          )}
          aria-label={open ? 'Collapse' : 'Expand'}
        >
          <svg
            className={clsx('h-4 w-4 transition-transform', open && 'rotate-90')}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
          </svg>
        </button>

        <Badge tone={typeTones[node.type]}>{t(`locType.${node.type}`)}</Badge>
        <span className="font-medium text-slate-800">{node.name}</span>

        {node.type === LocationType.ROOM && (
          <span className="text-xs text-slate-500">
            · {t('loc.seats', { count: node.capacity ?? '?' })} · {formatTime(node.openTime)}–
            {formatTime(node.closeTime)} · {formatOpenDays(node.openDays)}
          </span>
        )}
        {node.type === LocationType.ROOM && department && (
          <Badge tone="violet">{department}</Badge>
        )}
        {!node.isActive && <Badge tone="slate">{t('common.inactive')}</Badge>}

        <div className="ml-auto flex items-center gap-1">
          {canAddChild && childType && (
            <Button variant="ghost" onClick={() => onAddChild(node)}>
              + {childType === LocationType.FLOOR ? t('loc.addFloor') : t('loc.addRoom')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => onEdit(node)}>
            {t('common.edit')}
          </Button>
          <Button variant="ghost" className="text-rose-600" onClick={() => onDelete(node)}>
            {t('common.delete')}
          </Button>
        </div>
      </div>

      {open &&
        children.map((child) => (
          <TreeNode
            key={child.id}
            node={child}
            depth={depth + 1}
            deptName={deptName}
            onAddChild={onAddChild}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
    </div>
  );
}

function LocationFormModal({
  location,
  preset,
  onClose,
}: {
  location: Location | null;
  preset: FormPreset | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const { data: departments } = useDepartments();
  const isEdit = !!location;
  const type = location?.type ?? preset!.type;
  const isRoom = type === LocationType.ROOM;
  const typeLabel = t(`locType.${type}`);

  const [name, setName] = useState(location?.name ?? '');
  const [description, setDescription] = useState(location?.description ?? '');
  const [capacity, setCapacity] = useState(location?.capacity?.toString() ?? '');
  const [openTime, setOpenTime] = useState(location?.openTime ? location.openTime.slice(0, 5) : '');
  const [closeTime, setCloseTime] = useState(
    location?.closeTime ? location.closeTime.slice(0, 5) : '',
  );
  const [openDays, setOpenDays] = useState<WeekDay[]>(location?.openDays ?? []);
  const [restrictDays, setRestrictDays] = useState<boolean>(!!location?.openDays);
  const [departmentId, setDepartmentId] = useState(location?.departmentId ?? '');
  const [isActive, setIsActive] = useState(location?.isActive ?? true);

  const create = useCreateLocation({
    onSuccess: () => {
      toast.success(t('loc.created', { type: typeLabel.toLowerCase() }));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const update = useUpdateLocation({
    onSuccess: () => {
      toast.success(t('loc.updated'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
  const pending = create.isPending || update.isPending;

  function toggleDay(day: WeekDay) {
    setOpenDays((days) => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day]));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const days = restrictDays ? WEEKDAY_ORDER.filter((d) => openDays.includes(d)) : null;

    if (restrictDays && days && days.length === 0) {
      toast.error(t('loc.pickOneDay'));
      return;
    }

    if (isEdit && location) {
      const body: Partial<LocationInput> = {
        name: name.trim(),
        description: description.trim() || null,
        isActive,
      };
      if (isRoom) {
        body.capacity = capacity ? Number(capacity) : undefined;
        body.openTime = openTime || null;
        body.closeTime = closeTime || null;
        body.openDays = days;
        body.departmentId = departmentId || null;
      } else {
        body.openDays = days;
      }
      update.mutate({ id: location.id, body });
    } else {
      const body: LocationInput = {
        name: name.trim(),
        type,
        parentId: preset!.parentId,
        description: description.trim() || null,
        isActive,
        openDays: days,
      };
      if (isRoom) {
        body.capacity = capacity ? Number(capacity) : undefined;
        body.openTime = openTime || null;
        body.closeTime = closeTime || null;
        body.departmentId = departmentId || null;
      }
      create.mutate(body);
    }
  }

  const title = isEdit
    ? t('loc.formEdit', { type: typeLabel.toLowerCase() })
    : preset?.parentName
      ? t('loc.formAddInto', { type: typeLabel.toLowerCase(), parent: preset.parentName })
      : t('loc.formAdd', { type: typeLabel.toLowerCase() });

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="loc-form" loading={pending}>
            {isEdit ? t('common.save') : t('common.create')}
          </Button>
        </>
      }
    >
      <form id="loc-form" onSubmit={onSubmit} className="space-y-4">
        <Field label={t('common.name')} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required />
        </Field>
        <Field label={t('common.description')}>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={2000}
          />
        </Field>

        {isRoom && (
          <>
            <div className="grid grid-cols-3 gap-4">
              <Field label={t('loc.capacity')} required={!isEdit}>
                <Input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  required={!isEdit}
                />
              </Field>
              <Field label={t('loc.openTime')}>
                <Input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} />
              </Field>
              <Field label={t('loc.closeTime')}>
                <Input
                  type="time"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                />
              </Field>
            </div>
            <Field label={t('loc.owningDept')} hint={t('loc.owningDeptHint')}>
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">{t('loc.noneDept')}</option>
                {departments?.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}

        <div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={restrictDays}
              onChange={(e) => setRestrictDays(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-300"
            />
            {t('loc.restrictDays')}
          </label>
          <p className="mt-1 text-xs text-slate-500">{t('loc.restrictDaysHint')}</p>
          {restrictDays && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WEEKDAY_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={clsx(
                    'rounded-md border px-3 py-1.5 text-sm font-medium transition',
                    openDays.includes(d)
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {weekDayLabel(d)}
                </button>
              ))}
            </div>
          )}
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
