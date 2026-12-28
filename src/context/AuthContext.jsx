import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';

const AuthContext = createContext(null);

function translateAuthError(error) {
  const message = (error?.message || '').toLowerCase();

  if (message.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (message.includes('email not confirmed')) {
    return 'Email akun belum dikonfirmasi. Cek pengaturan akun di Supabase.';
  }
  if (message.includes('too many requests') || error?.status === 429) {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.';
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet Anda.';
  }
  return 'Tidak dapat masuk saat ini. Periksa kembali email dan kata sandi.';
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);

  // 1. Pantau sesi Supabase Auth (tanpa query DB di dalam callback onAuthStateChange)
  useEffect(() => {
    if (!supabase) {
      setSessionLoading(false);
      return undefined;
    }

    let isMounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return;
      if (!error) {
        setSession(data.session ?? null);
      }
      setSessionLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
      }
      setSessionLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  // 2. Muat profil peran dari public.profiles setiap user ID berubah
  const fetchProfile = useCallback(async (uid) => {
    if (!supabase || !uid) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    setProfileError(null);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, nama, role')
      .eq('id', uid)
      .maybeSingle();

    if (error) {
      setProfile(null);
      setProfileError('Gagal memuat profil akun. Periksa koneksi lalu coba lagi.');
      setProfileLoading(false);
      return;
    }

    if (!data || !['admin', 'kasir'].includes(data.role)) {
      setProfile(null);
      setProfileError(
        'Akun ini belum memiliki profil peran (Admin atau Kasir) di database. Lengkapi tabel profiles terlebih dahulu.'
      );
      setProfileLoading(false);
      return;
    }

    setProfile(data);
    setProfileError(null);
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    fetchProfile(userId);
  }, [userId, fetchProfile]);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      return {
        error:
          'Konfigurasi Supabase belum lengkap. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY tersedia di .env.local.',
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: translateAuthError(error) };
    }

    return { error: null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { error: null };
    const { error } = await supabase.auth.signOut();
    return { error: error ? 'Gagal keluar dari sesi. Silakan coba lagi.' : null };
  }, []);

  const refreshProfile = useCallback(() => {
    if (userId) {
      return fetchProfile(userId);
    }
    return Promise.resolve();
  }, [userId, fetchProfile]);

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading: sessionLoading || (Boolean(userId) && profileLoading),
      profileError,
      isConfigured: isSupabaseConfigured,
      signIn,
      signOut,
      refreshProfile,
    }),
    [
      session,
      profile,
      sessionLoading,
      userId,
      profileLoading,
      profileError,
      signIn,
      signOut,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return ctx;
}
