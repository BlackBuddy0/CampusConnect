const API_BASE_URL = 'http://127.0.0.1:5000/campusconnect/v1';

/**
 * Reusable centralized fetch helper that:
 * 1. Appends the base URL to all endpoints.
 * 2. Automatically attaches 'Authorization: Bearer <token>' if a token is in localStorage.
 * 3. Handles parsing JSON and robust error mapping.
 */
const apiFetch = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = localStorage.getItem('jwtToken');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);
    
    // Attempt to parse json, fallback to empty object if no body
    let result = {};
    try {
      result = await response.json();
    } catch (e) {
      // Body might be empty
    }

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('jwtToken');
        localStorage.removeItem('currentUser');
        window.dispatchEvent(new Event('auth-error'));
      }
      throw new Error(result.message || `Request failed with status ${response.status}`);
    }

    return result;
  } catch (error) {
    console.error(`API Fetch error [${endpoint}]:`, error.message);
    throw error;
  }
};

export const api = {
  auth: {
    login: async (email, password) => {
      return await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    },
    signup: async (userData, isStudent) => {
      const endpoint = isStudent ? '/students/signup' : '/faculty/signup';
      return await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(userData),
      });
    },
    forgotPassword: async (email, otp, password, passwordConfirm) => {
      return await apiFetch('/auth/forgot-password', {
        method: 'PATCH',
        body: JSON.stringify({ email, otp, purpose: 'Password Change', password, passwordConfirm }),
      });
    },
    changePassword: async (password, newPassword, newPasswordConfirm) => {
      return await apiFetch('/auth/change-password', {
        method: 'PATCH',
        body: JSON.stringify({ password, newPassword, newPasswordConfirm }),
      });
    },
    deleteAccount: async (email, otp) => {
      return await apiFetch('/auth/delete-account', {
        method: 'DELETE',
        body: JSON.stringify({ email, otp, purpose: 'Delete User' }),
      });
    },
  },
  otp: {
    sendOTP: async (email, purpose) => {
      return await apiFetch('/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ email, purpose }),
      });
    },
  },
  clubs: {
    getClubs: async () => {
      return await apiFetch('/clubs', { method: 'GET' });
    },
    createClub: async (clubData) => {
      return await apiFetch('/clubs', {
        method: 'POST',
        body: JSON.stringify(clubData),
      });
    },
    addMember: async (clubId, email) => {
      return await apiFetch(`/clubs/${clubId}`, {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },
    addAdvisor: async (clubId, email) => {
      return await apiFetch(`/clubs/${clubId}/add-advisor`, {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },
    removeMember: async (clubId, email) => {
      return await apiFetch(`/clubs/${clubId}/remove-member`, {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },
    leaveClub: async (clubId) => {
      return await apiFetch(`/clubs/${clubId}/leave-club`, {
        method: 'POST',
      });
    },
    transferPresidency: async (clubId, newPresidentId) => {
      return await apiFetch(`/clubs/${clubId}/transfer-presidency`, {
        method: 'POST',
        body: JSON.stringify({ newPresident: newPresidentId }),
      });
    },
    deleteClub: async (clubId, advisorEmail, otp) => {
      return await apiFetch(`/clubs/${clubId}`, {
        method: 'DELETE',
        body: JSON.stringify({ advisorEmail, otp, purpose: 'Delete Club' }),
      });
    },
  },
  messages: {
    getMessages: async (clubId) => {
      return await apiFetch(`/clubs/${clubId}/chat`, { method: 'GET' });
    },
    sendMessage: async (clubId, payload) => {
      return await apiFetch(`/clubs/${clubId}/chat`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    deleteMessage: async (clubId, messageId) => {
      return await apiFetch(`/clubs/${clubId}/chat/${messageId}`, {
        method: 'DELETE',
      });
    },
    votePoll: async (clubId, messageId, optionIndex) => {
      return await apiFetch(`/clubs/${clubId}/chat/vote/${messageId}`, {
        method: 'PATCH',
        body: JSON.stringify({ optionIndex }),
      });
    },
    removeVote: async (clubId, messageId, optionIndex) => {
      return await apiFetch(`/clubs/${clubId}/chat/vote/${messageId}`, {
        method: 'DELETE',
        body: JSON.stringify({ optionIndex }),
      });
    },
  },
  students: {
    getStudents: async () => {
      return await apiFetch('/students', { method: 'GET' });
    },
    getStudentById: async (id) => {
      return await apiFetch(`/students/${id}`, { method: 'GET' });
    },
    updateProfile: async (profileData) => {
      return await apiFetch('/students/update-profile', {
        method: 'PATCH',
        body: JSON.stringify(profileData),
      });
    },
  },
  faculty: {
    getFaculty: async () => {
      return await apiFetch('/faculty', { method: 'GET' });
    },
    getFacultyById: async (id) => {
      return await apiFetch(`/faculty/${id}`, { method: 'GET' });
    },
    updateProfile: async (profileData) => {
      return await apiFetch('/faculty/update-profile', {
        method: 'PATCH',
        body: JSON.stringify(profileData),
      });
    },
  },
};
