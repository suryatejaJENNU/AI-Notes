import React, { useState } from 'react';
import './LoginPage.css';
import api from '../services/api';

const LoginPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true); // toggle login/register
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(''); // ✅ success state

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      if (isLogin) {
        // 🔐 LOGIN
        const res = await api.post('/auth/login', {
          email: formData.email,
          password: formData.password
        });

        // res.data = { token, user }
        onLogin(res.data);
      } else {
        // 📝 REGISTER
        await api.post('/auth/register', {
          name: formData.name,
          email: formData.email,
          password: formData.password
        });

        // ✅ Registration success
        setIsLogin(true);
        setSuccess('Registration successful. Please login.');
        setError('');

        // Optional: clear password after register
        setFormData(prev => ({
          ...prev,
          password: ''
        }));
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Something went wrong. Please try again.'
      );
      setSuccess('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="logo">📝 AI Notes App</div>
          <h1>{isLogin ? 'Welcome Back!' : 'Create Account'}</h1>
          <p>
            {isLogin
              ? 'Sign in to access your notes'
              : 'Register to start creating notes'}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              className="form-input"
              required
            />
          )}

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={formData.email}
            onChange={handleChange}
            className="form-input"
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            className="form-input"
            required
          />

          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary"
          >
            {isLoading
              ? 'Please wait...'
              : isLogin
              ? '🔐 Login'
              : '📝 Register'}
          </button>

          <div className="divider">
            <span>or</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setSuccess('');
            }}
          >
            {isLogin
              ? 'Create a new account'
              : 'Already have an account? Login'}
          </button>
        </form>

        {/* ❌ Error Message (RED) */}
        {error && <div className="error-message">{error}</div>}

        {/* ✅ Success Message (GREEN) */}
        {success && <div className="success-message">{success}</div>}

        <div className="login-footer">
          <p>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
