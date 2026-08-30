'use client';

import { useEffect } from 'react';
import { detectLang, LANG_KEY, type Lang } from '@/lib/i18n';

/**
 * Client-side <html lang> sync.
 *
 * The root layout is a Server Component, so it renders a static fallback
 * (`lang="en"`). This component runs on the client, reads the stored i18n
 * language (localStorage `launchpad.lang`) and applies it to
 * `document.documentElement.lang` so the browser/AT read the correct
 * language for the page (en/cs).
 */
export default function LangSetter() {
  useEffect(() => {
    const apply = () => {
      document.documentElement.lang = detectLang();
    };
    apply();

    // React to language changes made elsewhere in the app (page.tsx writes
    // to LANG_KEY when the user toggles 🇬🇧/🇨🇿 in the header).
    window.addEventListener('storage', apply);
    return () => window.removeEventListener('storage', apply);
  }, []);

  // No visible UI.
  return null;
}
