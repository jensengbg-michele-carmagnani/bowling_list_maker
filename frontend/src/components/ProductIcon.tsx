/* eslint-disable @next/next/no-img-element */

const fallbackIcon = "/product-icons/generic.svg";

export function ProductIcon({
  src,
  name,
  className = "h-11 w-11",
  imgClassName = "h-8 w-8"
}: {
  src?: string | null;
  name: string;
  className?: string;
  imgClassName?: string;
}) {
  const normalizedSrc = src || fallbackIcon;

  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100 dark:bg-brand-950 dark:ring-brand-900 ${className}`}>
      <img
        src={normalizedSrc}
        alt={`Icona ${name}`}
        className={imgClassName}
        loading="lazy"
        onError={(event) => {
          if (event.currentTarget.src.endsWith(fallbackIcon)) return;
          event.currentTarget.src = fallbackIcon;
        }}
      />
    </div>
  );
}
