"use client";

import { createClient } from "@/lib/supabase/client";
import { Profile } from "@/types/database";
import { User } from "@supabase/supabase-js";
import { useEffect, useState, useRef, useMemo } from "react";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);
  const profileCache = useRef<Map<string, Profile>>(new Map());

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async (userId: string) => {
      const cached = profileCache.current.get(userId);
      if (cached) return cached;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (data) profileCache.current.set(userId, data);
      return data;
    };

    const resolveAuth = async (u: User | null) => {
      if (!mounted) return;
      setUser(u);
      if (u) {
        const prof = await fetchProfile(u.id);
        if (mounted) {
          setProfile(prof);
          setLoading(false);
        }
      } else {
        setProfile(null);
        setLoading(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      resolveAuth(session?.user ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      resolveAuth(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const signOut = async () => {
    profileCache.current.clear();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    window.location.href = "/login";
  };

  return { user, profile, loading, signOut, supabase };
}
