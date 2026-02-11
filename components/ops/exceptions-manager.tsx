'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import {
  createException,
  updateException,
  deleteException,
} from '@/lib/actions/ops.actions';
import type { BookingAvailabilityException } from '@/lib/types/booking.types';

function formatTime24to12(time24: string | null): string {
  if (!time24) return '---';
  const [hours, minutes] = time24.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

interface ExceptionsManagerProps {
  initialExceptions: BookingAvailabilityException[];
}

const emptyForm = {
  date: '',
  type: 'blackout',
  allDay: true,
  startTime: '',
  endTime: '',
  reason: '',
};

export function ExceptionsManager({
  initialExceptions,
}: ExceptionsManagerProps) {
  const [exceptions, setExceptions] = useState(initialExceptions);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openCreate() {
    setForm(emptyForm);
    setEditingId(null);
    setError(null);
    setOpen(true);
  }

  function openEdit(exception: BookingAvailabilityException) {
    setForm({
      date: exception.date,
      type: exception.type,
      allDay: exception.allDay,
      startTime: exception.startTime?.slice(0, 5) ?? '',
      endTime: exception.endTime?.slice(0, 5) ?? '',
      reason: exception.reason ?? '',
    });
    setEditingId(exception.id);
    setError(null);
    setOpen(true);
  }

  async function handleSubmit() {
    setLoading(true);
    setError(null);

    if (!form.date) {
      setError('Date is required.');
      setLoading(false);
      return;
    }

    if (!form.allDay && (!form.startTime || !form.endTime)) {
      setError('Start and end times are required for partial-day exceptions.');
      setLoading(false);
      return;
    }

    const payload = {
      date: form.date,
      type: form.type,
      allDay: form.allDay,
      startTime: form.allDay ? null : form.startTime + ':00',
      endTime: form.allDay ? null : form.endTime + ':00',
      reason: form.reason.trim() || null,
    };

    if (editingId !== null) {
      const result = await updateException(editingId, payload);
      if (result.success) {
        setExceptions((prev) =>
          prev
            .map((e) => (e.id === editingId ? result.data : e))
            .sort((a, b) => a.date.localeCompare(b.date))
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    } else {
      const result = await createException(payload);
      if (result.success) {
        setExceptions((prev) =>
          [...prev, result.data].sort((a, b) => a.date.localeCompare(b.date))
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    }
    setLoading(false);
  }

  async function handleDelete(id: number) {
    const result = await deleteException(id);
    if (result.success) {
      setExceptions((prev) => prev.filter((e) => e.id !== id));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg text-foreground">
            Blackout Exceptions
          </h2>
          <p className="text-sm text-muted-foreground">
            Add date-specific overrides to block or customize availability.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={openCreate}
              size="sm"
              className="gap-1.5 bg-foreground text-background hover:bg-foreground/90"
            >
              <Plus className="size-4" />
              Add Exception
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingId !== null ? 'Edit Exception' : 'New Exception'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="exc-date">Date</Label>
                <Input
                  id="exc-date"
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="exc-type">Type</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm({ ...form, type: v })}
                >
                  <SelectTrigger id="exc-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blackout">Blackout</SelectItem>
                    <SelectItem value="customHours">Custom Hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="exc-allday"
                  checked={form.allDay}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, allDay: checked })
                  }
                />
                <Label htmlFor="exc-allday">All Day</Label>
              </div>
              {!form.allDay && (
                <div className="flex gap-4">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Label htmlFor="exc-start">Start Time</Label>
                    <Input
                      id="exc-start"
                      type="time"
                      value={form.startTime}
                      onChange={(e) =>
                        setForm({ ...form, startTime: e.target.value })
                      }
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Label htmlFor="exc-end">End Time</Label>
                    <Input
                      id="exc-end"
                      type="time"
                      value={form.endTime}
                      onChange={(e) =>
                        setForm({ ...form, endTime: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="exc-reason">Reason</Label>
                <Textarea
                  id="exc-reason"
                  placeholder="Optional reason for this exception"
                  value={form.reason}
                  onChange={(e) =>
                    setForm({ ...form, reason: e.target.value })
                  }
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="sm">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={loading}
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                {loading ? 'Saving...' : editingId !== null ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs uppercase tracking-wider">Date</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Type</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Scope</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Time Range</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Reason</TableHead>
              <TableHead className="text-right text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {exceptions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                  No exceptions yet. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              exceptions.map((exception) => (
                <TableRow key={exception.id}>
                  <TableCell className="font-mono text-sm">
                    {exception.date}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        exception.type === 'blackout'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-blue-200 bg-blue-50 text-blue-700'
                      }
                    >
                      {exception.type === 'blackout'
                        ? 'Blackout'
                        : 'Custom Hours'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {exception.allDay ? 'All Day' : 'Partial'}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {exception.allDay
                      ? '---'
                      : `${formatTime24to12(exception.startTime)} - ${formatTime24to12(exception.endTime)}`}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                    {exception.reason || '---'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => openEdit(exception)}
                      >
                        <Pencil className="size-3.5" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                            <span className="sr-only">Delete</span>
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Delete exception?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently remove the exception for{' '}
                              {exception.date}. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(exception.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
