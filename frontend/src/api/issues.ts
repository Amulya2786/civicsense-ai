const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface PredictPayload {
  image: File;
  location: string;
  latitude: number;
  longitude: number;
}

export interface PredictResponse {
  category: string;
  confidence: number;
  pipeline_log: string[];
  model_name: string;
}

export interface ReportPayload {
  image: File;
  location: string;
  latitude: number;
  longitude: number;
  description: string;
  user_id: string;
}

export interface ReportResponse {
  issue_id: string;
  issue_number: number;
}

export interface IssueStatus {
  id: string;
  category: string;
  location: string;
  status: string;
  confidence: number;
  created_at: string;
  image_url?: string;
  issue_number: number;
}

export interface DashboardData {
  profile: {
    user_id: string;
    email: string;
    full_name: string;
    role: string;
  };
  issues: IssueStatus[];
  user_stats: {
    total_issues: number;
    resolved: number;
    pending: number;
    rejected: number;
  };
}

export interface StatusHistory {
  old_status: string;
  new_status: string;
  remarks: string;
  timestamp: string;
}

export interface AdminStats {
  total_issues: number;
  pending: number;
  resolved: number;
  rejected: number;
  by_category: Record<string, number>;
}

// ── Predict Issue (AI pipeline) ──────────────────────────────────────
export const predictIssue = async (payload: PredictPayload, token: string): Promise<PredictResponse> => {
  const formData = new FormData();
  formData.append('image', payload.image);
  formData.append('location', payload.location);
  formData.append('latitude', payload.latitude.toString());
  formData.append('longitude', payload.longitude.toString());

  const response = await fetch(`${API_BASE}/predict`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || error.message || 'Prediction failed');
  }

  const data = await response.json();

  // Map backend field names → frontend field names
  return {
    category: data.final_category,
    confidence: data.final_confidence,
    pipeline_log: data.pipeline_log || [],
    model_name: data.decided_by || 'Unknown',
  };
};

// ── Report Issue (detect + store in DB) ──────────────────────────────
export const reportIssue = async (payload: ReportPayload, token: string): Promise<ReportResponse> => {
  const formData = new FormData();
  formData.append('image', payload.image);
  formData.append('location', payload.location);
  formData.append('latitude', payload.latitude.toString());
  formData.append('longitude', payload.longitude.toString());
  formData.append('description', payload.description);
  formData.append('user_id', payload.user_id);

  const response = await fetch(`${API_BASE}/report`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || error.message || 'Report submission failed');
  }

  const data = await response.json();

  // Extract from nested issue object
  return {
    issue_id: data.issue?.id || '',
    issue_number: data.issue?.issue_number || 0,
  };
};

// ── Dashboard (profile + issues + stats) ─────────────────────────────
export const getDashboard = async (userId: string, token: string): Promise<DashboardData> => {
  const response = await fetch(`${API_BASE}/db/dashboard/${userId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch dashboard');
  }

  // Map backend shape → frontend shape
  const stats = data.user_stats || {};
  const pending = (stats.reported || 0) + (stats.accepted || 0) + (stats.resolving || 0);

  return {
    profile: {
      user_id: data.profile?.id || userId,
      email: data.profile?.email || '',
      full_name: data.profile?.full_name || '',
      role: data.profile?.role || 'user',
    },
    issues: data.issues || [],
    user_stats: {
      total_issues: stats.total || 0,
      resolved: stats.resolved || 0,
      pending: pending,
      rejected: stats.rejected || 0,
    },
  };
};

// ── Get All Issues (with optional filters) ───────────────────────────
export const getIssues = async (
  token: string,
  status?: string,
  category?: string
): Promise<IssueStatus[]> => {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (category) params.append('category', category);

  const response = await fetch(
    `${API_BASE}/db/issues${params.toString() ? '?' + params : ''}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch issues');
  }

  // Unwrap: backend returns {success, count, issues: [...]}
  return data.issues || [];
};

// ── Get Single Issue Detail ──────────────────────────────────────────
export const getIssueDetail = async (issueId: string, token: string): Promise<IssueStatus> => {
  const response = await fetch(`${API_BASE}/db/issues/${issueId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch issue');
  }

  // Unwrap: backend returns {success, issue: {...}}
  return data.issue;
};

// ── Get Issue Images ─────────────────────────────────────────────────
export const getIssueImages = async (issueId: string, token: string): Promise<string[]> => {
  const response = await fetch(`${API_BASE}/db/issue-images/${issueId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  if (!data.success) {
    return [];
  }

  // Backend returns {success, count, images: [{id, image_url, ...}]}
  // Frontend expects string[] of URLs
  const images = data.images || [];
  return images.map((img: any) => img.image_url).filter(Boolean);
};

// ── Get Status History ───────────────────────────────────────────────
export const getStatusHistory = async (issueId: string, token: string): Promise<StatusHistory[]> => {
  const response = await fetch(`${API_BASE}/db/status-history/${issueId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  if (!data.success) {
    return [];
  }

  // Backend returns {success, count, history: [{..., changed_at}]}
  // Frontend expects StatusHistory[] with 'timestamp' field
  const history = data.history || [];
  return history.map((h: any) => ({
    old_status: h.old_status || '',
    new_status: h.new_status || '',
    remarks: h.remarks || '',
    timestamp: h.changed_at || '',
  }));
};

// ── Update Issue Status (admin) ──────────────────────────────────────
export const updateIssueStatus = async (
  issueId: string,
  status: string,
  remarks: string,
  token: string
): Promise<void> => {
  const response = await fetch(`${API_BASE}/db/issues/${issueId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ status, admin_remarks: remarks }),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to update status');
  }
};

// ── Get Admin Stats ──────────────────────────────────────────────────
export const getAdminStats = async (token: string): Promise<AdminStats> => {
  const response = await fetch(`${API_BASE}/db/issues/stats`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch stats');
  }

  // Backend returns {success, stats: {total, pending, resolved, rejected, by_status, by_category}}
  // Frontend expects {total_issues, pending, resolved, rejected, by_category}
  const stats = data.stats || {};
  return {
    total_issues: stats.total || 0,
    pending: stats.pending || 0,
    resolved: stats.resolved || 0,
    rejected: stats.rejected || 0,
    by_category: stats.by_category || {},
  };
};
