import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles } from '../../lib/accessibility/repo.mts';
import type { SourceFile } from '../../lib/accessibility/source.ts';

/**
 * The files of the navigation whose keyboard behaviour M22.05 holds.
 */
const FILES: SourceFile[] = readFiles([
  'src/components/navigation/MobileMenu.tsx',
  'src/components/navigation/NavigationBar.tsx',
]);

const mobileMenu = FILES.find((file) => file.file.endsWith('MobileMenu.tsx'));
const navigationBar = FILES.find((file) => file.file.endsWith('NavigationBar.tsx'));

test('the button of the menu says whether the menu is open', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes('aria-expanded={isOpen}'),
    'the button carries aria-expanded'
  );
});

test('the button of the menu addresses the menu with aria-controls', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes('aria-controls="mobile-menu"'),
    'the button carries aria-controls'
  );
});

test('the menu is a named region that a reader can jump to', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(mobileMenu!.source.includes('id="mobile-menu"'), 'the menu has an id');
  assert.ok(mobileMenu!.source.includes('role="region"'), 'the menu is a region');
  assert.ok(
    mobileMenu!.source.includes('aria-label="Mobile menu"'),
    'the menu is named'
  );
});

test('the menu can receive the focus when it opens', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(mobileMenu!.source.includes('tabIndex={-1}'), 'the menu is focusable');
  assert.ok(
    mobileMenu!.source.includes('menuRef.current?.focus()'),
    'the focus is moved into the menu when it opens'
  );
});

test('the icons of the button are hidden from the reader', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.equal(
    mobileMenu!.source.split('ariaHidden={true}').length - 1,
    2,
    'both icons of the button are hidden'
  );
});

test('the state of the menu is remembered and the focus comes back to the button', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes('previousActiveElement.current = document.activeElement'),
    'the element that had the focus is remembered'
  );
  assert.ok(
    mobileMenu!.source.includes('previousActiveElement.current.focus()'),
    'the focus comes back to the button when the menu closes'
  );
});

test('the menu opens and closes with the keyboard and closes with Escape', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes("event.key === 'Escape'"),
    'Escape closes the menu'
  );
  assert.ok(
    mobileMenu!.source.includes('setIsOpen(false)'),
    'Escape sets the menu to closed'
  );
  assert.ok(
    mobileMenu!.source.includes('ref={buttonRef}'),
    'the button has a ref so the focus can come back to it'
  );
});

test('the focus is held inside the menu while it is open', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes("'Tab'"),
    'the Tab key is handled inside the menu'
  );
  assert.ok(
    mobileMenu!.source.includes('firstElement?.focus()'),
    'Tab cycles to the first link of the menu'
  );
  assert.ok(
    mobileMenu!.source.includes('lastElement?.focus()'),
    'Tab cycles to the last link of the menu'
  );
});

test('a link of the menu closes the menu when it is followed', () => {
  assert.ok(mobileMenu, 'MobileMenu.tsx is read');
  assert.ok(
    mobileMenu!.source.includes('onClick={closeMenu}'),
    'every link of the menu closes it'
  );
});

test('the navigation landmark of the bar is named', () => {
  assert.ok(navigationBar, 'NavigationBar.tsx is read');
  assert.ok(
    navigationBar!.source.includes('aria-label="Main navigation"'),
    'the nav of the bar is named'
  );
});
