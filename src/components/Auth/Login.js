import React, { useCallback, useState, useRef } from 'react';
import NotificationAlert from "react-notification-alert";
import { axios } from '../../config/https';
import { encode } from '../../util/base64';
import constants from '../../util/constans';
import {
  useNavigate
} from "react-router-dom";
import "./login.scss";

let _user = {};

function Login() {
  const notificationAlertRef = useRef(null);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const onHandleChange = (e) => {
    const { name, value } = e.target;
    _user = {
      ..._user,
      [name]: value
    };
    setFormData(_user);
  };

  const disabledLoginButton = submitting || !formData.email || !formData.password;

  const login = useCallback(() => {
    if (!_user.email || !_user.password) return;
    setSubmitting(true);
    axios.post(`${constants.apiurl}/api/login`, _user).then(async (result) => {
      if (result && result.data) {
        localStorage.setItem(constants.token, result.data);
        const userinfo = await axios.get(`${constants.apiurl}/api/users/getByEmail/${encodeURIComponent(_user.email)}`);
        localStorage.setItem(constants.userinfo, encode(JSON.stringify(userinfo.data)));
        navigate('/admin');
      }
    }).catch(() => {
      sendNotification('No se pudo autenticar al usuario, Usuario o Contraseña Incorrectos', 'danger');
    }).finally(() => {
      setSubmitting(false);
    });
  }, [navigate]);

  async function sendNotification(message, type = 'success') {
    const options = {
      place: 'tr',
      message: (
        <div>
          <div>
            {message}
          </div>
        </div>
      ),
      type: type,
      icon: "tim-icons icon-bell-55",
      autoDismiss: 7,
    };
    notificationAlertRef.current.notificationAlert(options);
  }

  return (
    <div className="login-screen">
      <NotificationAlert ref={notificationAlertRef} />
      <div className="login-screen__bg" aria-hidden="true">
        <svg className="login-screen__routes" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="loginNet1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="loginNet2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#10b981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#253085" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="loginPulseGreen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
              <stop offset="50%" stopColor="#34d399" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="loginPulseBlue" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M-120 220 C 320 80, 560 440, 960 260 C 1220 140, 1380 280, 1580 200" stroke="url(#loginNet1)" strokeWidth="1.5" />
          <path d="M-100 460 C 280 620, 620 280, 1020 480 C 1260 600, 1400 420, 1560 460" stroke="url(#loginNet2)" strokeWidth="1.5" />
          <path d="M-80 720 C 360 560, 740 820, 1140 640 C 1340 550, 1450 660, 1560 620" stroke="url(#loginNet1)" strokeWidth="1.5" />
          <path d="M210 -60 C 360 280, 160 620, 390 960" stroke="url(#loginNet2)" strokeWidth="1" />
          <path d="M1210 -60 C 1060 300, 1290 580, 1080 960" stroke="url(#loginNet1)" strokeWidth="1" />
          <path className="login-signal-1" d="M-120 220 C 320 80, 560 440, 960 260 C 1220 140, 1380 280, 1580 200" stroke="url(#loginPulseBlue)" strokeWidth="2" strokeLinecap="round" />
          <path className="login-signal-2" d="M-100 460 C 280 620, 620 280, 1020 480 C 1260 600, 1400 420, 1560 460" stroke="url(#loginPulseGreen)" strokeWidth="2" strokeLinecap="round" />
          <path className="login-signal-3" d="M-80 720 C 360 560, 740 820, 1140 640 C 1340 550, 1450 660, 1560 620" stroke="url(#loginPulseBlue)" strokeWidth="1.8" strokeLinecap="round" />
          <circle className="login-node" cx="320" cy="186" r="8" fill="#3b82f6" fillOpacity="0.14" />
          <circle cx="320" cy="186" r="3.5" fill="#60a5fa" fillOpacity="0.8" />
          <circle className="login-node" cx="960" cy="260" r="9" fill="#10b981" fillOpacity="0.16" />
          <circle cx="960" cy="260" r="4" fill="#34d399" fillOpacity="0.85" />
          <circle className="login-node" cx="1020" cy="480" r="8" fill="#10b981" fillOpacity="0.14" />
          <circle cx="1020" cy="480" r="3.5" fill="#34d399" fillOpacity="0.75" />
          <circle className="login-node" cx="360" cy="645" r="8" fill="#3b82f6" fillOpacity="0.14" />
          <circle cx="360" cy="645" r="3.5" fill="#60a5fa" fillOpacity="0.75" />
          <circle cx="1140" cy="640" r="7" fill="#3b82f6" fillOpacity="0.14" />
          <circle cx="1140" cy="640" r="3" fill="#60a5fa" fillOpacity="0.65" />
        </svg>
        <div className="login-orb login-orb--blue" />
        <div className="login-orb login-orb--green" />
      </div>

      <header className="login-topbar">
        <a className="login-back" href="https://wantrack.co/" target="_blank" rel="noopener noreferrer">
          <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Volver a wantrack.co
        </a>
      </header>

      <main className="login-main">
        <section className="login-card">
          <div className="login-card__shine" />
          <div className="login-card__brand">
            <div className="login-card__logo-wrap">
              <div className="login-card__logo-glow" />
              <img className="login-card__logo" alt="WANTRACK" src={require("assets/img/Logo.png")} />
            </div>
            <p className="login-card__tagline">Tu operación de WhatsApp, en un solo lugar.</p>
          </div>

          <div className="login-field">
            <label className="login-field__label" htmlFor="login-email">Email</label>
            <div className="login-field__control">
              <span className="login-field__icon" aria-hidden="true">
                <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </span>
              <input
                id="login-email"
                className="login-field__input"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email || ''}
                onChange={onHandleChange}
                placeholder="nombre@empresa.com"
              />
            </div>
          </div>

          <div className="login-field">
            <label className="login-field__label" htmlFor="login-password">Contraseña</label>
            <div className="login-field__control">
              <span className="login-field__icon" aria-hidden="true">
                <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
              </span>
              <input
                id="login-password"
                className="login-field__input login-field__input--password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={formData.password || ''}
                onChange={onHandleChange}
                placeholder="••••••••••••"
              />
              <button
                type="button"
                className="login-field__toggle"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? (
                  <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div className="login-card__options">
            <label className="login-card__remember" htmlFor="login-remember">
              <input id="login-remember" type="checkbox" />
              Recuérdame
            </label>
          </div>

          <button type="button" className="login-card__submit" disabled={disabledLoginButton} onClick={login}>
            {submitting ? (
              <>
                <span className="login-card__spinner" aria-hidden="true" />
                Autenticando...
              </>
            ) : (
              <>
                Iniciar sesión
                <svg fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </>
            )}
          </button>
        </section>
      </main>

      <footer className="login-footer">
        <div className="login-status">
          <span className="login-status__dot" />
          Todos los sistemas operativos
        </div>
        <span>© 2024 Wantrack · Todos los derechos reservados</span>
      </footer>
    </div>
  );
}

export default Login;
