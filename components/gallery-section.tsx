import Image from 'next/image'
import Gallery1 from '@/assets/images/gallery-1.jpeg'
import Gallery2 from '@/assets/images/gallery-2.jpeg'
import Gallery3 from '@/assets/images/gallery-3.jpeg'
import Gallery4 from '@/assets/images/gallery-4.jpeg'
import Gallery5 from '@/assets/images/gallery-5.jpeg'
import Gallery6 from '@/assets/images/gallery-6.jpeg'

const images = [
  {
    src: Gallery1,
    alt: 'Family portrait in a natural park setting',
    span: 'md:col-span-2 md:row-span-2',
  },
  {
    src: Gallery2,
    alt: 'Couple portrait in golden hour light',
    span: '',
  },
  {
    src: Gallery3,
    alt: 'Engagment portrait by a lake',
    span: '',
  },
  {
    src: Gallery4,
    alt: 'Family portrait in a natural park setting',
    span: '',
  },
  {
    src: Gallery6,
    alt: 'Family portrait in a natural park setting',
    span: 'md:col-span-2 md:row-span-2',
  },
  {
    src: Gallery5,
    alt: 'Family portrait in a natural park setting',
    span: '',
  },
]

export function GallerySection() {
  return (
    <section id='gallery' className='bg-brand-sand/40 py-24 md:py-32'>
      <div className='mx-auto max-w-6xl px-6'>
        <p className='text-center text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground'>
          Recent Work
        </p>
        <h2 className='mt-3 text-center font-serif text-3xl text-foreground md:text-4xl text-balance'>
          Gallery
        </h2>
        <div className='mt-16 grid grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-2'>
          {images.map((image) => (
            <div
              key={image.src.src}
              className={`group relative aspect-[4/3] overflow-hidden ${image.span}`}
            >
              <Image
                src={image.src || '/placeholder.svg'}
                alt={image.alt}
                sizes={`(max-width: 768px) 100vw, ${image.span ? '66vw' : '33vw'}`}
                fill
                className='object-cover transition-transform duration-500 group-hover:scale-105'
              />
              <div className='absolute inset-0 bg-foreground/0 transition-colors duration-300 group-hover:bg-foreground/10' />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
