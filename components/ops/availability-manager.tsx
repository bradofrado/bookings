'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  createAvailability,
  updateAvailability,
  deleteAvailability,
} from '@/lib/actions/ops.actions';
import type { BookingAvailability } from '@/lib/types/booking.types';

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function formatTime24to12(time24: string): string {
  const [hours, minutes] = time24.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

interface AvailabilityManagerProps {
  initialAvailability: BookingAvailability[];
}

const emptyForm = {
  dayOfWeek: '1',
  startTime: '07:00',
  endTime: '08:00',
  effectiveFrom: '',
  effectiveUntil: '',
  isActive: true,
};

export function AvailabilityManager({
  initialAvailability,
}: AvailabilityManagerProps) {
  const [slots, setSlots] = useState(initialAvailability);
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

  function openEdit(slot: BookingAvailability) {
    setForm({
      dayOfWeek: String(slot.dayOfWeek),
      startTime: slot.startTime.slice(0, 5),
      endTime: slot.endTime.slice(0, 5),
      effectiveFrom: slot.effectiveFrom ?? '',
      effectiveUntil: slot.effectiveUntil ?? '',
      isActive: slot.isActive,
    });
    setEditingId(slot.id);
    setError(null);
    setOpen(true);
  }

  async function handleSubmit() {
    setLoading(true);
    setError(null);

    const payload = {
      dayOfWeek: parseInt(form.dayOfWeek, 10),
      startTime: form.startTime + ':00',
      endTime: form.endTime + ':00',
      effectiveFrom: form.effectiveFrom || null,
      effectiveUntil: form.effectiveUntil || null,
      isActive: form.isActive,
    };

    if (payload.startTime >= payload.endTime) {
      setError('End time must be after start time.');
      setLoading(false);
      return;
    }

    if (editingId !== null) {
      const result = await updateAvailability(editingId, payload);
      if (result.success) {
        setSlots((prev) =>
          prev
            .map((s) => (s.id === editingId ? result.data : s))
            .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    } else {
      const result = await createAvailability(payload);
      if (result.success) {
        setSlots((prev) =>
          [...prev, result.data].sort(
            (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)
          )
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    }
    setLoading(false);
  }

  async function handleDelete(id: number) {
    const result = await deleteAvailability(id);
    if (result.success) {
      setSlots((prev) => prev.filter((s) => s.id !== id));
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg text-foreground">Availability</h2>
          <p className="text-sm text-muted-foreground">
            Configure recurring weekly time slots when bookings can be made.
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
              Add Slot
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingId !== null ? 'Edit Availability Slot' : 'New Availability Slot'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="avail-day">Day of Week</Label>
                <Select
                  value={form.dayOfWeek}
                  onValueChange={(v) =>
                    setForm({ ...form, dayOfWeek: v })
                  }
                >
                  <SelectTrigger id="avail-day">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_NAMES.map((name, idx) => (
                      <SelectItem key={idx} value={String(idx)}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="avail-start">Start Time</Label>
                  <Input
                    id="avail-start"
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="avail-end">End Time</Label>
                  <Input
                    id="avail-end"
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="avail-from">Effective From</Label>
                  <Input
                    id="avail-from"
                    type="date"
                    value={form.effectiveFrom}
                    onChange={(e) =>
                      setForm({ ...form, effectiveFrom: e.target.value })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave blank for no start limit
                  </p>
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="avail-until">Effective Until</Label>
                  <Input
                    id="avail-until"
                    type="date"
                    value={form.effectiveUntil}
                    onChange={(e) =>
                      setForm({ ...form, effectiveUntil: e.target.value })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave blank for no end limit
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="avail-active"
                  checked={form.isActive}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, isActive: checked })
                  }
                />
                <Label htmlFor="avail-active">Active</Label>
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
              <TableHead className="text-xs uppercase tracking-wider">Day</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Start</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">End</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Effective From</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Effective Until</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-right text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {slots.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-sm text-muted-foreground">
                  No availability slots yet. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              slots.map((slot) => (
                <TableRow key={slot.id}>
                  <TableCell className="font-medium">
                    {DAY_NAMES[slot.dayOfWeek]}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {formatTime24to12(slot.startTime)}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {formatTime24to12(slot.endTime)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {slot.effectiveFrom || '---'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {slot.effectiveUntil || '---'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={slot.isActive ? 'default' : 'secondary'}
                      className={
                        slot.isActive
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                          : ''
                      }
                    >
                      {slot.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => openEdit(slot)}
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
                            <AlertDialogTitle>Delete availability slot?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently remove the {DAY_NAMES[slot.dayOfWeek]}{' '}
                              {formatTime24to12(slot.startTime)} - {formatTime24to12(slot.endTime)}{' '}
                              slot. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(slot.id)}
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
