import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Workspace, Permission, UserRole, checkPermission, getPresetPermissions } from '../types';
import { api } from '../services/api';
import { socketService } from '../services/socket';
import { auth, googleProvider } from '../lib/firebase';
import { signInWithPopup } from 'firebase/auth';
import { useRouter } from '../router/router';

interface AuthContextType {
  user: User | null;
  workspace: Workspace | null;
  workspaces: Workspace[];
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOwnerOrAdmin: boolean;
  isAgent: boolean;
  isSuperAdmin: boolean;
  role: UserRole | null;
  permissions: Permission[];
  hasPermission: (permission: Permission | Permission[]) => boolean;
  login: (email: string, password?: string) => Promise<void>;
  signup: (data: { name: string; email: string; password?: string; workspaceName?: string; businessName?: string }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  switchWorkspace: (workspaceId: string) => void;
  updateCurrentWorkspace: (updates: Partial<Workspace>) => Promise<void>;
  updateWorkspace?: (updates: Partial<Workspace>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { navigate } = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [token, setToken] = useState<string | null>(api.getToken());
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const currentToken = api.getToken();
    if (!currentToken) {
      setUser(null);
      setWorkspace(null);
      setWorkspaces([]);
      setToken(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      setWorkspace(data.workspace);
      setWorkspaces(data.workspaces || []);
      setToken(currentToken);

      if (currentToken && data.workspace?.id) {
        socketService.connect(currentToken, data.workspace.id);
      }
    } catch (e: any) {
      const errMsg = e?.message || '';
      // If it is a temporary network hiccup or server startup, do not wipe valid auth
      if (errMsg.includes('Failed to fetch') || errMsg.includes('NetworkError') || !navigator.onLine) {
        console.warn('Backend temporarily unavailable during session check; preserving session credentials');
        return;
      }
      console.warn('Session expired or invalid, resetting auth state:', errMsg);
      api.setToken(null);
      api.setWorkspaceId(null);
      setUser(null);
      setWorkspace(null);
      setWorkspaces([]);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email: string, password?: string) => {
    setIsLoading(true);
    try {
      const res = await api.login(email, password);
      setUser(res.user);
      setWorkspace(res.workspace);
      setWorkspaces(res.workspaces || []);
      setToken(res.token);
      socketService.connect(res.token, res.workspace.id);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: { name: string; email: string; password?: string; workspaceName?: string; businessName?: string }) => {
    setIsLoading(true);
    try {
      const res = await api.signup({
        name: data.name,
        email: data.email,
        password: data.password || 'password123',
        businessName: data.workspaceName || data.businessName,
      });
      setUser(res.user);
      setWorkspace(res.workspace);
      setWorkspaces(res.workspaces || []);
      setToken(res.token);
      socketService.connect(res.token, res.workspace.id);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const googleUser = result.user;
      if (googleUser && googleUser.email) {
        const idToken = await googleUser.getIdToken();
        const res = await api.loginWithGoogle({
          idToken,
          email: googleUser.email,
          name: googleUser.displayName || undefined,
          avatar: googleUser.photoURL || undefined,
        });

        setUser(res.user);
        setWorkspace(res.workspace);
        setWorkspaces(res.workspaces || []);
        setToken(res.token);
        socketService.connect(res.token, res.workspace.id);
      }
    } catch (err: any) {
      console.error('Firebase Google Sign-In error:', err);
      let userFriendlyMessage = 'Google sign-in failed. Please try again.';
      if (err?.code === 'auth/popup-closed-by-user') {
        userFriendlyMessage = 'Sign-in cancelled. The Google sign-in window was closed.';
      } else if (err?.code === 'auth/popup-blocked') {
        userFriendlyMessage = 'The Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
      } else if (err?.code === 'auth/unauthorized-domain') {
        userFriendlyMessage = 'This domain is not authorized for Google Sign-In in Firebase Console. Please add it under Authentication > Settings > Authorized domains.';
      } else if (err?.code === 'auth/operation-not-allowed') {
        userFriendlyMessage = 'Google Sign-In is not enabled in Firebase Console. Please enable the Google provider under Authentication > Sign-in method.';
      } else if (err?.code === 'auth/internal-error') {
        userFriendlyMessage = 'Google authentication encountered an internal error. Please ensure the Google provider is enabled in Firebase Console and authorized domains include your domain.';
      } else if (err?.code === 'auth/network-request-failed') {
        userFriendlyMessage = 'A network error occurred while contacting Google authentication servers. Please check your connection and try again.';
      } else if (err?.message) {
        userFriendlyMessage = err.message;
      }
      throw new Error(userFriendlyMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await api.logout();
      await auth.signOut().catch(() => {});
    } catch (e) {
      // ignore
    } finally {
      socketService.disconnect();
      setUser(null);
      setWorkspace(null);
      setWorkspaces([]);
      setToken(null);
      setIsLoading(false);
      navigate('/login');
    }
  };

  const switchWorkspace = (workspaceId: string) => {
    const target = workspaces.find((w) => w.id === workspaceId);
    if (target) {
      setWorkspace(target);
      api.setWorkspaceId(target.id);
      if (token) {
        socketService.connect(token, target.id);
      }
      refreshAuth();
    }
  };

  const updateCurrentWorkspace = async (updates: Partial<Workspace>) => {
    if (!workspace) return;
    const res = await api.updateWorkspace(workspace.id, updates);
    setWorkspace(res.workspace);
    setWorkspaces((prev) => prev.map((w) => (w.id === res.workspace.id ? res.workspace : w)));
  };

  const completeOnboarding = async () => {
    if (!workspace) return;
    await updateCurrentWorkspace({ onboardingCompleted: true });
  };

  const isSuperAdmin = user?.platformRole === 'super_admin';
  const role: UserRole | null = (user?.role as UserRole) || null;
  const isOwnerOrAdmin = isSuperAdmin || role === 'owner' || role === 'admin';
  const isAgent = role === 'agent' || role === 'support_agent' || role === 'sales_agent' || role === 'manager' || role === 'custom_agent';

  const permissions: Permission[] = isOwnerOrAdmin
    ? ['*']
    : (user?.permissions && user.permissions.length > 0
        ? user.permissions
        : (role ? getPresetPermissions(role) : []));

  const hasPermission = useCallback((permission: Permission | Permission[]): boolean => {
    if (isOwnerOrAdmin) return true;
    const required = Array.isArray(permission) ? permission : [permission];
    return required.some((p) => checkPermission(permissions, p));
  }, [isOwnerOrAdmin, permissions]);

  return (
    <AuthContext.Provider
      value={{
        user,
        workspace,
        workspaces,
        token,
        isLoading,
        isAuthenticated: Boolean(user),
        isOwnerOrAdmin,
        isAgent,
        isSuperAdmin,
        role,
        permissions,
        hasPermission,
        login,
        signup,
        loginWithGoogle,
        logout,
        switchWorkspace,
        updateCurrentWorkspace,
        updateWorkspace: updateCurrentWorkspace,
        completeOnboarding,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
