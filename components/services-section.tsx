import { Clock, Users, Heart } from "lucide-react"

const services = [
  {
    icon: Heart,
    title: "Couples Sessions",
    description:
      "Intimate portraits for two. Perfect for engagements, anniversaries, or just because.",
    options: ["30 min session", "45 min session"],
  },
  {
    icon: Users,
    title: "Small Family",
    description:
      "For families of up to 5 members. Relaxed sessions that capture your family's personality.",
    options: ["30 min session", "45 min session"],
  },
  {
    icon: Clock,
    title: "Big Family / Groups",
    description:
      "Extended family reunions, large groups, and milestone celebrations with everyone together.",
    options: ["60 min session"],
  },
]

export function ServicesSection() {
  return (
    <section id="services" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
          What We Offer
        </p>
        <h2 className="mt-3 text-center font-serif text-3xl text-foreground md:text-4xl text-balance">
          Our Services
        </h2>
        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {services.map((service) => (
            <div
              key={service.title}
              className="group border border-brand-taupe/40 bg-white p-8 transition-all hover:border-brand-teal hover:shadow-lg"
            >
              <service.icon className="h-5 w-5 text-brand-teal" />
              <h3 className="mt-6 font-serif text-xl text-card-foreground">
                {service.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {service.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {service.options.map((option) => (
                  <span
                    key={option}
                    className="border border-brand-taupe/50 bg-brand-sand/30 px-3 py-1 text-xs tracking-wide text-brand-charcoal"
                  >
                    {option}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
