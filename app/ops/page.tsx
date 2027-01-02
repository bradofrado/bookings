import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ServicesManager } from '@/components/ops/services-manager';
import { LocationsManager } from '@/components/ops/locations-manager';
import { AvailabilityManager } from '@/components/ops/availability-manager';
import { ExceptionsManager } from '@/components/ops/exceptions-manager';
import { PhotosManager } from '@/components/ops/photos/photos-manager';
import { BookingsManager } from '@/components/ops/bookings-manager';
import {
  getAllServices,
  getAllLocations,
  getAllAvailability,
  getAllExceptions,
  getAllBookings,
} from '@/lib/actions/ops.actions';
import { listPhotos } from '@/lib/actions/photo.actions';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { redirect } from 'next/navigation';
import { listImages } from '@/lib/blob/upload';
import { getGalleriesWithPhotos } from '@/lib/photos/queries';

export const metadata = {
  title: 'Operations | Meadow & Co',
  description: 'Manage booking services, locations, and availability.',
};

export default async function OpsPage() {
  const auth = await requireAdmin();
  if (!auth.success) {
    redirect('/');
  }

  const [
    servicesResult,
    locationsResult,
    availabilityResult,
    exceptionsResult,
    bookingsResult,
    uploadedImages,
    galleriesWithPhotos,
    photosResult,
  ] = await Promise.all([
    getAllServices(),
    getAllLocations(),
    getAllAvailability(),
    getAllExceptions(),
    getAllBookings(),
    listImages(),
    getGalleriesWithPhotos(),
    listPhotos(),
  ]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to site
          </Link>
          <div className="h-4 w-px bg-border" />
          <div>
            <h1 className="font-serif text-xl text-foreground">Operations</h1>
            <p className="text-xs text-muted-foreground">
              Manage services, photos, locations, and scheduling
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Tabs defaultValue="bookings" className="w-full">
          <TabsList className="mb-8 h-auto w-full flex-wrap justify-start gap-1 bg-secondary/50 p-1">
            <TabsTrigger
              value="bookings"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Bookings
            </TabsTrigger>
            <TabsTrigger
              value="services"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Services
            </TabsTrigger>
            <TabsTrigger
              value="photos"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Photos
            </TabsTrigger>
            <TabsTrigger
              value="locations"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Locations
            </TabsTrigger>
            <TabsTrigger
              value="availability"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Availability
            </TabsTrigger>
            <TabsTrigger
              value="exceptions"
              className="text-xs font-medium uppercase tracking-wider"
            >
              Blackout Exceptions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="bookings">
            <BookingsManager
              initialBookings={
                bookingsResult.success ? bookingsResult.data : []
              }
              options={{
                services: servicesResult.success ? servicesResult.data : [],
                locations: locationsResult.success ? locationsResult.data : [],
                availability: availabilityResult.success ? availabilityResult.data : [],
                exceptions: exceptionsResult.success ? exceptionsResult.data : [],
              }}
            />
          </TabsContent>

          <TabsContent value="services">
            <ServicesManager
              initialServices={
                servicesResult.success ? servicesResult.data : []
              }
              galleriesWithPhotos={galleriesWithPhotos}
            />
          </TabsContent>

          <TabsContent value="photos">
            {photosResult.success ? (
              <PhotosManager
                photos={photosResult.data}
                services={servicesResult.success ? servicesResult.data : []}
              />
            ) : (
              <p role="alert" className="text-sm text-red-700">
                {photosResult.error}. Reload the page to try again.
              </p>
            )}
          </TabsContent>

          <TabsContent value="locations">
            <LocationsManager
              initialLocations={
                locationsResult.success ? locationsResult.data : []
              }
              uploadedImages={uploadedImages.blobs.map((blob) => blob.url)}
            />
          </TabsContent>

          <TabsContent value="availability">
            <AvailabilityManager
              initialAvailability={
                availabilityResult.success ? availabilityResult.data : []
              }
            />
          </TabsContent>

          <TabsContent value="exceptions">
            <ExceptionsManager
              initialExceptions={
                exceptionsResult.success ? exceptionsResult.data : []
              }
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
