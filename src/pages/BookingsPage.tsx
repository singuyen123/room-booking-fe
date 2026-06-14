import { FormEvent, useMemo, useState } from 'react';
import { useBookings, useCancelBooking, useCreateBooking, useLocations } from '@/hooks/queries';
import type { BookingFilters, BookingInput } from '@/api/endpoints';
import { getErrorMessage } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { BookingStatus, LocationType, type Booking, type Location } from '@/types';
import { useToast } from '@/components/Toast';
import { ConfirmDialog, Modal } from '@/components/Modal';
import { Badge, Button, Field, Input, Select, Textarea } from '@/components/ui';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/states';
import { formatDateTime, isoToLocalInput, localInputToISO } from '@/lib/format';
import { useI18n } from '@/i18n/I18nContext';

const PAGE_SIZE = 20;

export function BookingsPage() {
  const { t } = useI18n();
  const toast = useToast();

  const [status, setStatus] = useState<'' | BookingStatus>('');
  const [roomId, setRoomId] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  // Rooms for the filter / picker. MEMBER lacks access to /locations (403);
  // in that case the query errors and we fall back to a free-text room id.
  const roomsQuery = useLocations({ type: LocationType.ROOM });
  const rooms = roomsQuery.data ?? [];
  const roomsAvailable = !roomsQuery.isError && rooms.length > 0;

  const filters: BookingFilters = useMemo(
    () => ({
      status: status || undefined,
      roomId: roomId || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [status, roomId, page],
  );

  const { data, isLoading, error } = useBookings(filters);

  const cancel = useCancelBooking({
    onSuccess: () => {
      toast.success(t('booking.cancelled2'));
      setCancelling(null);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const roomName = (b: Booking) =>
    b.room?.name ?? rooms.find((r) => r.id === b.roomId)?.name ?? b.roomId.slice(0, 8);

  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <>
      <PageHeader
        title={t('booking.title')}
        subtitle={t('booking.subtitle')}
        actions={<Button onClick={() => setCreating(true)}>{t('booking.addBtn')}</Button>}
      />

      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="w-44">
          <label className="label">{t('common.status')}</label>
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as '' | BookingStatus);
              setPage(1);
            }}
          >
            <option value="">{t('common.all')}</option>
            <option value={BookingStatus.CONFIRMED}>{t('booking.confirmed')}</option>
            <option value={BookingStatus.CANCELLED}>{t('booking.cancelled')}</option>
          </Select>
        </div>
        {roomsAvailable && (
          <div className="w-56">
            <label className="label">{t('booking.filterRoom')}</label>
            <Select
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{t('booking.filterRoomAll')}</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState message={t('booking.empty')} />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">{t('booking.colTitle')}</th>
                <th className="px-4 py-3 font-medium">{t('booking.colRoom')}</th>
                <th className="px-4 py-3 font-medium">{t('booking.colTime')}</th>
                <th className="px-4 py-3 font-medium">{t('booking.colAttendees')}</th>
                <th className="px-4 py-3 font-medium">{t('common.status')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.data.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{b.title}</div>
                    <div className="text-xs text-slate-500">{b.organizer}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{roomName(b)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{formatDateTime(b.startTime)}</div>
                    <div className="text-xs text-slate-400">→ {formatDateTime(b.endTime)}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{b.attendeesCount}</td>
                  <td className="px-4 py-3">
                    {b.status === BookingStatus.CONFIRMED ? (
                      <Badge tone="green">{t('booking.confirmed')}</Badge>
                    ) : (
                      <Badge tone="red">{t('booking.cancelled')}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {b.status === BookingStatus.CONFIRMED && (
                      <Button
                        variant="ghost"
                        className="text-rose-600"
                        onClick={() => setCancelling(b)}
                      >
                        {t('booking.cancelBtn')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
            <span>{t('booking.results', { total, page: data.page, totalPages })}</span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('common.prev')}
              </Button>
              <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {creating && (
        <BookingFormModal
          rooms={rooms}
          roomsAvailable={roomsAvailable}
          onClose={() => setCreating(false)}
        />
      )}

      <ConfirmDialog
        open={!!cancelling}
        title={t('booking.cancelTitle')}
        message={t('booking.cancelMsg', { title: cancelling?.title ?? '' })}
        confirmLabel={t('booking.cancelConfirm')}
        loading={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id)}
        onClose={() => setCancelling(null)}
      />
    </>
  );
}

function BookingFormModal({
  rooms,
  roomsAvailable,
  onClose,
}: {
  rooms: Location[];
  roomsAvailable: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const { user } = useAuth();

  // Default to one hour starting at the next round hour.
  const defaultStart = useMemo(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() + 1);
    return isoToLocalInput(d.toISOString());
  }, []);
  const defaultEnd = useMemo(() => {
    const d = new Date();
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() + 2);
    return isoToLocalInput(d.toISOString());
  }, []);

  const [roomId, setRoomId] = useState(rooms[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const organizer = user?.email ?? '';
  const [attendeesCount, setAttendeesCount] = useState('1');
  const [start, setStart] = useState(defaultStart);
  const [end, setEnd] = useState(defaultEnd);
  const [notes, setNotes] = useState('');

  const create = useCreateBooking({
    onSuccess: () => {
      toast.success(t('booking.created'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const selectedRoom = rooms.find((r) => r.id === roomId);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!roomId) {
      toast.error(t('booking.pickRoomError'));
      return;
    }
    const body: BookingInput = {
      roomId,
      title: title.trim(),
      organizer: organizer.trim(),
      attendeesCount: Number(attendeesCount),
      startTime: localInputToISO(start),
      endTime: localInputToISO(end),
      notes: notes.trim() || null,
    };
    create.mutate(body);
  }

  return (
    <Modal
      open
      title={t('booking.formTitle')}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="booking-form" loading={create.isPending}>
            {t('booking.submit')}
          </Button>
        </>
      }
    >
      <form id="booking-form" onSubmit={onSubmit} className="space-y-4">
        <Field
          label={t('booking.room')}
          required
          hint={
            selectedRoom
              ? t('booking.roomHint', {
                  cap: selectedRoom.capacity ?? '?',
                  open: selectedRoom.openTime?.slice(0, 5) ?? '—',
                  close: selectedRoom.closeTime?.slice(0, 5) ?? '—',
                })
              : undefined
          }
        >
          {roomsAvailable ? (
            <Select value={roomId} onChange={(e) => setRoomId(e.target.value)} required>
              <option value="" disabled>
                {t('booking.pickRoom')}
              </option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                  {r.capacity ? ` (${t('loc.seats', { count: r.capacity })})` : ''}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder={t('booking.enterRoomId')}
              required
            />
          )}
        </Field>

        <Field label={t('booking.bookingTitle')} required>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required />
        </Field>

        <Field label={t('booking.organizer')} hint={t('booking.organizerHint')}>
          <Input value={organizer} disabled readOnly />
        </Field>

        <div className="grid grid-cols-3 gap-4">
          <Field label={t('booking.attendees')} required>
            <Input
              type="number"
              min={1}
              value={attendeesCount}
              onChange={(e) => setAttendeesCount(e.target.value)}
              required
            />
          </Field>
          <Field label={t('booking.start')} required>
            <Input
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </Field>
          <Field label={t('booking.end')} required>
            <Input
              type="datetime-local"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </Field>
        </div>

        <Field label={t('booking.notes')}>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={2000} />
        </Field>
      </form>
    </Modal>
  );
}
