# Availability System

## Overview

The booking system now includes comprehensive availability management that:
1. Queries regular weekly availability by day of week
2. Applies date-specific exceptions (blackouts or custom hours)
3. Filters out already booked time slots
4. Generates formatted time slots ready for the UI

## Server Actions

### 1. `getAvailableSlots(date: Date)`

**Purpose**: Gets raw availability ranges for a specific date.

**Logic**:
1. Checks for all-day blackout exceptions first
2. If custom hours exception exists, returns those hours instead of regular availability
3. Otherwise, queries regular availability for the day of week
4. Filters out time ranges that overlap with partial blackouts
5. Validates effective date ranges (effectiveFrom/effectiveUntil)

**Returns**:
```typescript
{
  success: true,
  data: {
    slots: [
      { startTime: "09:00:00", endTime: "17:00:00" }
    ],
    isBlackedOut: boolean
  }
}
```

### 2. `getFormattedTimeSlots(date: Date, intervalMinutes?: number)`

**Purpose**: Converts availability ranges into individual formatted time slots.

**Parameters**:
- `date`: The date to get slots for
- `intervalMinutes`: Time slot interval (default: 60 minutes)

**Logic**:
1. Calls `getAvailableSlots()` to get ranges
2. Generates individual time slots from each range at the specified interval
3. Formats times as "9:00 AM", "10:00 AM", etc.
4. Removes duplicates and sorts chronologically

**Returns**:
```typescript
{
  success: true,
  data: {
    timeSlots: ["9:00 AM", "10:00 AM", "11:00 AM", ...],
    isBlackedOut: boolean,
    message?: string
  }
}
```

### 3. `getAvailableTimeSlotsForBooking(date: Date, intervalMinutes?: number)`

**Purpose**: Gets available time slots excluding already booked times.

**Logic**:
1. Calls `getFormattedTimeSlots()` to get all potential slots
2. Queries existing bookings for the date (pending or confirmed status)
3. Filters out time slots that are already booked
4. Returns only truly available slots

**Returns**:
```typescript
{
  success: true,
  data: {
    timeSlots: ["9:00 AM", "2:00 PM", "5:00 PM"],
    isBlackedOut: boolean,
    message?: string
  }
}
```

## Database Tables

### `booking_availability`
Regular weekly availability schedule.

**Fields**:
- `dayOfWeek`: 0 (Sunday) through 6 (Saturday)
- `startTime`: Start time in "HH:MM:SS" format (e.g., "09:00:00")
- `endTime`: End time in "HH:MM:SS" format (e.g., "17:00:00")
- `effectiveFrom`: Optional start date for this rule
- `effectiveUntil`: Optional end date for this rule
- `isActive`: Whether this availability is active

**Example**:
```sql
INSERT INTO booking_availability (day_of_week, start_time, end_time, is_active)
VALUES (1, '09:00:00', '17:00:00', true); -- Monday, 9 AM - 5 PM
```

### `booking_availability_exceptions`
Date-specific overrides for availability.

**Fields**:
- `date`: Specific date in "YYYY-MM-DD" format
- `type`: Either "blackout" or "customHours"
- `allDay`: If true, entire day is unavailable
- `startTime`: For partial blackouts or custom hours
- `endTime`: For partial blackouts or custom hours
- `reason`: Optional description

**Example - Full Day Blackout**:
```sql
INSERT INTO booking_availability_exceptions (date, type, all_day, reason)
VALUES ('2026-12-25', 'blackout', true, 'Christmas Day');
```

**Example - Partial Blackout**:
```sql
INSERT INTO booking_availability_exceptions (date, type, all_day, start_time, end_time, reason)
VALUES ('2026-03-15', 'blackout', false, '12:00:00', '13:00:00', 'Lunch break');
```

**Example - Custom Hours**:
```sql
INSERT INTO booking_availability_exceptions (date, type, start_time, end_time, reason)
VALUES ('2026-07-04', 'customHours', '09:00:00', '13:00:00', 'Holiday - Half day');
```

## How Exceptions Work

### Priority Order:
1. **All-day blackout** → Returns no slots
2. **Custom hours** → Replaces regular availability entirely
3. **Regular availability** → Uses weekly schedule
4. **Partial blackouts** → Removes specific time ranges from regular availability

### Example Scenarios:

**Scenario 1: Regular Day**
- Date: Monday, March 10, 2026
- Regular availability: 9 AM - 5 PM
- No exceptions
- Result: `["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"]`

**Scenario 2: All-Day Blackout**
- Date: December 25, 2026
- Exception: All-day blackout
- Result: `[]` with `isBlackedOut: true`

**Scenario 3: Custom Hours**
- Date: July 4, 2026
- Regular availability: 9 AM - 5 PM
- Exception: Custom hours 9 AM - 1 PM
- Result: `["9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM"]`

**Scenario 4: Partial Blackout**
- Date: March 15, 2026
- Regular availability: 9 AM - 5 PM
- Exception: Blackout 12 PM - 1 PM (lunch)
- Result: `["9:00 AM", "10:00 AM", "11:00 AM", "2:00 PM", "3:00 PM", "4:00 PM"]`

**Scenario 5: Already Booked**
- Date: March 10, 2026
- Available slots: 9 AM, 10 AM, 11 AM, 1 PM, 2 PM, 3 PM, 4 PM
- Existing bookings: 10 AM, 2 PM
- Result: `["9:00 AM", "11:00 AM", "1:00 PM", "3:00 PM", "4:00 PM"]`

## Usage in Booking Form

Update your booking form to use the new server action:

```tsx
import { getAvailableTimeSlotsForBooking } from '@/lib/actions/booking.actions';

// In your component:
const [availableSlots, setAvailableSlots] = useState<string[]>([]);

useEffect(() => {
  async function loadSlots() {
    if (selectedDate) {
      const result = await getAvailableTimeSlotsForBooking(selectedDate);
      if (result.success) {
        setAvailableSlots(result.data.timeSlots);
      }
    }
  }
  loadSlots();
}, [selectedDate]);
```

## Helper Functions

### `parseTimeSlot(timeStr: string): string`
Converts "9:00 AM" to "09:00:00" for database storage.

### `formatTimeSlot(time24: string): string`
Converts "09:00:00" to "9:00 AM" for display.

### `generateTimeSlots(startTime: string, endTime: string, intervalMinutes: number): string[]`
Generates array of time slots between start and end times at specified interval.

## Future Enhancements

1. **Service Duration Awareness**: Consider service duration when showing available slots
2. **Buffer Time**: Add configurable buffer time between bookings
3. **Multiple Slots per Booking**: Allow services to span multiple time slots
4. **Timezone Support**: Handle timezone conversions for international clients
5. **Recurring Exceptions**: Support for recurring blackouts (e.g., every Sunday)

## Testing

Test with various scenarios:
- Regular weekday
- Weekend day
- Day with no availability set up
- All-day blackout
- Custom hours day
- Partially blacked out day
- Fully booked day
- Day with mixed available/booked slots
