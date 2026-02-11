'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  createLocation,
  updateLocation,
  deleteLocation,
  reorderLocations,
} from '@/lib/actions/ops.actions';
import type { BookingLocation } from '@/lib/types/booking.types';
import { UploadImageDialog } from '../upload/upload-image-dialog';
import Image from 'next/image';
import { DraggableList } from '@/components/ui/draggable-list';

interface LocationsManagerProps {
  initialLocations: BookingLocation[];
  uploadedImages: string[];
}

const emptyForm = {
  value: '',
  name: '',
  imageUrl: '',
  address: '',
  isActive: true,
  displayOrder: '0',
};

export function LocationsManager({
  initialLocations,
  uploadedImages,
}: LocationsManagerProps) {
  const [locations, setLocations] = useState(initialLocations);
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

  function openEdit(location: BookingLocation) {
    setForm({
      value: location.value,
      name: location.name,
      imageUrl: location.imageUrl ?? '',
      address: location.address ?? '',
      isActive: location.isActive,
      displayOrder: String(location.displayOrder),
    });
    setEditingId(location.id);
    setError(null);
    setOpen(true);
  }

  async function handleSubmit() {
    setLoading(true);
    setError(null);

    const payload = {
      value: form.value.trim(),
      name: form.name.trim(),
      imageUrl: form.imageUrl.trim() || null,
      address: form.address.trim() || null,
      isActive: form.isActive,
      displayOrder: parseInt(form.displayOrder, 10) || 0,
    };

    if (!payload.value || !payload.name) {
      setError('Slug and name are required.');
      setLoading(false);
      return;
    }

    if (editingId !== null) {
      const result = await updateLocation(editingId, payload);
      if (result.success) {
        setLocations((prev) =>
          prev.map((l) => (l.id === editingId ? result.data : l))
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    } else {
      const result = await createLocation(payload);
      if (result.success) {
        setLocations((prev) =>
          [...prev, result.data].sort((a, b) => a.displayOrder - b.displayOrder)
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    }
    setLoading(false);
  }

  async function handleDelete(id: number) {
    const result = await deleteLocation(id);
    if (result.success) {
      setLocations((prev) => prev.filter((l) => l.id !== id));
    }
  }

  async function handleReorder(reorderedLocations: BookingLocation[]) {
    const updates = reorderedLocations.map((location, index) => ({
      ...location,
      displayOrder: index,
    }));

    setLocations(updates);

    const result = await reorderLocations(
      updates.map((l) => ({ id: l.id, displayOrder: l.displayOrder }))
    );
    if (!result.success) {
      setLocations(locations);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg text-foreground">Locations</h2>
          <p className="text-sm text-muted-foreground">
            Manage shoot locations available for booking.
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
              Add Location
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingId !== null ? 'Edit Location' : 'New Location'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="loc-value">Slug / Value</Label>
                <Input
                  id="loc-value"
                  placeholder="e.g. tibble-fork"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="loc-name">Display Name</Label>
                <Input
                  id="loc-name"
                  placeholder="e.g. Tibble Fork Reservoir"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="loc-image">Image URL</Label>
                <Input
                  id="loc-image"
                  placeholder="/images/locations/photo.jpeg"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                />
                <UploadImageDialog
                  uploadedImages={uploadedImages}
                  selectImage={(imageUrl) =>
                    setForm({ ...form, imageUrl: imageUrl })
                  }
                >
                  Upload Image
                </UploadImageDialog>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="loc-address">Address</Label>
                <Input
                  id="loc-address"
                  placeholder="Full address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </div>
              <div className="flex gap-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="loc-order">Display Order</Label>
                  <Input
                    id="loc-order"
                    type="number"
                    min="0"
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm({ ...form, displayOrder: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-1 items-end gap-2 pb-0.5">
                  <Switch
                    id="loc-active"
                    checked={form.isActive}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, isActive: checked })
                    }
                  />
                  <Label htmlFor="loc-active">Active</Label>
                </div>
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
                {loading
                  ? 'Saving...'
                  : editingId !== null
                  ? 'Update'
                  : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs uppercase tracking-wider"></TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Name
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Slug
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Address
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Status
              </TableHead>
              <TableHead className="text-right text-xs uppercase tracking-wider">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {locations.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No locations yet. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              <DraggableList
                items={locations}
                onReorder={handleReorder}
                getItemId={(location) => location.id}
                renderItem={(location, { button, attributes }) => (
                  <TableRow {...attributes}>
                    <TableCell className="font-mono text-sm">
                      {button}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {location.imageUrl && (
                          <Image
                            className="size-10 rounded-md object-cover"
                            src={location.imageUrl}
                            alt={location.name}
                            width={100}
                            height={100}
                          />
                        )}
                        {location.name}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {location.value}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                      {location.address || '---'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={location.isActive ? 'default' : 'secondary'}
                        className={
                          location.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                            : ''
                        }
                      >
                        {location.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => openEdit(location)}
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
                                Delete location?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete &quot;
                                {location.name}
                                &quot;. This action cannot be undone and may
                                fail if existing bookings reference this
                                location.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(location.id)}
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
                )}
              />
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
