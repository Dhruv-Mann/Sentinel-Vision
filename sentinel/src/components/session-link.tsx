"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

/** "Dashboard" when there is a session, "Sign in" otherwise. Display only. */
export default function SessionLink() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    // Fires straight away with the current session, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(session !== null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <Link href={signedIn ? "/dashboard" : "/login"} className="btn btn-quiet btn-small">
      {signedIn ? "Dashboard" : "Sign in"}
    </Link>
  );
}
