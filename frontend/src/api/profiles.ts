const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface UserProfile {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

// ── Get All Profiles ─────────────────────────────────────────────────
export const getProfiles = async (token: string): Promise<UserProfile[]> => {
  const response = await fetch(`${API_BASE}/db/profiles`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch profiles');
  }

  // Backend returns {success, count, profiles: [{id, email, full_name, role, ...}]}
  // Frontend expects UserProfile[] with 'user_id' instead of 'id'
  const profiles = data.profiles || [];
  return profiles.map((p: any) => ({
    user_id: p.id,
    email: p.email || '',
    full_name: p.full_name || '',
    role: p.role || 'user',
    created_at: p.created_at || '',
  }));
};

// ── Promote User to Admin ────────────────────────────────────────────
export const promoteToAdmin = async (email: string, token: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/db/admins/promote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ email }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to promote user');
  }
};

// ── Demote Admin to User ─────────────────────────────────────────────
export const demoteAdmin = async (email: string, token: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/db/admins/demote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ email }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to demote admin');
  }
};
