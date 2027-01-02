'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { formatPrice } from '@/lib/utils';
import { updateBookingStatus } from '@/lib/actions/ops.actions';
import type { BookingRequestWithDetails } from '@/lib/types/booking.types';
import { Eye } from 'lucide-react';

interface BookingsManagerProps {
  initialBookings: BookingRequestWithDetails[];
}

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  confirmed: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  cancelled: 'bg-red-100 text-red-800 hover:bg-red-100',
  completed: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
};

function formatTimeSlot(time24: string): string {
  const [hours, minutes] = time24.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minutes} ${ampm}`;
}

const NOT_SET = 'Not set';

/** New requests have no service when the client chose "Something else". */
function serviceLabel(booking: BookingRequestWithDetails): string {
  return booking.service?.label ?? 'Something else';
}

/** Only the old booking form asks for an exact date and time. */
function requestedDateLabel(booking: BookingRequestWithDetails, pattern: string): string {
  return booking.requestedDate ? format(new Date(booking.requestedDate), pattern) : NOT_SET;
}

export function BookingsManager({ initialBookings }: BookingsManagerProps) {
  const [bookings, setBookings] = useState(initialBookings);
  const [selectedBooking, setSelectedBooking] = useState<BookingRequestWithDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  async function handleStatusChange(id: number, status: 'pending' | 'confirmed' | 'cancelled' | 'completed') {
    setUpdatingId(id);
    const result = await updateBookingStatus(id, status);

    if (result.success) {
      setBookings((prev) =>
        prev.map((booking) =>
          booking.id === id
            ? { ...booking, status: result.data.status, updatedAt: result.data.updatedAt }
            : booking
        )
      );
    }
    setUpdatingId(null);
  }

  function openDetails(booking: BookingRequestWithDetails) {
    setSelectedBooking(booking);
    setDetailsOpen(true);
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-lg text-foreground">Bookings</h2>
        <p className="text-sm text-muted-foreground">
          View and manage all booking requests.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs uppercase tracking-wider">ID</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Customer</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Service</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Location</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Date & Time</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-xs uppercase tracking-wider">Created</TableHead>
              <TableHead className="text-right text-xs uppercase tracking-wider">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                  No bookings yet.
                </TableCell>
              </TableRow>
            ) : (
              bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-mono text-sm">
                    #{booking.id}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{booking.name}</span>
                      <span className="text-xs text-muted-foreground">{booking.email}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm">{serviceLabel(booking)}</span>
                      {booking.service && (
                        <span className="text-xs text-muted-foreground">
                          {formatPrice(booking.service.price)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {booking.customLocation ? 'Custom' : booking.location?.name || 'N/A'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-sm">
                        {requestedDateLabel(booking, 'MMM d, yyyy')}
                      </span>
                      {booking.requestedTime && (
                        <span className="text-xs text-muted-foreground">
                          {formatTimeSlot(booking.requestedTime)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={booking.status}
                      onValueChange={(value) =>
                        handleStatusChange(booking.id, value as Parameters<typeof handleStatusChange>[1])
                      }
                      disabled={updatingId === booking.id}
                    >
                      <SelectTrigger className="h-7 w-[130px] border-none p-0">
                        <SelectValue>
                          <Badge
                            variant="secondary"
                            className={statusColors[booking.status as keyof typeof statusColors]}
                          >
                            {booking.status}
                          </Badge>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(booking.createdAt), 'MMM d, h:mm a')}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => openDetails(booking)}
                    >
                      <Eye className="size-3.5" />
                      <span className="sr-only">View details</span>
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Booking Details #{selectedBooking?.id}
            </DialogTitle>
          </DialogHeader>
          {selectedBooking && (
            <div className="space-y-6 py-4">
              <div>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Customer Information
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Name:</span>
                    <span className="text-sm font-medium">{selectedBooking.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Email:</span>
                    <span className="text-sm font-medium">{selectedBooking.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Phone:</span>
                    <span className="text-sm font-medium">{selectedBooking.phone ?? NOT_SET}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Booking Information
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Service:</span>
                    <span className="text-sm font-medium">{serviceLabel(selectedBooking)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Price:</span>
                    <span className="text-sm font-medium">
                      {selectedBooking.service ? formatPrice(selectedBooking.service.price) : NOT_SET}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Duration:</span>
                    <span className="text-sm font-medium">
                      {selectedBooking.service ? `${selectedBooking.service.duration} minutes` : NOT_SET}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Location:</span>
                    <span className="text-sm font-medium">
                      {selectedBooking.customLocation
                        ? 'Custom Location'
                        : selectedBooking.location?.name || 'N/A'}
                    </span>
                  </div>
                  {!selectedBooking.customLocation && selectedBooking.location?.address && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Address:</span>
                      <span className="text-sm font-medium">{selectedBooking.location.address}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Date:</span>
                    <span className="text-sm font-medium">
                      {requestedDateLabel(selectedBooking, 'MMMM d, yyyy')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Time:</span>
                    <span className="text-sm font-medium">
                      {selectedBooking.requestedTime ? formatTimeSlot(selectedBooking.requestedTime) : NOT_SET}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Status:</span>
                    <Badge
                      variant="secondary"
                      className={statusColors[selectedBooking.status as keyof typeof statusColors]}
                    >
                      {selectedBooking.status}
                    </Badge>
                  </div>
                </div>
              </div>

              {selectedBooking.notes && (
                <div>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Notes
                  </h3>
                  <p className="rounded-md bg-muted/50 p-3 text-sm">{selectedBooking.notes}</p>
                </div>
              )}

              <div>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Timestamps
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created:</span>
                    <span className="text-sm font-medium">
                      {format(new Date(selectedBooking.createdAt), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                  {selectedBooking.confirmedAt && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Confirmed:</span>
                      <span className="text-sm font-medium">
                        {format(new Date(selectedBooking.confirmedAt), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Updated:</span>
                    <span className="text-sm font-medium">
                      {format(new Date(selectedBooking.updatedAt), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
