const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface SignInPayload {
  email: string;
  password: string;
}

export interface SignUpPayload {
  email: string;
  password: string;
  full_name: string;
}

export interface AuthResponse {
  user_id: string;
  access_token: string;
  user?: {
    user_id: string;
    email: string;
    full_name: string;
    role: string;
  };
}

export const signIn = async (payload: SignInPayload): Promise<AuthResponse> => {
  // Step 1: Sign in to get access_token
  const response = await fetch(`${API_BASE}/db/auth/signin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Sign in failed');
  }

  // Step 2: Fetch profile to get full_name and role
  let user: AuthResponse['user'] = undefined;
  try {
    const profileRes = await fetch(`${API_BASE}/db/profiles/${data.user_id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${data.access_token}`,
      },
    });
    const profileData = await profileRes.json();
    if (profileData.success && profileData.profile) {
      user = {
        user_id: data.user_id,
        email: profileData.profile.email || data.email,
        full_name: profileData.profile.full_name || '',
        role: profileData.profile.role || 'user',
      };
    }
  } catch {
    // Fallback if profile fetch fails
    user = {
      user_id: data.user_id,
      email: data.email || payload.email,
      full_name: '',
      role: 'user',
    };
  }

  return {
    user_id: data.user_id,
    access_token: data.access_token,
    user,
  };
};

export const signUp = async (payload: SignUpPayload): Promise<AuthResponse> => {
  // Step 1: Sign up
  const response = await fetch(`${API_BASE}/db/auth/signup`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Sign up failed');
  }

  // Step 2: Auto sign-in to get access_token (signup doesn't return one)
  try {
    return await signIn({
      email: payload.email,
      password: payload.password,
    });
  } catch {
    // If email confirmation is required, sign-in may fail
    // Return what we have from signup
    return {
      user_id: data.user_id,
      access_token: '',
      user: {
        user_id: data.user_id,
        email: data.email || payload.email,
        full_name: payload.full_name,
        role: 'user',
      },
    };
  }
};
