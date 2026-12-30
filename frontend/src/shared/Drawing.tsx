interface DrawingProps {
  /** The content of one of our own SVG files, imported with ?raw. Never text from anywhere else. */
  svg: string
  className?: string | undefined
}

/** A drawing inside the page and not as an image, so that CSS can move the parts marked data-part. */
export function Drawing({ svg, className }: DrawingProps) {
  return <span aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: svg }} />
}
