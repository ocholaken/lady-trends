import React, { createContext, useContext, useReducer, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  loading: true,
  error: null
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, loading: true, error: null };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        loading: false,
        error: null
      };
    case 'AUTH_FAIL':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
        error: action.payload
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
        error: null
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Set up axios defaults
  useEffect(() => {
    if (state.token) {
      axios.defaults.headers.common['x-auth-token'] = state.token;
      localStorage.setItem('token', state.token);
    } else {
      delete axios.defaults.headers.common['x-auth-token'];
      localStorage.removeItem('token');
    }
  }, [state.token]);

  // Check if user is authenticated on app load
  useEffect(() => {
    const loadUser = async () => {
      if (state.token) {
        try {
          const res = await axios.get('/api/auth/user');
          dispatch({
            type: 'AUTH_SUCCESS',
            payload: { user: res.data, token: state.token }
          });
        } catch (err) {
          dispatch({ type: 'AUTH_FAIL', payload: 'Token is invalid' });
        }
      } else {
        dispatch({ type: 'AUTH_FAIL', payload: null });
      }
    };

    loadUser();
  }, []);

  // Register user
  const register = async (userData) => {
    dispatch({ type: 'AUTH_START' });
    try {
      const res = await axios.post('/api/auth/register', userData);
      
      if (res.data.message) {
        toast.success(res.data.message);
        return { success: true, requiresVerification: true };
      }
      
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: res.data.user, token: res.data.token }
      });
      
      toast.success('Registration successful!');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Registration failed';
      dispatch({ type: 'AUTH_FAIL', payload: error });
      toast.error(error);
      return { success: false, error };
    }
  };

  // Login user
  const login = async (credentials) => {
    dispatch({ type: 'AUTH_START' });
    try {
      const res = await axios.post('/api/auth/login', credentials);
      
      if (res.data.requiresVerification) {
        toast.error('Please verify your email before logging in');
        return { success: false, requiresVerification: true };
      }
      
      if (res.data.requires2FA) {
        toast.info('Two-factor authentication required');
        return { success: false, requires2FA: true, email: res.data.email };
      }
      
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: res.data.user, token: res.data.token }
      });
      
      toast.success('Login successful!');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Login failed';
      dispatch({ type: 'AUTH_FAIL', payload: error });
      toast.error(error);
      return { success: false, error };
    }
  };

  // Verify email
  const verifyEmail = async (token) => {
    try {
      const res = await axios.post('/api/auth/verify-email', { token });
      
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: res.data.user, token: res.data.token }
      });
      
      toast.success('Email verified successfully!');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Email verification failed';
      toast.error(error);
      return { success: false, error };
    }
  };

  // Forgot password
  const forgotPassword = async (email) => {
    try {
      const res = await axios.post('/api/auth/forgot-password', { email });
      toast.success(res.data.message);
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Failed to send reset email';
      toast.error(error);
      return { success: false, error };
    }
  };

  // Reset password
  const resetPassword = async (token, newPassword) => {
    try {
      const res = await axios.post('/api/auth/reset-password', { token, newPassword });
      toast.success(res.data.message);
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Password reset failed';
      toast.error(error);
      return { success: false, error };
    }
  };

  // Resend verification email
  const resendVerification = async (email) => {
    try {
      const res = await axios.post('/api/auth/resend-verification', { email });
      toast.success(res.data.message);
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Failed to resend verification email';
      toast.error(error);
      return { success: false, error };
    }
  };

  // 2FA functions
  const send2FACode = async (email) => {
    try {
      const res = await axios.post('/api/auth/2fa/send-code', { email });
      toast.success(res.data.message);
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Failed to send 2FA code';
      toast.error(error);
      return { success: false, error };
    }
  };

  const verify2FA = async (email, code) => {
    try {
      const res = await axios.post('/api/auth/2fa/verify', { email, code });
      
      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user: res.data.user, token: res.data.token }
      });
      
      toast.success('Two-factor authentication successful!');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || '2FA verification failed';
      toast.error(error);
      return { success: false, error };
    }
  };

  // Logout
  const logout = () => {
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully');
  };

  // Update user profile
  const updateProfile = async (profileData) => {
    try {
      const res = await axios.put('/api/auth/profile', profileData);
      dispatch({ type: 'UPDATE_USER', payload: res.data });
      toast.success('Profile updated successfully');
      return { success: true };
    } catch (err) {
      const error = err.response?.data?.message || 'Profile update failed';
      toast.error(error);
      return { success: false, error };
    }
  };

  // Clear error
  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const value = {
    ...state,
    register,
    login,
    verifyEmail,
    forgotPassword,
    resetPassword,
    resendVerification,
    send2FACode,
    verify2FA,
    logout,
    updateProfile,
    clearError
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 