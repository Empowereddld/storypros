/* ─────────────────────────────────────────────
 * Auth Context — backed by Supabase
 * ───────────────────────────────────────────── */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { setActiveProgressChild } from "@/services/progress";
import { hydrateOwnedFromCloud } from "@/services/shop";
import { hydrateSubscriptionsFromCloud } from "@/services/subscription";
import {
  WORKSPACE_PERSONA,
  seedWorkspacePersonaData,
  type WorkspaceRole,
} from "@/services/workspaceAccounts";
import { isWorkspacePreview } from "@/lib/workspacePreview";

// ── Types ──

export interface Profile {
  id: string;
  email: string;
  displayName: string;
  role: "parent" | "slp" | "teacher" | "admin";
  onboarded: boolean;
  /** Editor-only local workspace; never a cloud account or session. */
  isWorkspace?: boolean;
}

export interface Child {
  id: string;
  profileId: string;
  name: string;
  age: number | null;
  currentLevel: number;
  levelOverride: boolean;
  ttsSpeed: "slow" | "normal" | "fast";
  ttsAutoplay: boolean;
}

interface SignInResult {
  error?: string;
  redirected?: boolean;
  role?: Profile["role"];
  onboarded?: boolean;
}

interface AuthContextType {
  user: { id: string; email: string } | null;
  profile: Profile | null;
  children: Child[];
  activeChild: Child | null;
  setActiveChild: (child: Child) => void;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    displayName: string,
    role?: Profile["role"],
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  resendConfirmation: (email: string) => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signInWithGoogle: () => Promise<SignInResult>;
  signInWithApple: () => Promise<SignInResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error?: string }>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  updateChild: (childId: string, updates: Partial<Child>) => Promise<void>;
  addChild: (name: string, age: number | null) => Promise<Child>;
  markOnboarded: () => Promise<boolean>;
  /** Start the editor-only local workspace (no cloud auth involved). */
  startWorkspaceSession: (options?: { onboarding?: boolean }) => void;
  /** Switch the role shown in the local workspace. No-op for real accounts. */
  setWorkspaceRole: (role: WorkspaceRole) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// ── Row mappers ──

interface ProfileRow {
  id: string;
  email: string | null;
  display_name: string;
  role: string;
  onboarded: boolean;
}

interface ChildRow {
  id: string;
  profile_id: string;
  name: string;
  age: number | null;
  current_level: number;
  level_override: boolean;
  tts_speed: string;
  tts_autoplay: boolean;
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email ?? "",
    displayName: row.display_name ?? "",
    role: (row.role as Profile["role"]) ?? "parent",
    onboarded: !!row.onboarded,
  };
}

function mapChild(row: ChildRow): Child {
  return {
    id: row.id,
    profileId: row.profile_id,
    name: row.name,
    age: row.age,
    currentLevel: row.current_level,
    levelOverride: row.level_override,
    ttsSpeed: (row.tts_speed as Child["ttsSpeed"]) ?? "normal",
    ttsAutoplay: !!row.tts_autoplay,
  };
}

const ACTIVE_CHILD_KEY = "storypros_active_child";
const WORKSPACE_SESSION_KEY = "storypros_workspace_session";
const LEGACY_DEMO_SESSION_KEY = "storypros_demo_session";

interface WorkspaceSession {
  role: WorkspaceRole;
  /** True = walk through onboarding from scratch (no child yet, onboarded=false) */
  onboarding?: boolean;
}

function loadWorkspaceSession(): WorkspaceSession | null {
  if (!isWorkspacePreview()) return null;
  try {
    const raw = localStorage.getItem(WORKSPACE_SESSION_KEY);
    const session = raw ? (JSON.parse(raw) as WorkspaceSession) : null;
    if (session?.role !== "parent" && session?.role !== "slp" && session?.role !== "teacher") {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function buildWorkspaceAuthState(session: WorkspaceSession) {
  const persona = WORKSPACE_PERSONA;
  const user = { id: persona.id, email: persona.email };
  const profile: Profile = {
    id: persona.id,
    email: persona.email,
    displayName: persona.displayName,
    role: session.role,
    // Onboarding starts un-onboarded with no children, just like a new family.
    onboarded: !session.onboarding,
    isWorkspace: true,
  };
  if (session.onboarding) {
    return { user, profile, child: null as Child | null };
  }
  const child: Child = {
    id: persona.childId,
    profileId: persona.id,
    name: persona.childName,
    age: 6,
    currentLevel: 1,
    levelOverride: false,
    ttsSpeed: "normal",
    ttsAutoplay: false,
  };
  return { user, profile, child: child as Child | null };
}

// Go straight to the correct screen instead of showing the village while
// the auth listener is still fetching the parent profile and children.
async function signInDestination(userId: string): Promise<SignInResult> {
  const { data } = await supabase
    .from("profiles")
    .select("role,onboarded")
    .eq("id", userId)
    .maybeSingle();
  return { role: (data?.role as Profile["role"]) ?? "parent", onboarded: data?.onboarded };
}

async function signInWithProvider(provider: "apple" | "google"): Promise<SignInResult> {
  try {
    const { lovable } = await import("@/integrations/lovable");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      return { error: result.error instanceof Error ? result.error.message : String(result.error) };
    }
    if (result.redirected) return { redirected: true };
    // In an embedded preview, the broker can finish in a popup instead.
    const { data } = await supabase.auth.getSession();
    if (!data.session) return { error: "Sign-in didn’t finish. Please try again." };
    return signInDestination(data.session.user.id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

// ── Provider ──

export function AuthProvider({ children: childrenNodes }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [childProfiles, setChildProfiles] = useState<Child[]>([]);
  const [activeChild, setActiveChildState] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);
  const pendingSignUpMetaRef = useRef<{
    userId: string;
    displayName: string;
    role: Profile["role"];
  } | null>(null);

  const loadProfileAndChildren = useCallback(async (userId: string, email: string) => {
    const [{ data: profileRow, error: profileError }, { data: childRows, error: childError }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase
          .from("children")
          .select("*")
          .eq("profile_id", userId)
          .order("created_at", { ascending: true }),
      ]);

    // A network error is not evidence that a family or its children are missing.
    // Keep any known profile during refresh. Initial loads can retry on screen.
    if (profileError || childError) return;
    let p: Profile | null = profileRow ? mapProfile(profileRow as ProfileRow) : null;

    // If signup just happened with extra metadata, patch the profile row
    if (p && pendingSignUpMetaRef.current?.userId === userId) {
      const meta = pendingSignUpMetaRef.current;
      pendingSignUpMetaRef.current = null;
      if (meta.displayName && (!p.displayName || p.displayName !== meta.displayName)) {
        const { data: updated } = await supabase
          .from("profiles")
          .update({ display_name: meta.displayName, role: meta.role })
          .eq("id", userId)
          .select()
          .maybeSingle();
        if (updated) p = mapProfile(updated as ProfileRow);
      }
    }

    // Fallback: trigger may not have run yet (race), create profile row
    if (!p) {
      const { data: inserted } = await supabase
        .from("profiles")
        .insert({ id: userId, email, display_name: "", role: "parent" })
        .select()
        .maybeSingle();
      if (inserted) p = mapProfile(inserted as ProfileRow);
    }

    const kids = (childRows ?? []).map((r) => mapChild(r as ChildRow));
    setProfile(p);
    setChildProfiles(kids);

    // restore active child
    const storedId = typeof window !== "undefined" ? localStorage.getItem(ACTIVE_CHILD_KEY) : null;
    const found = storedId ? kids.find((c) => c.id === storedId) : null;
    setActiveChildState(found ?? kids[0] ?? null);
  }, []);

  // Keep the progress store scoped to the active child
  // (setActiveProgressChild also hydrates progress from the cloud)
  useEffect(() => {
    setActiveProgressChild(activeChild?.id);
    if (activeChild?.id) {
      void hydrateOwnedFromCloud(activeChild.id);
    }
  }, [activeChild?.id]);

  // Refresh subscription cache once the account's children are known
  useEffect(() => {
    if (childProfiles.length > 0) {
      void hydrateSubscriptionsFromCloud();
    }
  }, [childProfiles.length]);

  // Initial session + listener
  useEffect(() => {
    let mounted = true;

    // Old demo sessions are no longer valid. The preview workspace is the
    // only local session that can be restored, and only on a preview host.
    if (typeof window !== "undefined") localStorage.removeItem(LEGACY_DEMO_SESSION_KEY);
    const workspaceSession = loadWorkspaceSession();
    if (workspaceSession) {
      const restored = buildWorkspaceAuthState(workspaceSession);
      setUser(restored.user);
      setProfile(restored.profile);
      setChildProfiles(restored.child ? [restored.child] : []);
      setActiveChildState(restored.child);
      setLoading(false);
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const u = { id: session.user.id, email: session.user.email ?? "" };
        setUser(u);
        // defer DB calls to avoid deadlock inside the listener
        setTimeout(() => {
          void loadProfileAndChildren(u.id, u.email);
        }, 0);
      } else {
        setUser(null);
        setProfile(null);
        setChildProfiles([]);
        setActiveChildState(null);
      }
    });

    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      if (data.session?.user) {
        const u = { id: data.session.user.id, email: data.session.user.email ?? "" };
        setUser(u);
        await loadProfileAndChildren(u.id, u.email);
      }
      setLoading(false);
    })();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileAndChildren]);

  const signUp = useCallback<AuthContextType["signUp"]>(
    async (email, password, displayName, role = "parent") => {
      pendingSignUpMetaRef.current = null;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { display_name: displayName, role },
        },
      });
      if (error) return { error: error.message };
      // Pending email confirmation must never leave metadata for another sign-in.
      if (data.session) {
        pendingSignUpMetaRef.current = { userId: data.session.user.id, displayName, role };
      }
      return { needsConfirmation: !data.session };
    },
    [],
  );

  const resendConfirmation = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    // Keep responses independent of whether this address already has an account.
    if (error?.status === 429) return { error: "Please wait a minute and try again." };
    if (error) return { error: "We couldn’t resend the link. Please try again." };
    return {};
  }, []);

  const signIn = useCallback<AuthContextType["signIn"]>(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return signInDestination(data.user.id);
  }, []);

  const signInWithGoogle = useCallback(() => signInWithProvider("google"), []);
  const signInWithApple = useCallback(() => signInWithProvider("apple"), []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    if (typeof window !== "undefined") {
      localStorage.removeItem(ACTIVE_CHILD_KEY);
      localStorage.removeItem(WORKSPACE_SESSION_KEY);
      localStorage.removeItem(LEGACY_DEMO_SESSION_KEY);
    }
    setUser(null);
    setProfile(null);
    setChildProfiles([]);
    setActiveChildState(null);
  }, []);

  const startWorkspaceSession = useCallback((options?: { onboarding?: boolean }) => {
    if (!isWorkspacePreview()) return;
    const onboarding = options?.onboarding === true;
    if (!onboarding) seedWorkspacePersonaData(WORKSPACE_PERSONA);
    const session: WorkspaceSession = { role: "parent", onboarding };
    const built = buildWorkspaceAuthState(session);
    localStorage.setItem(WORKSPACE_SESSION_KEY, JSON.stringify(session));
    setUser(built.user);
    setProfile(built.profile);
    setChildProfiles(built.child ? [built.child] : []);
    setActiveChildState(built.child);
  }, []);

  const setWorkspaceRole = useCallback((role: WorkspaceRole) => {
    setProfile((prev) => {
      if (!prev?.isWorkspace) return prev;
      const session = loadWorkspaceSession();
      if (session) {
        localStorage.setItem(WORKSPACE_SESSION_KEY, JSON.stringify({ ...session, role }));
      }
      return { ...prev, role };
    });
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Profile>) => {
      if (!user) return;
      // Workspace sessions live entirely in memory/localStorage — no Supabase writes
      if (profile?.isWorkspace) {
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
        return;
      }
      const payload: {
        display_name?: string;
        role?: string;
        onboarded?: boolean;
      } = {};
      if (updates.displayName !== undefined) payload.display_name = updates.displayName;
      if (updates.role !== undefined) payload.role = updates.role;
      if (updates.onboarded !== undefined) payload.onboarded = updates.onboarded;
      if (Object.keys(payload).length === 0) return;
      const { data } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", user.id)
        .select()
        .maybeSingle();
      if (data) setProfile(mapProfile(data as ProfileRow));
    },
    [user, profile?.isWorkspace],
  );

  const updateChild = useCallback(
    async (childId: string, updates: Partial<Child>) => {
      // Workspace sessions live entirely in memory/localStorage — no Supabase writes
      if (profile?.isWorkspace) {
        setChildProfiles((prev) => prev.map((c) => (c.id === childId ? { ...c, ...updates } : c)));
        setActiveChildState((prev) =>
          prev && prev.id === childId ? { ...prev, ...updates } : prev,
        );
        return;
      }
      const payload: {
        name?: string;
        age?: number | null;
        current_level?: number;
        level_override?: boolean;
        tts_speed?: string;
        tts_autoplay?: boolean;
      } = {};
      if (updates.name !== undefined) payload.name = updates.name;
      if (updates.age !== undefined) payload.age = updates.age;
      if (updates.currentLevel !== undefined) payload.current_level = updates.currentLevel;
      if (updates.levelOverride !== undefined) payload.level_override = updates.levelOverride;
      if (updates.ttsSpeed !== undefined) payload.tts_speed = updates.ttsSpeed;
      if (updates.ttsAutoplay !== undefined) payload.tts_autoplay = updates.ttsAutoplay;
      if (Object.keys(payload).length === 0) return;
      const { data } = await supabase
        .from("children")
        .update(payload)
        .eq("id", childId)
        .select()
        .maybeSingle();
      if (data) {
        const mapped = mapChild(data as ChildRow);
        setChildProfiles((prev) => prev.map((c) => (c.id === childId ? mapped : c)));
        setActiveChildState((prev) => (prev && prev.id === childId ? mapped : prev));
      }
    },
    [profile?.isWorkspace],
  );

  const addChild = useCallback(
    async (name: string, age: number | null): Promise<Child> => {
      if (!user) throw new Error("Not signed in");
      // Workspace sessions create children locally — no Supabase writes
      if (profile?.isWorkspace) {
        const child: Child = {
          id: `workspace-child-${Date.now().toString(36)}`,
          profileId: user.id,
          name,
          age,
          currentLevel: 1,
          levelOverride: false,
          ttsSpeed: "normal",
          ttsAutoplay: false,
        };
        setChildProfiles((prev) => [...prev, child]);
        setActiveChildState(child);
        if (typeof window !== "undefined") localStorage.setItem(ACTIVE_CHILD_KEY, child.id);
        return child;
      }
      const { data, error } = await supabase
        .from("children")
        .insert({ profile_id: user.id, name, age })
        .select()
        .single();
      if (error || !data) throw new Error(error?.message ?? "Failed to add child");
      const mapped = mapChild(data as ChildRow);
      setChildProfiles((prev) => [...prev, mapped]);
      setActiveChildState(mapped);
      if (typeof window !== "undefined") localStorage.setItem(ACTIVE_CHILD_KEY, mapped.id);
      return mapped;
    },
    [user, profile?.isWorkspace],
  );

  const setActiveChild = useCallback((child: Child) => {
    setActiveChildState(child);
    if (typeof window !== "undefined") localStorage.setItem(ACTIVE_CHILD_KEY, child.id);
  }, []);

  const markOnboarded = useCallback(async () => {
    if (!user) return false;
    // Workspace sessions flip the flag locally and persist it on the session
    if (profile?.isWorkspace) {
      setProfile((prev) => (prev ? { ...prev, onboarded: true } : prev));
      const session = loadWorkspaceSession();
      if (session) {
        localStorage.setItem(
          WORKSPACE_SESSION_KEY,
          JSON.stringify({ ...session, onboarding: false }),
        );
      }
      return true;
    }
    const { data } = await supabase
      .from("profiles")
      .update({ onboarded: true })
      .eq("id", user.id)
      .select()
      .maybeSingle();
    if (!data?.onboarded) return false;
    setProfile(mapProfile(data as ProfileRow));
    return true;
  }, [user, profile?.isWorkspace]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        children: childProfiles,
        activeChild,
        setActiveChild,
        loading,
        signUp,
        resendConfirmation,
        signIn,
        signInWithGoogle,
        signInWithApple,
        signOut,
        resetPassword,
        updateProfile,
        updateChild,
        addChild,
        markOnboarded,
        startWorkspaceSession,
        setWorkspaceRole,
      }}
    >
      {childrenNodes}
    </AuthContext.Provider>
  );
}
