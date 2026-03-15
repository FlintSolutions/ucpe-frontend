import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./component/Navbar";
import Hero from "./home/hero";
import Section2 from "./home/section2";
import Section3 from "./home/section3";
import Section4 from "./home/section4";
import Footer from "./home/Footer";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import PlaceholderPage from "./pages/dashboard/PlaceholderPage";
import Section5 from "./home/section5";
import Section6 from "./home/section6";

const MOBILE_BREAKPOINT = 768;
const BASE_WIDTH = 1440;

function ZoomLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTheme();
  const [zoom, setZoom] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflowX = "hidden";
    document.documentElement.style.overflowX = "hidden";
    document.body.style.maxWidth = "100vw";
    document.documentElement.style.maxWidth = "100vw";
    const update = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      setZoom(mobile ? 1 : window.innerWidth / BASE_WIDTH);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isMobile) { setScaledHeight(undefined); return; }
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom, isMobile]);

  return (
    <div style={{
      height: scaledHeight,
      backgroundColor: t.bg,
      transition: "background-color 0.3s ease",
      overflowY: "hidden",
      overflowX: "hidden",
      maxWidth: "100vw",
    }}>
      <div ref={innerRef} style={{
        width: isMobile ? "100%" : `${BASE_WIDTH}px`,
        zoom: isMobile ? 1 : zoom,
        transformOrigin: "top left",
        backgroundColor: t.bg,
        transition: "background-color 0.3s ease",
      }}>
        {children}
      </div>
    </div>
  );
}

// Redirect logged-in users away from /login
function LoginGuard() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <LoginPage />;
}

function HomePage() {
  const [introVisible, setIntroVisible] = useState(true);
  const [introFading, setIntroFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setIntroFading(true), 300);
    const removeTimer = setTimeout(() => setIntroVisible(false), 1000);
    return () => { clearTimeout(fadeTimer); clearTimeout(removeTimer); };
  }, []);

  return (
    <>
      {introVisible && (
        <div style={{
          position: "fixed", inset: 0, backgroundColor: "#000000",
          zIndex: 9999, opacity: introFading ? 0 : 1,
          transition: introFading ? "opacity 0.7s ease" : "none",
          pointerEvents: introFading ? "none" : "all",
        }} />
      )}
      <Navbar />
      <Hero />
      <Section2 />
      <Section3 />
      <Section4 />
      <Section5 />
      <Section6 />
      <Footer />
    </>
  );
}

function DashboardPage({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      {children}
      <Footer />
    </>
  );
}

function AppInner() {
  return (
    <Routes>
      {/* Public + zoomed routes */}
      <Route path="/" element={
        <ZoomLayout><HomePage /></ZoomLayout>
      } />
      <Route path="/login" element={
        <ZoomLayout><LoginGuard /></ZoomLayout>
      } />

      {/* Dashboard routes — zoomed, with Navbar + Footer */}
      <Route path="/dashboard/profile" element={
        <ZoomLayout><DashboardPage><ProfilePage /></DashboardPage></ZoomLayout>
      } />
      <Route path="/dashboard/devis" element={
        <ZoomLayout><DashboardPage><PlaceholderPage title="Mes demandes de devis" /></DashboardPage></ZoomLayout>
      } />
      <Route path="/dashboard/favoris" element={
        <ZoomLayout><DashboardPage><PlaceholderPage title="Mes favoris" /></DashboardPage></ZoomLayout>
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppInner />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;