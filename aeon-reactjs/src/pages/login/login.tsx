/* eslint-disable @typescript-eslint/no-explicit-any */
import { useNavigate } from 'react-router-dom';
import { useFormik } from 'formik';
/* Components */
import { Button } from 'primereact/button';
import GoogleLogoSvg from '../../assets/svg/google-logo.svg?react';
import { TextInputAtom } from '../../components/atoms/text-input/TextInputAtom';
import { PasswordInputAtom } from '../../components/atoms/password-input/PasswordInputAtom';
import { validationSchema } from './login.validation';
import { handleForgotPassword, handleLogin } from './login.service';

import './login.scss';

export const Login = () => {
  const navigate = useNavigate();

  const formik = useFormik({
    initialValues: {
      username: '',
      password: '',
    },
    validationSchema: validationSchema,
    onSubmit: (values, { setSubmitting }) => {
      handleLogin(values.username, values.password, navigate);
      setSubmitting(false);
    },
  });

  // Helper to safely get error string
  const getError = (field: 'username' | 'password') => {
    return formik.touched[field] && formik.errors[field] ? formik.errors[field] : undefined;
  };

  return (
    <div className="login-form">
      <div className="auth-page-title-container">{/* Titles can go here */}</div>

      <div className="auth-page-form-container">
        <div className="form-group">
          <TextInputAtom
            id="username"
            label="Username"
            placeholder="Enter your username"
            value={formik.values.username}
            onChange={formik.handleChange}
            error={getError('username')}
          />
        </div>

        <div className="form-group">
          <PasswordInputAtom
            id="password"
            label="Password"
            placeholder="Enter your password"
            value={formik.values.password}
            onChange={formik.handleChange}
            error={getError('password')}
          />
        </div>
      </div>

      <div className="auth-page-primary-button-container">
        <Button id="login" label="Login" type="submit" onClick={() => formik.handleSubmit()} disabled={formik.isSubmitting} />
      </div>

      <div className="auth-page-google-button-container">
        <Button
          icon={<GoogleLogoSvg className="google-svg-icon" />}
          className="p-button-secondary p-button-google"
          type="button"
          onClick={() => console.log('Google login initiated')}
        />
      </div>
    </div>
  );
};
