"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon, Upload, X, Check } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const serviceOptions = [
  { value: "couples-30", label: "Couples - 30 min" },
  { value: "couples-45", label: "Couples - 45 min" },
  { value: "small-family-30", label: "Small Family - 30 min" },
  { value: "small-family-45", label: "Small Family - 45 min" },
  { value: "big-family-60", label: "Big Family / Group - 60 min" },
]

const timeSlots = [
  "8:00 AM",
  "9:00 AM",
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "2:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
  "6:00 PM",
]

export function BookingForm() {
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [service, setService] = React.useState("")
  const [date, setDate] = React.useState<Date>()
  const [time, setTime] = React.useState("")
  const [location, setLocation] = React.useState("")
  const [photos, setPhotos] = React.useState<File[]>([])
  const [previews, setPreviews] = React.useState<string[]>([])
  const [submitted, setSubmitted] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files) return
    const newFiles = Array.from(files)
    setPhotos((prev) => [...prev, ...newFiles])

    newFiles.forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviews((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
    setPreviews((prev) => prev.filter((_, i) => i !== index))
  }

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
            setPhotos([])
            setPreviews([])
          }}
          className="mt-8 text-xs font-medium uppercase tracking-widest text-accent underline underline-offset-4 transition-colors hover:text-foreground"
        >
          Book Another Session
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 md:grid-cols-2">
      {/* Name */}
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

      {/* Phone */}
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

      {/* Email */}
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

      {/* Service Type */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">
          Type of Service
        </Label>
        <Select value={service} onValueChange={setService} required>
          <SelectTrigger className="rounded-none border-border bg-card text-foreground focus:ring-accent [&>span]:text-muted-foreground/60 [&[data-value]>span]:text-foreground">
            <SelectValue placeholder="Select a service" />
          </SelectTrigger>
          <SelectContent className="rounded-none">
            {serviceOptions.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                className="rounded-none"
              >
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">
          Preferred Date
        </Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "justify-start rounded-none border-border bg-card text-left font-normal hover:bg-card/80",
                !date && "text-muted-foreground/60"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
              {date ? format(date, "MMMM d, yyyy") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto rounded-none p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              disabled={(day) => day < new Date()}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Time */}
      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">
          Preferred Time
        </Label>
        <Select value={time} onValueChange={setTime} required>
          <SelectTrigger className="rounded-none border-border bg-card text-foreground focus:ring-accent [&>span]:text-muted-foreground/60 [&[data-value]>span]:text-foreground">
            <SelectValue placeholder="Select a time" />
          </SelectTrigger>
          <SelectContent className="rounded-none">
            {timeSlots.map((slot) => (
              <SelectItem
                key={slot}
                value={slot}
                className="rounded-none"
              >
                {slot}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Location */}
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="location" className="text-xs uppercase tracking-widest text-muted-foreground">
          Preferred Location
        </Label>
        <Input
          id="location"
          placeholder="Park, studio, beach, your home..."
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
          className="rounded-none border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus-visible:ring-accent"
        />
      </div>

      {/* Location Photos */}
      <div className="flex flex-col gap-3 md:col-span-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">
          Location Photos (optional)
        </Label>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Upload reference photos of your preferred location so we can plan the best angles and lighting.
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handlePhotoUpload}
          className="sr-only"
          aria-label="Upload location photos"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 border border-dashed border-border bg-card px-6 py-8 text-sm text-muted-foreground transition-colors hover:border-accent hover:text-accent"
        >
          <Upload className="h-4 w-4" />
          Click to upload photos
        </button>

        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {previews.map((preview, index) => (
              <div key={preview.slice(-20) + index} className="group relative aspect-square overflow-hidden border border-border">
                <img
                  src={preview || "/placeholder.svg"}
                  alt={`Location photo ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center bg-foreground/70 text-background opacity-0 transition-opacity group-hover:opacity-100"
                  aria-label={`Remove photo ${index + 1}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submit */}
      <div className="md:col-span-2">
        <button
          type="submit"
          className="w-full rounded-none border border-foreground bg-primary px-8 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-primary-foreground transition-colors hover:bg-accent hover:border-accent hover:text-accent-foreground"
        >
          Request Booking
        </button>
      </div>
    </form>
  )
}
