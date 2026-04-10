/* eslint-disable prettier/prettier */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { handleLogin } from './login.service';
import './login.scss';

// --- Validation schemas ---
const loginSchema = Yup.object({
  username: Yup.string().required('Username is required'),
  password: Yup.string().required('Password is required'),
});

// --- Shared Field Component ---
const Field: React.FC<any> = ({ id, label, type = 'text', placeholder, value, onChange, onBlur, error, autoComplete }) => {
  const [showPwd, setShowPwd] = useState(false);
  const isPwd = type === 'password';
  const inputType = isPwd ? (showPwd ? 'text' : 'password') : type;

  return (
    <div className={`lf-field ${error ? 'lf-field--error' : ''}`}>
      <label className="lf-field__label" htmlFor={id}>{label}</label>
      <div className="lf-field__wrap">
        <input
          id={id}
          name={id}
          type={inputType}
          className="lf-field__input"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          aria-invalid={error ? true : false}
        />
        {isPwd && (
          <button type="button" className="lf-field__eye" onClick={() => setShowPwd(!showPwd)} tabIndex={-1}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {showPwd ? <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /> : <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />}
              {showPwd && <line x1="1" y1="1" x2="23" y2="23" />}
              {!showPwd && <circle cx="12" cy="12" r="3" />}
            </svg>
          </button>
        )}
      </div>
      {error && <p className="lf-field__error">{error}</p>}
    </div>
  );
};

// --- Main Login Page ---
export const Login = () => {
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: { username: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (v) => {
      try {
        await handleLogin(v.username, v.password, navigate);
      } catch (err) {
        console.error("Login failed", err);
      }
    },
  });

  return (
    <div className="lp-shell">
      <div className="lp-panel">
        <form className="lf-form" onSubmit={formik.handleSubmit} noValidate>
          <div className="lf-form__head">
            <h2 className="lf-form__title">Welcome back</h2>
            <p className="lf-form__sub">Sign in to your Aeon account</p>
          </div>

          <div className="lf-form__fields">
            <Field
              id="username"
              label="Username"
              placeholder="Enter username"
              value={formik.values.username}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.username && formik.errors.username}
              autoComplete="username"
            />
            <Field
              id="password"
              label="Password"
              type="password"
              placeholder="Enter password"
              value={formik.values.password}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.password && formik.errors.password}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="lf-btn lf-btn--primary"
            disabled={formik.isSubmitting}
          >
            {formik.isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};