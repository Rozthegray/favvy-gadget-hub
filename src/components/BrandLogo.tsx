import Link from 'next/link';

export function BrandLogo({
  dark = false,
  size = 'nav',
}: {
  dark?: boolean;
  size?: 'nav' | 'footer';
}) {
  const heightClass = size === 'footer' ? 'h-20 sm:h-24' : 'h-12 sm:h-14';

  return (
    <Link href="/" className="inline-flex items-center shrink-0">
      <img
        src={dark ? '/logo-dark.png' : '/logo.png'}
        alt="FavVY Gadgets Hub"
        className={`${heightClass} w-auto object-contain`}
      />
    </Link>
  );
}
