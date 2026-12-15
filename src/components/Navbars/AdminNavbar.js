import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import classNames from "classnames";
import { axios } from "../../config/https";
import SocketService from "../../socket";
import {
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
  UncontrolledDropdown,
  Navbar,
  NavbarToggler,
} from "reactstrap";
import constants from "util/constans";
import { getUserInfo } from "util/localStorageInfo";
import routes from "routes.js";

const SECTION_BY_MODULE = {
  1: "Operación",
  2: "Administración",
  3: "Administración",
  5: "Plantillas",
  7: "Operación",
  8: "Integraciones",
  9: "Campañas",
  10: "Automatización",
  11: "Operación",
  12: "Plantillas",
  13: "Plantillas",
  14: "Integraciones",
  15: "Operación",
  16: "Operación",
  17: "Leads",
  18: "Leads",
  19: "Operación",
  21: "Operación",
  23: "Campañas",
  24: "Leads",
  25: "Automatización",
  26: "Eventos",
};

function readSessionUser() {
  try {
    const user = getUserInfo();
    if (!user) return { name: "Usuario", detail: "" };
    const name = user.name || user.email || "Usuario";
    const detail = user.companyName || user.company || user.businessName || user.email || "";
    return { name, detail: detail === name ? "" : detail };
  } catch (error) {
    return { name: "Usuario", detail: "" };
  }
}

function userModules() {
  try {
    const user = getUserInfo();
    return user?.modules
      ? String(user.modules).replace(/\s+/g, "").split(",").filter(Boolean)
      : [];
  } catch (error) {
    return [];
  }
}

const MIN_SEARCH = 3;

function screenResults(query) {
  const needle = query.trim().toLocaleLowerCase();
  if (needle.length < MIN_SEARCH) return [];
  const modules = userModules();
  return routes
    .filter((route) => route.layout && route.path && route.name && !route.invisible && !route.redirect && route.type !== "separator")
    .filter((route) => !route.idText || modules.includes(String(route.idText)))
    .filter((route) => String(route.name).toLocaleLowerCase().includes(needle))
    .slice(0, 5)
    .map((route) => ({
      type: "screen",
      id: `${route.layout}${route.path}`,
      title: route.name,
      subtitle: "Pantalla",
      path: `${route.layout}${route.path}`,
    }));
}

function formatNoticeDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function currentRoute(pathname) {
  return routes
    .filter((route) => route.layout && route.path && pathname.indexOf(route.layout + route.path) !== -1)
    .sort((left, right) => (right.layout + right.path).length - (left.layout + left.path).length)[0];
}

function AdminNavbar(props) {
  const navigate = useNavigate();
  const location = useLocation();
  const sessionUser = readSessionUser();

  const [notifications, setNotifications] = React.useState([]);
  const [socketOnline, setSocketOnline] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState("");
  const [searchResults, setSearchResults] = React.useState([]);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const modules = userModules();

  const activeRoute = currentRoute(location.pathname);
  const sectionName = SECTION_BY_MODULE[Number(activeRoute?.idText)] || "Operación";
  const pageName = activeRoute?.name || props.brandText;

  const loadNotifications = React.useCallback(() => {
    return axios.get(`${constants.apiurl}/api/notifications`).then((result) => {
      const rows = Array.isArray(result?.data) ? result.data : [];
      setNotifications(rows);
      return rows;
    }).catch(() => {
      setNotifications([]);
      return [];
    });
  }, []);

  const notificationrefresh = React.useCallback(() => {
    loadNotifications();
  }, [loadNotifications]);

  React.useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  React.useEffect(() => {
    const socket = new SocketService();
    const liveSocket = socket.getSocket();
    const markOnline = () => setSocketOnline(true);
    const markOffline = () => setSocketOnline(false);

    liveSocket.on("connect", markOnline);
    liveSocket.on("disconnect", markOffline);
    liveSocket.on("notificationrefresh", notificationrefresh);
    if (liveSocket.connected) markOnline();

    return function cleanup() {
      liveSocket.off("connect", markOnline);
      liveSocket.off("disconnect", markOffline);
      socket.disconnect();
    };
  }, [notificationrefresh]);

  React.useEffect(() => {
    const query = searchValue.trim();
    if (query.length < MIN_SEARCH) {
      setSearchResults([]);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      const screens = screenResults(query);
      axios.get(`${constants.apiurl}/api/search`, { params: { q: query } })
        .then((result) => {
          if (cancelled) return;
          const records = Array.isArray(result?.data?.results) ? result.data.results : [];
          setSearchResults([...screens, ...records]);
          setSearchOpen(true);
        })
        .catch(() => {
          if (cancelled) return;
          setSearchResults(screens);
          setSearchOpen(true);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchValue]);

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  function notificationsOnclick() {
    loadNotifications();
  }

  function keepInboxOpen(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function openOwnProfile() {
    const user = getUserInfo();
    if (!user?.iduser) return;
    localStorage.setItem("currentUserID", user.iduser);
    navigate("/admin/user", { state: { profileUserId: user.iduser } });
  }

  function openCompanySettings() {
    const user = getUserInfo();
    if (!user?.idCompany) return;
    localStorage.setItem("currentCompanyID", user.idCompany);
    navigate("/admin/company");
  }

  function openSearchResult(item) {
    setSearchOpen(false);
    setSearchValue("");
    if (item.type === "screen") {
      navigate(item.path);
      return;
    }
    if (item.type === "campaign") {
      localStorage.setItem("currentScatterListID", item.id);
      navigate("/admin/list");
      return;
    }
    if (item.type === "template") {
      localStorage.setItem("currentWsTemplateID", item.id);
      navigate("/admin/wstemplate");
      return;
    }
    if (item.type === "lead") {
      localStorage.setItem("currentleadID", item.id);
      localStorage.setItem("currentleadName", item.title || "");
      navigate("/admin/leadviewer");
      return;
    }
    if (item.type === "company") {
      localStorage.setItem("currentCompanyID", item.id);
      navigate("/admin/company");
      return;
    }
    if (item.type === "user") {
      localStorage.setItem("currentUserID", item.id);
      navigate("/admin/user");
    }
  }

  function deleteNotification(id) {
    axios.delete(`${constants.apiurl}/api/notification/${id}`).then(() => {
      setNotifications((current) => current.filter((item) => item.idnotification !== id));
    });
  }

  function deleteNotifications() {
    axios.delete(`${constants.apiurl}/api/notification`).then(() => {
      setNotifications([]);
    });
  }

  return (
    <>
      <Navbar className="wantrack-topbar">
        <div className="wantrack-topbar__left">
          <NavbarToggler className="wantrack-topbar__menu" onClick={props.toggleSidebar}>
            <span className="navbar-toggler-bar bar1" />
            <span className="navbar-toggler-bar bar2" />
            <span className="navbar-toggler-bar bar3" />
          </NavbarToggler>
          <div className="wantrack-topbar__brand">
            <img className="wantrack-topbar__logo" alt="" src={require("assets/img/Logo.png")} />
            <span className="wantrack-topbar__wordmark">
              <strong>Wantrack</strong>
              <small>Operación de WhatsApp</small>
            </span>
          </div>
          <span className="wantrack-topbar__divider" aria-hidden="true" />
          <div className="wantrack-topbar__crumb" aria-label="Ruta actual" title={`${sectionName} / ${pageName}`}>
            <span className="wantrack-topbar__crumb-section">{sectionName}</span>
            <span className="wantrack-topbar__crumb-sep" aria-hidden="true">/</span>
            <span className="wantrack-topbar__crumb-current">{pageName}</span>
          </div>
        </div>

        <form className="wantrack-topbar__search" onSubmit={(event) => event.preventDefault()}>
          <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z" />
          </svg>
          <input
            type="search"
            value={searchValue}
            placeholder="Buscar campañas, plantillas o pantallas"
            aria-label="Buscar"
            onChange={(event) => setSearchValue(event.target.value)}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setSearchOpen(false)}
          />
          {searchOpen && searchValue.trim().length >= MIN_SEARCH ? (
            <div className="wantrack-topbar__results" role="listbox">
              {searchResults.length === 0 ? (
                <p className="wantrack-topbar__empty">Sin resultados</p>
              ) : searchResults.map((item) => (
                <button
                  type="button"
                  key={`${item.type}-${item.id}`}
                  className="wantrack-topbar__result"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => openSearchResult(item)}
                >
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </button>
              ))}
            </div>
          ) : null}
        </form>

        <div className="wantrack-topbar__right">
          <div className={classNames("wantrack-topbar__status", { "is-on": socketOnline })} title="Conexión en vivo para avisos">
            <span className="wantrack-topbar__status-dot" />
            <span className="wantrack-topbar__status-label">{socketOnline ? "En línea" : "Sin conexión"}</span>
          </div>

          <UncontrolledDropdown>
            <DropdownToggle className="wantrack-topbar__icon" caret={false} color="link" nav onClick={notificationsOnclick}>
              {notifications.length > 0 ? <div className="notification" /> : null}
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </DropdownToggle>
            <DropdownMenu className="dropdown-navbar wantrack-topbar__inbox" right tag="div">
              <div className="wantrack-topbar__inbox-bar">
                <span>Notificaciones</span>
                {notifications.length > 0 ? (
                  <button type="button" onMouseDown={keepInboxOpen} onClick={deleteNotifications}>
                    Eliminar todas
                  </button>
                ) : null}
              </div>
              <div className="wantrack-topbar__inbox-scroll">
                {notifications.length === 0 ? (
                  <p className="wantrack-topbar__notice">No hay notificaciones</p>
                ) : notifications.map((notification, index) => (
                  <div key={notification.idnotification || notification.id || `${notification.text}-${index}`} className="wantrack-topbar__inbox-item">
                    <div>
                      <p>{notification.text}</p>
                      <small>
                        {[formatNoticeDate(notification.creationdate), notification.companyName].filter(Boolean).join(" · ")}
                      </small>
                    </div>
                    <button
                      type="button"
                      aria-label="Eliminar notificación"
                      onMouseDown={keepInboxOpen}
                      onClick={() => deleteNotification(notification.idnotification)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </DropdownMenu>
          </UncontrolledDropdown>

          <UncontrolledDropdown>
            <DropdownToggle className="wantrack-topbar__profile" caret={false} color="link" nav onClick={(event) => event.preventDefault()}>
              <img alt="" src={require("assets/img/anime3.png")} />
              <span className="wantrack-topbar__profile-text">
                <strong>{sessionUser.name}</strong>
                {sessionUser.detail ? <small>{sessionUser.detail}</small> : null}
              </span>
            </DropdownToggle>
            <DropdownMenu className="dropdown-navbar" right tag="ul">
              <DropdownItem tag="li" className="nav-item" onClick={openOwnProfile}>Perfil</DropdownItem>
              {modules.includes("2") ? (
                <DropdownItem tag="li" className="nav-item" onClick={openCompanySettings}>Configuraciones</DropdownItem>
              ) : null}
              <DropdownItem divider tag="li" />
              <DropdownItem tag="li" className="nav-item" onClick={logout}>Cerrar sesion</DropdownItem>
            </DropdownMenu>
          </UncontrolledDropdown>
        </div>
      </Navbar>
    </>
  );
}

export default AdminNavbar;
