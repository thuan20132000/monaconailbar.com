import { getSalon } from '@/lib/api'
import SalonContactBanner from '@/components/salon/SalonContactBanner'
import Navigation from '@/components/salon/Navigation'
import HeroSection from '@/components/salon/HeroSection'
import TrustStrip from '@/components/salon/TrustStrip'
import ServicesGrid from '@/components/salon/ServicesGrid'
import WhyChooseUs from '@/components/salon/WhyChooseUs'
import AboutSection from '@/components/salon/AboutSection'
import PoliciesSection from '@/components/salon/PoliciesSection'
import Gallery from '@/components/salon/Gallery'
import ReviewsSection from '@/components/salon/ReviewsSection'
import HoursContact from '@/components/salon/HoursContact'
import BookingCTA from '@/components/salon/BookingCTA'
import GiftCards from '@/components/salon/GiftCards'
import Footer from '@/components/salon/Footer'
import FloatingActionBar from '@/components/salon/FloatingActionBar'
import { HolidayNotes, HolidayOffer } from '@/components/salon/ChristmasExtras'

export const dynamic = 'force-dynamic'
export default async function Home() {
  const salon = await getSalon()
  if (!salon) throw new Error('The salon could not be loaded. See the "Salon API" log line above.')
  const { website, googleReviews } = salon

  // Unpublished (website === undefined) means every section shows, as before.
  const show = {
    services: (website?.sections.services ?? true) && salon.services.length > 0,
    gallery: (website?.sections.gallery ?? true) && salon.photos.length > 0,
    reviews: (website?.sections.reviews ?? true) && Boolean(googleReviews),
    hours: (website?.sections.hours ?? true) && salon.hours.length > 0,
  }
  const hiddenHrefs = [
    !show.services && '#services',
    !show.gallery && '#gallery',
    !show.hours && '#hours',
    salon.menus.length === 0 && '/menu',
  ].filter(Boolean) as string[]

  return (
    <div className="min-h-screen bg-cream font-sans pb-20">
      <SalonContactBanner contact={salon.contact} bookingUrl={salon.bookingUrl} />
      {/* {salon.firstVisitOffer && (
        <PromoBanner offer={salon.firstVisitOffer} bookingUrl={salon.bookingUrl} />
      )} */}
      <Navigation
        name={salon.name}
        bookingUrl={salon.bookingUrl}
        showGiftCards={Boolean(salon.giftCards?.length)}
        hiddenHrefs={hiddenHrefs}
        theme={salon.theme}
      />

      <main>
        {website && (
          <HeroSection
            website={website}
            bookingUrl={salon.bookingUrl}
            name={salon.name}
            logo={salon.logo}
            theme={salon.theme}
          />
        )}
        {salon.theme === 'winter' && (
          <HolidayOffer offer={salon.firstVisitOffer} bookingUrl={salon.bookingUrl} />
        )}
        <TrustStrip
          firstVisitOffer={salon.firstVisitOffer}
          giftCardsAvailable={Boolean(salon.giftCards?.length)}
        />
        <BookingCTA
          salonName={salon.name}
          bookingUrl={salon.bookingUrl}
          giftCardsAvailable={Boolean(salon.giftCards?.length)}
          theme={salon.theme}
        />
        {salon.giftCards && salon.giftCards.length > 0 && salon.giftCardUrl ? (
          <GiftCards themes={salon.giftCards} giftCardUrl={salon.giftCardUrl} />
        ) : null}
        {show.services && (
          <ServicesGrid
            services={salon.services}
            bookingUrl={salon.bookingUrl}
            theme={salon.theme}
            hasMenu={salon.menus.length > 0}
          />
        )}

        {website?.about && <AboutSection title={website.about.title} body={website.about.body} />}
        <WhyChooseUs />
        {show.gallery && <Gallery photos={salon.photos} salonName={salon.name} />}
        {show.reviews && googleReviews && (
          <ReviewsSection
            google={googleReviews}
            mapsUrl={website?.googleMapsUrl}
            writeReviewUrl={salon.contact.googleReviewUrl}
          />
        )}
        {website?.policies && (
          <PoliciesSection title={website.policies.title} body={website.policies.body} />
        )}
        <HoursContact salon={salon} showHours={show.hours} />
        {salon.theme === 'winter' && <HolidayNotes email={salon.contact.email} />}
      </main>

      <Footer salon={salon} hiddenHrefs={hiddenHrefs} />
      <FloatingActionBar
        bookingUrl={salon.bookingUrl}
        phone={salon.contact.phone}
        smsNumber={salon.contact.smsNumber}
        hasMenu={salon.menus.length > 0}
      />
    </div>
  )
}
