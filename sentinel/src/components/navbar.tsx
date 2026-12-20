"use client";

import { useEffect, useState } from "react";
import Brand from "@/components/brand";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const [email, setEmail] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setEmail(session?.user.email ?? null);
      // Also fires when the user signs out in another tab.
      // A full page load, so nothing of this session stays in the router cache.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (event === "SIGNED_OUT") window.location.assign("/login");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSignOut() {
    setFailed(false);
    // "local" signs out this browser only, not the user's other devices.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setFailed(true);
  }

  return (
    <header className="frame flex items-center justify-between gap-4 py-5">
      <Brand />
      <div className="flex min-w-0 items-center gap-4">
        {failed && <p role="alert" className="text-sm text-stamp">Couldn&apos;t sign out. Try again.</p>}
        {email && <p className="hidden truncate text-sm text-muted sm:block">{email}</p>}
        <button type="button" onClick={handleSignOut} className="btn btn-quiet btn-small">
          Sign out
        </button>
      </div>
    </header>
  );
}
