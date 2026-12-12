'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ComponentProps } from 'react';

// Number of in-app page changes since the document was loaded. Zero = the page was opened directly
// (new tab, PWA launch, shared link): there is no previous in-app page to go back to (#2368).
let navigations = 0;

/** Counts in-app navigations; mounted once in the private layout. */
export function NavTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    navigations += 1;
  }, [pathname]);
  return null;
}

/**
 * "Back" for detail pages: returns to the page the user came from; opened directly, it goes to the
 * parent page `href` instead (never out of the site). The link keeps a real `href` (new tab, no JS).
 */
export function BackLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        if (navigations > 0) {
          e.preventDefault();
          router.back();
        }
      }}
    />
  );
}
