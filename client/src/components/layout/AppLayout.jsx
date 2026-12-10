import { useLayoutEffect, useRef, useState } from "react";
import { LuLayoutDashboard, LuLogOut, LuTrophy, LuUsers } from "react-icons/lu";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { IconButton } from "../common/IconButton.jsx";

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [signingOut, setSigningOut] = useState(false);

  const dashboardRef = useRef(null);
  const roomsRef = useRef(null);
  const [sliderStyle, setSliderStyle] = useState({ width: 0, left: 0, visible: false });

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
      navigate("/login");
    } finally {
      setSigningOut(false);
    }
  }

  const isDashboardActive = pathname === "/";
  const isRoomsActive = pathname.startsWith("/rooms");

  useLayoutEffect(() => {
    const updateSlider = () => {
      const activeEl = isDashboardActive
        ? dashboardRef.current
        : isRoomsActive
          ? roomsRef.current
          : null;

      if (!activeEl) {
        setSliderStyle((prev) => ({ ...prev, visible: false }));
        return;
      }

      setSliderStyle({
        width: activeEl.offsetWidth,
        left: activeEl.offsetLeft,
        visible: true,
      });
    };

    updateSlider();
    window.addEventListener("resize", updateSlider);
    return () => window.removeEventListener("resize", updateSlider);
  }, [isDashboardActive, isRoomsActive, pathname]);

  return (
    <div className="min-h-screen bg-[var(--kraft)] text-[var(--ink)]">
      <header
        style={{ backgroundColor: "var(--leather)", borderBottom: "3px solid var(--ink)" }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link
              to="/"
              className="font-script text-[30px] leading-none font-bold tracking-wide text-[var(--hl)]"
            >
              Smart Learning Planner
            </Link>

            <nav className="nb-nav-track" aria-label="Main navigation">
              {sliderStyle.visible && (
                <span
                  aria-hidden="true"
                  className="nb-nav-slider"
                  style={{
                    width: `${sliderStyle.width}px`,
                    transform: `translateX(${sliderStyle.left}px)`,
                  }}
                />
              )}
              <Link
                ref={dashboardRef}
                to="/"
                className={`nb-nav-tab ${
                  isDashboardActive ? "nb-nav-tab-active" : "nb-nav-tab-inactive"
                }`}
              >
                <LuLayoutDashboard size={17} aria-hidden="true" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <Link
                ref={roomsRef}
                to="/rooms"
                className={`nb-nav-tab ${
                  isRoomsActive ? "nb-nav-tab-active" : "nb-nav-tab-inactive"
                }`}
              >
                <LuUsers size={17} aria-hidden="true" />
                <span className="hidden sm:inline">Study Rooms</span>
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden text-[13px] font-semibold text-[var(--tan)] sm:inline">
              {user?.name}
            </span>
            <span
              style={{ backgroundColor: "var(--hl)", color: "var(--ink)" }}
              className="nb-pill"
              aria-label={`${user?.xp ?? 0} experience points`}
            >
              <LuTrophy size={14} aria-hidden="true" />
              <span>{user?.xp ?? 0} XP</span>
            </span>
            <IconButton
              icon={LuLogOut}
              label="Sign out"
              variant="ghost"
              onClick={handleLogout}
              disabled={signingOut}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div key={pathname} className="nb-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
