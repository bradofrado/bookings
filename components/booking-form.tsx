"use client"

import * as React from "react"
import { format } from "date-fns"
import { Check, Clock, Users, Camera } from "lucide-react"
import Image from "next/image"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const serviceOptions = [
  {
    value: "couples-30",
    label: "Couples",
    duration: "30 min",
    price: "$150",
    description: "Perfect for engagements & date nights",
  },
  {
    value: "couples-45",
    label: "Couples",
    duration: "45 min",
    price: "$200",
    description: "Extended session with outfit change",
  },
  {
    value: "small-family-30",
    label: "Small Family",
    duration: "30 min",
    price: "$200",
    description: "Up to 5 family members",
  },
  {
    value: "small-family-45",
    label: "Small Family",
    duration: "45 min",
    price: "$275",
    description: "Extended session, up to 5 members",
  },
  {
    value: "big-family-60",
    label: "Big Family",
    duration: "60 min",
    price: "$375",
    description: "6+ members, group & individual shots",
  },
]

const timeSlots = [
  "8:00 AM",
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
  "6:00 PM",
]

const locationOptions = [
  {
    value: "park",
    label: "City Park",
    image: "/images/location-park.jpg",
  },
  {
    value: "studio",
    label: "Studio",
    image: "/images/location-studio.jpg",
  },
  {
    value: "beach",
    label: "Beach",
    image: "/images/location-beach.jpg",
  },
  {
    value: "downtown",
    label: "Downtown",
    image: "/images/location-downtown.jpg",
  },
  {
    value: "garden",
    label: "Botanical Garden",
    image: "/images/location-garden.jpg",
  },
  {
    value: "field",
    label: "Open Field",
    image: "/images/location-field.jpg",
  },
]

export function BookingForm() {
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [service, setService] = React.useState("")
  const [date, setDate] = React.useState<Date>()
  const [time, setTime] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [submitted, setSubmitted] = React.useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-accent bg-accent/10">
          <Check className="h-8 w-8 text-accent" />
        </div>
        <h3 className="mt-6 font-serif text-2xl text-foreground">
          Booking Request Sent
        </h3>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {"Thank you, "}
          {name}
          {"! We'll review your request and get back to you within 24 hours to confirm your session."}
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false)
            setName("")
            setPhone("")
            setEmail("")
            setService("")
            setDate(undefined)
            setTime("")
            setLocation("")
          }}
          className="mt-8 text-xs font-medium uppercase tracking-widest text-accent underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Book Another Session
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-12">
      {/* Contact Info */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">Your Details</h3>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name" className="text-xs uppercase tracking-widest text-muted-foreground">
              Full Name
            </Label>
            <Input
              id="name"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-none border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-accent"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="phone" className="text-xs uppercase tracking-widest text-muted-foreground">
              Phone
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="(555) 123-4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="rounded-none border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-accent"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email" className="text-xs uppercase tracking-widest text-muted-foreground">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="rounded-none border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-accent"
            />
          </div>
        </div>
      </div>

      {/* Service Cards */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">Choose Your Session</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {serviceOptions.map((option) => {
            const isSelected = service === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setService(option.value)}
                className={cn(
                  "group flex flex-col items-start gap-3 border p-5 text-left transition-all",
                  isSelected
                    ? "border-accent bg-accent/5 ring-1 ring-accent"
                    : "border-border bg-card hover:border-foreground/30"
                )}
              >
                <div className="flex w-full items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-foreground">{option.label}</span>
                  </div>
                  <div
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                      isSelected
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border"
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{option.description}</p>
                <div className="flex w-full items-center justify-between border-t border-border pt-3">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {option.duration}
                  </span>
                  <span className="font-serif text-lg text-foreground">{option.price}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Date & Time */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">Pick a Date & Time</h3>
        <div className="grid gap-8 md:grid-cols-2">
          {/* Inline Calendar */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Date
            </Label>
            <div className="border border-border bg-card p-2">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(newDate) => {
                  setDate(newDate)
                  setTime("")
                }}
                disabled={(day) => day < new Date()}
                className="w-full"
              />
            </div>
          </div>

          {/* Time Slots */}
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Time
            </Label>
            {date ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  Available slots for{" "}
                  <span className="font-medium text-foreground">{format(date, "MMMM d, yyyy")}</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {timeSlots.map((slot) => {
                    const isSelected = time === slot
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTime(slot)}
                        className={cn(
                          "flex items-center justify-center gap-2 border px-4 py-3 text-sm transition-all",
                          isSelected
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-card text-foreground hover:border-foreground/30"
                        )}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {slot}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 items-center justify-center border border-dashed border-border bg-card p-12">
                <p className="text-sm text-muted-foreground">Select a date to see available times</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Location Cards */}
      <div className="flex flex-col gap-6">
        <h3 className="font-serif text-xl text-foreground">Preferred Location</h3>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {locationOptions.map((loc) => {
            const isSelected = location === loc.value
            return (
              <button
                key={loc.value}
                type="button"
                onClick={() => setLocation(loc.value)}
                className={cn(
                  "group relative aspect-[4/3] overflow-hidden border transition-all",
                  isSelected
                    ? "border-accent ring-2 ring-accent"
                    : "border-border hover:border-foreground/30"
                )}
              >
                <Image
                  src={loc.image}
                  alt={loc.label}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 33vw"
                />
                {/* Overlay */}
                <div className={cn(
                  "absolute inset-0 transition-colors",
                  isSelected ? "bg-accent/20" : "bg-foreground/20 group-hover:bg-foreground/30"
                )} />
                {/* Label */}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-white">
                    <Camera className="h-3.5 w-3.5" />
                    {loc.label}
                  </span>
                  {isSelected && (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Submit */}
      <div>
        <button
          type="submit"
          className="w-full rounded-none border border-foreground bg-primary px-8 py-4 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground transition-colors hover:bg-accent hover:border-accent hover:text-accent-foreground"
        >
          Request Booking
        </button>
      </div>
    </form>
  )
}
