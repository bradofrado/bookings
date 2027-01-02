import { Badge } from '@/components/ui/badge';
import type { BookingStatus } from '@/lib/bookings/steps';

const statusColors: Record<BookingStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  confirmed: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  cancelled: 'bg-red-100 text-red-800 hover:bg-red-100',
  completed: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
};

export function BookingStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="secondary" className={statusColors[status as BookingStatus]}>
      {status}
    </Badge>
  );
}
