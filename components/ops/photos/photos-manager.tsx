'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AdminPhoto } from '@/lib/photos/admin';
import { photoSpots } from '@/lib/photos/spots';
import type { BookingService } from '@/lib/types/booking.types';
import { AllPhotos } from './all-photos';
import { GallerySpot } from './gallery-spot';
import { SingleSpot } from './single-spot';

interface PhotosManagerProps {
  /**
   * Every photo of the site, newest first. This is not copied into state: each
   * action refreshes the page, which brings the new photos.
   */
  photos: AdminPhoto[];
  services: BookingService[];
}

const pages = [...new Set(photoSpots.map(({ page }) => page))];

export function PhotosManager({ photos, services }: PhotosManagerProps) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="font-serif text-lg text-foreground">Photos</h2>
        <p className="text-sm text-muted-foreground">
          Choose the photos on each page of the site.
        </p>
      </div>

      <Tabs defaultValue="pages">
        <TabsList className="mb-4">
          <TabsTrigger value="pages">By page</TabsTrigger>
          <TabsTrigger value="all">All photos</TabsTrigger>
        </TabsList>

        <TabsContent value="pages" className="flex flex-col gap-10">
          {pages.map((page) => (
            <PageSpots key={page} page={page} photos={photos} services={services} />
          ))}
        </TabsContent>

        <TabsContent value="all">
          <AllPhotos photos={photos} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PageSpots({ page, photos, services }: PhotosManagerProps & { page: string }) {
  const spots = photoSpots.filter((spot) => spot.page === page);

  return (
    <section aria-label={page}>
      <h3 className="mb-3 font-serif text-lg">{page}</h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {spots.map((spot) =>
          spot.kind === 'single' ? (
            <SingleSpot key={spot.key} spot={spot} photos={photos} />
          ) : (
            <div key={spot.key} className="col-span-full">
              <GallerySpot
                spot={spot}
                photos={photos}
                waitingServices={services
                  .filter(({ isActive, requiresGallery }) => isActive && requiresGallery === spot.key)
                  .map(({ label }) => label)}
              />
            </div>
          )
        )}
      </div>
    </section>
  );
}
