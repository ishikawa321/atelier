type SectionHeadingProps = {
  title: string
  subtitle?: string
  eyebrow?: string
  align?: 'left' | 'center'
}

export default function SectionHeading({
  title,
  subtitle,
  eyebrow,
  align = 'left',
}: SectionHeadingProps) {
  return (
    <div className={align === 'center' ? 'text-center' : 'text-left'}>
      {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}

      <h2 className="section-heading">{title}</h2>

      {subtitle && (
        <p
          className={`mt-4 max-w-xl text-sm text-muted md:text-base ${
            align === 'center' ? 'mx-auto' : ''
          }`}
        >
          {subtitle}
        </p>
      )}
    </div>
  )
}