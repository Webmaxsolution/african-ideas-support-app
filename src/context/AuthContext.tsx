import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole, AgentStatus } from '../types/index.js';
import { api } from '../services/api.js';

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  loading: boolean;
  loginAsUser: (userId: string) => Promise<void>;
  updateStatus: (status: AgentStatus) => Promise<void>;
  refreshUsers: () => Promise<void>;
  // RBAC Permission checks
  isSuperAdmin: boolean;
  isManager: boolean;
  isAgent: boolean;
  isViewer: boolean;
  canManageSettings: boolean;
  canManageIntegrations: boolean;
  canBroadcast: boolean;
  canManageTeam: boolean;
  canResolveConversations: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const loadInitial = useCallback(async () => {
    try {
      const [meRes, usersRes] = await Promise.all([api.getMe(), api.getUsers()]);
      if (meRes.success) setCurrentUser(meRes.user);
      if (usersRes.success) setUsers(usersRes.users);
    } catch (err) {
      console.error('[Auth] Failed to load session:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const refreshUsers = async () => {
    try {
      const res = await api.getUsers();
      if (res.success) setUsers(res.users);
    } catch (err) {
      console.error('[Auth] Failed to refresh users:', err);
    }
  };

  const loginAsUser = async (userId: string) => {
    try {
      const res = await api.loginAsUser(userId);
      if (res.success) {
        setCurrentUser(res.user);
        await refreshUsers();
      }
    } catch (err) {
      console.error('[Auth] Failed to switch user:', err);
    }
  };

  const updateStatus = async (status: AgentStatus) => {
    if (!currentUser) return;
    try {
      const res = await api.updateStatus(status);
      if (res.success) {
        setCurrentUser(res.user);
        await refreshUsers();
      }
    } catch (err) {
      console.error('[Auth] Failed to update status:', err);
    }
  };

  const role = currentUser?.role || 'viewer';
  const isSuperAdmin = role === 'super_admin';
  const isManager = role === 'support_manager' || isSuperAdmin;
  const isAgent = role === 'support_agent' || isManager;
  const isViewer = role === 'viewer';

  const canManageSettings = isSuperAdmin;
  const canManageIntegrations = isSuperAdmin;
  const canBroadcast = isManager;
  const canManageTeam = isManager;
  const canResolveConversations = !isViewer;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        loading,
        loginAsUser,
        updateStatus,
        refreshUsers,
        isSuperAdmin,
        isManager,
        isAgent,
        isViewer,
        canManageSettings,
        canManageIntegrations,
        canBroadcast,
        canManageTeam,
        canResolveConversations,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
