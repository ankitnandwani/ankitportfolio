'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface MobileMenuProps {
  links: Array<{ href: string; label: string }>;
}

/**
 * The menu of the phone.
 *
 * The motion of the menu is CSS and not the library of the animation: the
 * navigation is in the first load of every page of the site, and the runtime
 * of the library is 134 kB that a page that does not animate has no use for.
 * The rules of the CSS are in `app/globals.css`.
 *
 * The menu is a modal surface on a phone: when it opens the focus moves into
 * it, the focus is held inside it while it is open, the Escape key always lets
 * the focus out and back to the button, and every link closes the menu when it
 * is followed. The state of the menu is announced to readers of the screen
 * with `aria-expanded` on the button and a named region for the menu.
 */
export const MobileMenu = ({ links }: MobileMenuProps) => {
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  // Open the menu: remember where the focus was, then move it into the menu.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    previousActiveElement.current = document.activeElement as HTMLElement;
    const timer = setTimeout(() => {
      menuRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  // Close the menu: give the focus back to the element that had it before the
  // menu opened, which is the button of the menu.
  useEffect(() => {
    if (isOpen || !previousActiveElement.current) {
      return undefined;
    }
    previousActiveElement.current.focus();
    previousActiveElement.current = null;
    return undefined;
  }, [isOpen]);

  // Hold the focus inside the menu while it is open: the menu is a modal
  // surface on a phone, and Tab cycles between its links instead of leaving it.
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!isOpen) return;
      if (event.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const menu = menuRef.current;
      if (!menu) return;
      const focusableElements = menu.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    },
    [isOpen]
  );

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <button
        ref={buttonRef}
        className="md:hidden p-2"
        aria-label="Toggle mobile menu"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {isOpen ? (
          <Menu className="h-6 w-6" ariaHidden={true} />
        ) : (
          <Hamburger className="h-6 w-6" ariaHidden={true} />
        )}
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id="mobile-menu"
          className="mobile-menu md:hidden absolute top-full left-0 right-0 mt-2 p-4 bg-background border border-border rounded-md shadow-md z-50"
          role="region"
          aria-label="Mobile menu"
          tabIndex={-1}
          onKeyDown={handleKeyDown}
        >
          <nav className="space-y-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className={`
                  block px-3 py-2 rounded-md text-sm font-medium
                  ${pathname === link.href
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted'}
                `}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
};

// Simple hamburger icon. The icon is a decoration: the name of the control is
// on the button, so the icon is hidden from the reader of the screen.
const Hamburger = ({ className, ariaHidden }: { className?: string; ariaHidden?: boolean }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden={ariaHidden}
  >
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

// Simple menu icon (X). The icon is a decoration: the name of the control is
// on the button, so the icon is hidden from the reader of the screen.
const Menu = ({ className, ariaHidden }: { className?: string; ariaHidden?: boolean }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden={ariaHidden}
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
