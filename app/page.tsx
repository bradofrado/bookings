import { SiteHeader } from "@/components/site-header"
import { HeroSection } from "@/components/hero-section"
import { ServicesSection } from "@/components/services-section"
import { GallerySection } from "@/components/gallery-section"
import { BookingForm } from "@/components/booking-form"
import { SiteFooter } from "@/components/site-footer"

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main>
        <HeroSection />
        <ServicesSection />
        <GallerySection />

        {/* Booking Section */}
        <section id="booking" className="py-24 md:py-32">
          <div className="mx-auto max-w-4xl px-6">
            <p className="text-center text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
              Ready to Book?
            </p>
            <h2 className="mt-3 text-center font-serif text-3xl text-foreground md:text-4xl text-balance">
              Schedule Your Session
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-center text-sm leading-relaxed text-muted-foreground">
              Fill out the form below and we will get back to you within 24 hours to
              confirm your booking details.
            </p>
            <div className="mt-12">
              <BookingForm />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
