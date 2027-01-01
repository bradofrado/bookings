'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { formatPrice } from '@/lib/utils';
import {
  createService,
  updateService,
  deleteService,
  reorderServices,
} from '@/lib/actions/ops.actions';
import type { BookingService } from '@/lib/types/booking.types';
import {
  gallerySpots,
  isGallerySpotKey,
  type GallerySpotKey,
} from '@/lib/photos/spots';
import { isServicePage, servicePages } from '@/lib/services/pages';
import { DraggableList } from '@/components/ui/draggable-list';

interface ServicesManagerProps {
  initialServices: BookingService[];
  /** Galleries with a visible photo. */
  galleriesWithPhotos: GallerySpotKey[];
}

// A select item cannot have an empty value.
const NO_PAGE = 'none';

const emptyForm = {
  value: '',
  label: '',
  description: '',
  price: '',
  duration: '',
  page: NO_PAGE,
  hideUntilPhotos: false,
  requiresGallery: '',
  isActive: true,
  displayOrder: '0',
};

export function ServicesManager({
  initialServices,
  galleriesWithPhotos,
}: ServicesManagerProps) {
  const [services, setServices] = useState(initialServices);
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

  function openEdit(service: BookingService) {
    setForm({
      value: service.value,
      label: service.label,
      description: service.description ?? '',
      price: String(service.price / 100),
      duration: String(service.duration),
      page: service.page ?? NO_PAGE,
      hideUntilPhotos: service.requiresGallery !== null,
      requiresGallery: service.requiresGallery ?? '',
      isActive: service.isActive,
      displayOrder: String(service.displayOrder),
    });
    setEditingId(service.id);
    setError(null);
    setOpen(true);
  }

  async function handleSubmit() {
    setLoading(true);
    setError(null);

    const requiresGallery = isGallerySpotKey(form.requiresGallery)
      ? form.requiresGallery
      : null;
    if (form.hideUntilPhotos && !requiresGallery) {
      setError('Choose the gallery that needs photos.');
      setLoading(false);
      return;
    }

    const payload = {
      value: form.value.trim(),
      label: form.label.trim(),
      description: form.description.trim() || null,
      price: Math.round(parseFloat(form.price) * 100),
      duration: parseInt(form.duration, 10),
      page: isServicePage(form.page) ? form.page : null,
      requiresGallery: form.hideUntilPhotos ? requiresGallery : null,
      isActive: form.isActive,
      displayOrder: parseInt(form.displayOrder, 10) || 0,
    };

    if (
      !payload.value ||
      !payload.label ||
      isNaN(payload.price) ||
      isNaN(payload.duration)
    ) {
      setError('Please fill in all required fields with valid values.');
      setLoading(false);
      return;
    }

    if (editingId !== null) {
      const result = await updateService(editingId, payload);
      if (result.success) {
        setServices((prev) =>
          prev.map((s) => (s.id === editingId ? result.data : s))
        );
        setOpen(false);
      } else {
        setError(result.error);
      }
    } else {
      const result = await createService(payload);
      if (result.success) {
        setServices((prev) =>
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
    const result = await deleteService(id);
    if (result.success) {
      setServices((prev) => prev.filter((s) => s.id !== id));
    }
  }

  async function handleReorder(reorderedServices: BookingService[]) {
    setServices(reorderedServices);

    const updates = reorderedServices.map((service, index) => ({
      id: service.id,
      displayOrder: index,
    }));

    const result = await reorderServices(updates);
    if (!result.success) {
      setServices(services);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg text-foreground">Services</h2>
          <p className="text-sm text-muted-foreground">
            Manage the photography services offered to clients.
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
              Add Service
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">
                {editingId !== null ? 'Edit Service' : 'New Service'}
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              {error && <p className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="svc-value">Slug / Value</Label>
                <Input
                  id="svc-value"
                  placeholder="e.g. brand-shoot"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="svc-label">Display Label</Label>
                <Input
                  id="svc-label"
                  placeholder="e.g. Brand Shoot"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="svc-desc">Description</Label>
                <Textarea
                  id="svc-desc"
                  placeholder="Brief description of the service"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  rows={2}
                />
              </div>
              <div className="flex gap-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="svc-price">Price ($)</Label>
                  <Input
                    id="svc-price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="150"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="svc-dur">Duration (min)</Label>
                  <Input
                    id="svc-dur"
                    type="number"
                    min="1"
                    placeholder="60"
                    value={form.duration}
                    onChange={(e) =>
                      setForm({ ...form, duration: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="svc-page">Page</Label>
                <Select
                  value={form.page}
                  onValueChange={(page) => setForm({ ...form, page })}
                >
                  <SelectTrigger id="svc-page" aria-describedby="svc-page-hint">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {servicePages.map(({ key, label }) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                    <SelectItem value={NO_PAGE}>None</SelectItem>
                  </SelectContent>
                </Select>
                <p id="svc-page-hint" className="text-xs text-muted-foreground">
                  A service with no page appears only on the contact form.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id="svc-hide"
                    checked={form.hideUntilPhotos}
                    onCheckedChange={(hideUntilPhotos) =>
                      setForm({ ...form, hideUntilPhotos })
                    }
                  />
                  <Label htmlFor="svc-hide">
                    Hide until its gallery has photos
                  </Label>
                </div>
                {form.hideUntilPhotos && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="svc-gallery">Gallery</Label>
                    <Select
                      value={form.requiresGallery}
                      onValueChange={(requiresGallery) =>
                        setForm({ ...form, requiresGallery })
                      }
                    >
                      <SelectTrigger id="svc-gallery">
                        <SelectValue placeholder="Choose a gallery" />
                      </SelectTrigger>
                      <SelectContent>
                        {gallerySpots.map(({ key, label }) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
              <div className="flex gap-4">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="svc-order">Display Order</Label>
                  <Input
                    id="svc-order"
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
                    id="svc-active"
                    checked={form.isActive}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, isActive: checked })
                    }
                  />
                  <Label htmlFor="svc-active">Active</Label>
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
              <TableHead className="text-xs uppercase tracking-wider">
                Order
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Label
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Slug
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Price
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Duration
              </TableHead>
              <TableHead className="text-xs uppercase tracking-wider">
                Page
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
            {services.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No services yet. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              <DraggableList
                items={services}
                onReorder={handleReorder}
                getItemId={(service) => service.id}
                renderItem={(service, options) => (
                  <TableRow {...options.attributes}>
                    <TableCell className="font-mono text-sm">
                      {options.button}
                    </TableCell>
                    <TableCell className="font-medium">
                      {service.label}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {service.value}
                    </TableCell>
                    <TableCell>{formatPrice(service.price)}</TableCell>
                    <TableCell>{service.duration} min</TableCell>
                    <TableCell>
                      {servicePages.find(({ key }) => key === service.page)
                        ?.label ?? 'Contact form only'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={service.isActive ? 'default' : 'secondary'}
                        className={
                          service.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                            : ''
                        }
                      >
                        {service.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      {service.isActive &&
                        service.requiresGallery &&
                        !galleriesWithPhotos.includes(
                          service.requiresGallery
                        ) && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Hidden: no photos yet
                          </p>
                        )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          onClick={() => openEdit(service)}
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
                                Delete service?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently delete &quot;
                                {service.label}&quot;. This action cannot be
                                undone and may fail if existing bookings
                                reference this service.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(service.id)}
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
