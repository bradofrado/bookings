import Image from "next/image"

const images = [
  {
    src: "/images/gallery-1.jpg",
    alt: "Couple portrait in golden hour light",
    span: "md:col-span-2 md:row-span-2",
  },
  {
    src: "/images/gallery-2.jpg",
    alt: "Family portrait in a natural park setting",
    span: "",
  },
  {
    src: "/images/gallery-3.jpg",
    alt: "Large family group portrait outdoors",
    span: "",
  },
]

export function GallerySection() {
  return (
    <section id="gallery" className="bg-muted py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
          Recent Work
        </p>
        <h2 className="mt-3 text-center font-serif text-3xl text-foreground md:text-4xl text-balance">
          Gallery
        </h2>
        <div className="mt-16 grid grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-2">
          {images.map((image) => (
            <div
              key={image.src}
              className={`group relative aspect-[4/3] overflow-hidden ${image.span}`}
            >
              <Image
                src={image.src || "/placeholder.svg"}
                alt={image.alt}
                fill
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-foreground/0 transition-colors duration-300 group-hover:bg-foreground/10" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
