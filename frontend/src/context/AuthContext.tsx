import React, { createContext, useContext, useEffect, useState } from 'react';

export interface UserProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
}

interface AuthContextType {
  userId: string | null;
  token: string | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  login: (userId: string, token: string, profile?: UserProfile) => void;
  logout: () => void;
  setProfile: (profile: UserProfile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const storedUserId = localStorage.getItem('user_id');
    const storedToken = localStorage.getItem('access_token');
    const storedProfile = localStorage.getItem('profile');

    if (storedUserId && storedToken) {
      setUserId(storedUserId);
      setToken(storedToken);
      if (storedProfile) {
        setProfile(JSON.parse(storedProfile));
      }
    }
  }, []);

  const login = (userId: string, token: string, userProfile?: UserProfile) => {
    setUserId(userId);
    setToken(token);
    localStorage.setItem('user_id', userId);
    localStorage.setItem('access_token', token);

    if (userProfile) {
      setProfile(userProfile);
      localStorage.setItem('profile', JSON.stringify(userProfile));
    }
  };

  const logout = () => {
    setUserId(null);
    setToken(null);
    setProfile(null);
    localStorage.removeItem('user_id');
    localStorage.removeItem('access_token');
    localStorage.removeItem('profile');
  };

  const updateProfile = (newProfile: UserProfile) => {
    setProfile(newProfile);
    localStorage.setItem('profile', JSON.stringify(newProfile));
  };

  return (
    <AuthContext.Provider
      value={{
        userId,
        token,
        profile,
        isAuthenticated: !!userId && !!token,
        login,
        logout,
        setProfile: updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
