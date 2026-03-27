/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { AuthProvider, useAuth, canAccessPage } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Navbar from "./component/Navbar";
import Hero from "./home/hero";
import Section2 from "./home/section2";
import Section3 from "./home/section3";
import Section4 from "./home/section4";
import Footer from "./home/Footer";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/dashboard/ProfilePage";
import FavorisPage from "./pages/dashboard/FavorisPage";
import Section5 from "./home/section5";
import Section6 from "./home/section6";
import AdminLayout from "./pages/AdminDashboard/Adminlayout";
import OverviewPage from "./pages/AdminDashboard/pages/OverviewPage";
import UsersPage from "./pages/AdminDashboard/pages/UsersPage";
import CategoriesPage from "./pages/AdminDashboard/pages/Categoriespage";
import ProductsPage from "./pages/AdminDashboard/pages/Productspage";
import VariantsPage from "./pages/AdminDashboard/pages/Variantspage";
import CataloguePage from "./pages/Products/ProductsPage";
import ProductDetailPage from "./pages/Products/Productdetailpage";
import CartPage from "./pages/Cart/CartPage";
import DevisPage from "./pages/dashboard/Devispage";
import DevisAdminPage from "./pages/AdminDashboard/pages/DevisAdminpage";
import ScrollToTop from "./ScrollToTop";
import InspirationPage from "./pages/inspiration/inspirationpage";
import InspirationAdminPage from "./pages/AdminDashboard/pages/Inspirationadminpage";
import ContactPage from "./contact/ContactPage";
import ContactAdminPage from "./pages/AdminDashboard/pages/ContactAdminPage";
import MentionsLegalesPage from "./fotterpages/MentionsLegalesPage";
import BlogAdminPage from "./pages/AdminDashboard/pages/BlogAdminPage";
import BlogPage from "./blog/BlogPage";
import BlogPostPage from "./blog/BlogPostPage";
import CodePromoAdminPage from "./pages/AdminDashboard/pages/CodePromoAdminPage";
import TeamPage from "./pages/AdminDashboard/pages/TeamAdminPage";
import { type NavKey } from "./pages/AdminDashboard/Adminlayout";
import DevisNotifEmailsPage from "./pages/AdminDashboard/pages/NotificationEmailsAdminPage";

const MOBILE_BREAKPOINT = 768;
const BASE_WIDTH = 1440;

// Loading overlay component with fadeout animation
function LoadingOverlay({ isLoading, onFadeOutComplete }: { isLoading: boolean; onFadeOutComplete?: () => void }) {
  const { t } = useTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const fadeOutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isLoading) {
      // Show immediately without fade in
      setIsVisible(true);
      setShouldRender(true);
      if (fadeOutRef.current) {
        clearTimeout(fadeOutRef.current);
        fadeOutRef.current = null;
      }
    } else {
      // Start fade out
      setIsVisible(false);
      // Remove from DOM after fadeout animation completes (300ms)
      const timeout = setTimeout(() => {
        setShouldRender(false);
        onFadeOutComplete?.();
      }, 300);
      fadeOutRef.current = timeout;
    }

    return () => {
      if (fadeOutRef.current) {
        clearTimeout(fadeOutRef.current);
        fadeOutRef.current = null;
      }
    };
  }, [isLoading, onFadeOutComplete]);

  if (!shouldRender) return null;

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: t.bg,
      zIndex: 9999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      transition: "opacity 0.3s ease-in-out",
      opacity: isVisible ? 1 : 0,
      pointerEvents: isLoading ? "all" : "none",
    }}>
      <div style={{
        width: "40px",
        height: "40px",
        border: `3px solid ${t.line}`,
        borderTopColor: t.text,
        borderRadius: "50%",
        animation: "spin 0.8s linear infinite",
      }} />
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function ZoomLayout({ children, showLoading = true }: { children: React.ReactNode; showLoading?: boolean }) {
  const { t } = useTheme();
  const location = useLocation();
  const [zoom, setZoom] = useState(1);
  const [isMobile, setIsMobile] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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
    // Show loading when route changes
    if (showLoading) {
      setIsLoading(true);
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, showLoading]);

  useEffect(() => {
    if (isMobile) { setScaledHeight(undefined); return; }
    const el = innerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScaledHeight(el.scrollHeight * zoom));
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom, isMobile]);

  return (
    <>
      <LoadingOverlay isLoading={isLoading} />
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
    </>
  );
}

// Wrapper that applies ZoomLayout only to Navbar and Footer, not to content
function ZoomNavFooterWrapper({ children, showLoading = true }: { children: React.ReactNode; showLoading?: boolean }) {
  const { t } = useTheme();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (showLoading) {
      setIsLoading(true);
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, showLoading]);

  return (
    <>
      <LoadingOverlay isLoading={isLoading} />
      <div style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: t.bg,
      }}>
        <ZoomLayout showLoading={false}>
          <Navbar />
        </ZoomLayout>
        <main style={{
          flex: 1,
          paddingTop: "56px", // Navbar height
        }}>
          {children}
        </main>
        <ZoomLayout showLoading={false}>
          <Footer />
        </ZoomLayout>
      </div>
    </>
  );
}

// Page wrapper with fixed navbar and footer (full ZoomLayout)
function PageWrapper({ children }: { children: React.ReactNode }) {
  const { t } = useTheme();

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      backgroundColor: t.bg,
    }}>
      <Navbar />
      <main style={{
        flex: 1,
        paddingTop: "56px", // Navbar height
      }}>
        {children}
      </main>
      <Footer />
    </div>
  );
}

function LoginGuard() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (user && (user.role === "admin" || user.role === "employee")) {
    return <Navigate to="/" replace />;
  }
  if (user && user.role === "client") {
    const nextPath = new URLSearchParams(location.search).get("next") ?? "/";
    return <Navigate to={nextPath} replace />;
  }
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
      <Hero />
      <Section2 />
      <Section3 />
      <Section4 />
      <Section5 />
      <Section6 />
    </>
  );
}

function DashboardPage({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function CatalogueRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/products?cat=${slug}`} replace />;
}

function EmployeeIndexRedirect() {
  const { user } = useAuth();
  const ORDER: NavKey[] = ["overview", "users", "products", "categories", "variants", "coupons", "devis", "contact", "inspiration", "blog"];
  const first = ORDER.find(k => canAccessPage(user, k));
  if (!first || first === "overview") return <OverviewPage />;
  return <Navigate to={`/${first}`} replace />;
}

function AppInner() {
  const { user, loading } = useAuth();
  const { t } = useTheme();
  if (loading) return null;

  const isAdminOrEmployee = user?.role === "admin" || user?.role === "employee";

  return (
    <div style={{ background: t.bg }}>
      <ScrollToTop />
      <Routes>

        {isAdminOrEmployee ? (
          <>
            {/* Admin routes WITHOUT ZoomLayout */}
            <Route path="/" element={<AdminLayout />}>
              <Route index element={
                user?.role === "employee"
                  ? <EmployeeIndexRedirect />
                  : <OverviewPage />
              } />
              {canAccessPage(user, "users") && <Route path="users" element={<UsersPage />} />}
              {canAccessPage(user, "products") && <Route path="products" element={<ProductsPage />} />}
              {canAccessPage(user, "categories") && <Route path="categories" element={<CategoriesPage />} />}
              {canAccessPage(user, "variants") && <Route path="variants" element={<VariantsPage />} />}
              {canAccessPage(user, "devis") && <Route path="devis" element={<DevisAdminPage />} />}
              {canAccessPage(user, "inspiration") && <Route path="inspiration" element={<InspirationAdminPage />} />}
              {canAccessPage(user, "contact") && <Route path="contact" element={<ContactAdminPage />} />}
              {canAccessPage(user, "blog") && <Route path="blog" element={<BlogAdminPage />} />}
              {canAccessPage(user, "coupons") && <Route path="coupons" element={<CodePromoAdminPage />} />}
              {user?.role === "admin" && <Route path="team" element={<TeamPage />} />}
              {user?.role === "admin" && <Route path="emails" element={<DevisNotifEmailsPage />} />}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            {/* Pages WITH full ZoomLayout (content + navbar + footer) */}
            <Route path="/" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <HomePage />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/catalogue/:slug" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <CatalogueRedirect />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/inspiration" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <InspirationPage />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/contact" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <ContactPage />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/mentions-legales" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <MentionsLegalesPage />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/blog" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <BlogPage />
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/blog/:slug" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <BlogPostPage />
                </PageWrapper>
              </ZoomLayout>
            } />

            {/* Dashboard routes WITH full ZoomLayout */}
            <Route path="/dashboard/profile" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <DashboardPage>
                    <ProfilePage />
                  </DashboardPage>
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/dashboard/devis" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <DashboardPage>
                    <DevisPage />
                  </DashboardPage>
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/dashboard/favoris" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <DashboardPage>
                    <FavorisPage />
                  </DashboardPage>
                </PageWrapper>
              </ZoomLayout>
            } />

            <Route path="/login" element={
              <ZoomLayout showLoading={true}>
                <PageWrapper>
                  <LoginGuard />
                </PageWrapper>
              </ZoomLayout>
            } />

            {/* Pages with ZoomLayout ONLY on Navbar and Footer (content without scaling) */}
            <Route path="/products" element={
              <ZoomNavFooterWrapper showLoading={true}>
                <CataloguePage />
              </ZoomNavFooterWrapper>
            } />

            <Route path="/produit/:slug" element={
              <ZoomNavFooterWrapper showLoading={true}>
                <ProductDetailPage />
              </ZoomNavFooterWrapper>
            } />

            <Route path="/cart" element={
              <ZoomNavFooterWrapper showLoading={true}>
                <CartPage />
              </ZoomNavFooterWrapper>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}

      </Routes>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <AppInner />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;