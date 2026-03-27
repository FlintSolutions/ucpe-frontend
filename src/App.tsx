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

function CatalogueLayout() {
  return (
    <>
      <ZoomLayout><Navbar /></ZoomLayout>
      <div style={{ paddingTop: "56px" }}><CataloguePage /></div>
      <ZoomLayout><Footer /></ZoomLayout>
    </>
  );
}

function ProductDetailLayout() {
  return (
    <>
      <ZoomLayout><Navbar /></ZoomLayout>
      <div style={{ paddingTop: "56px" }}><ProductDetailPage /></div>
      <ZoomLayout><Footer /></ZoomLayout>
    </>
  );
}

function CartLayout() {
  return (
    <>
      <ZoomLayout><Navbar /></ZoomLayout>
      <div style={{ paddingTop: "56px" }}><CartPage /></div>
      <ZoomLayout><Footer /></ZoomLayout>
    </>
  );
}

function InspirationLayout() {
  return (
    <ZoomLayout>
      <Navbar />
      <div style={{ paddingTop: "56px" }}><InspirationPage /></div>
      <Footer />
    </ZoomLayout>
  );
}

function ContactLayout() {
  return (
    <ZoomLayout>
      <Navbar />
      <div style={{ paddingTop: "56px" }}><ContactPage /></div>
      <Footer />
    </ZoomLayout>
  );
}

function BlogLayout() {
  return (
    <ZoomLayout>
      <Navbar />
      <div style={{ paddingTop: "56px" }}><BlogPage /></div>
      <Footer />
    </ZoomLayout>
  );
}

function BlogPostLayout() {
  return (
    <ZoomLayout>
      <Navbar />
      <div style={{ paddingTop: "56px" }}><BlogPostPage /></div>
      <Footer />
    </ZoomLayout>
  );
}

function ClientGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin" || user.role === "employee") return <Navigate to="/" replace />;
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
            <Route path="/" element={<AdminLayout />}>
              <Route index element={
                user?.role === "employee"
                  ? <EmployeeIndexRedirect />
                  : <OverviewPage />
              } />
              {canAccessPage(user, "users")       && <Route path="users"       element={<UsersPage />} />}
              {canAccessPage(user, "products")    && <Route path="products"     element={<ProductsPage />} />}
              {canAccessPage(user, "categories")  && <Route path="categories"   element={<CategoriesPage />} />}
              {canAccessPage(user, "variants")    && <Route path="variants"     element={<VariantsPage />} />}
              {canAccessPage(user, "devis")       && <Route path="devis"        element={<DevisAdminPage />} />}
              {canAccessPage(user, "inspiration") && <Route path="inspiration"  element={<InspirationAdminPage />} />}
              {canAccessPage(user, "contact")     && <Route path="contact"      element={<ContactAdminPage />} />}
              {canAccessPage(user, "blog")        && <Route path="blog"         element={<BlogAdminPage />} />}
              {canAccessPage(user, "coupons")     && <Route path="coupons"      element={<CodePromoAdminPage />} />}
              {user?.role === "admin"             && <Route path="team"         element={<TeamPage />} />}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/" element={<ZoomLayout><HomePage /></ZoomLayout>} />
            <Route path="/products" element={<CatalogueLayout />} />
            <Route path="/produit/:slug" element={<ProductDetailLayout />} />
            <Route path="/cart" element={<CartLayout />} />
            <Route path="/catalogue/:slug" element={<CatalogueRedirect />} />
            <Route path="/inspiration" element={<InspirationLayout />} />
            <Route path="/contact" element={<ContactLayout />} />
            <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
            <Route path="/blog" element={<BlogLayout />} />
            <Route path="/blog/:slug" element={<BlogPostLayout />} />
            <Route path="/dashboard/profile" element={
              <ClientGuard><ZoomLayout><DashboardPage><ProfilePage /></DashboardPage></ZoomLayout></ClientGuard>
            } />
            <Route path="/dashboard/devis" element={
              <ClientGuard><ZoomLayout><DashboardPage><DevisPage /></DashboardPage></ZoomLayout></ClientGuard>
            } />
            <Route path="/dashboard/favoris" element={
              <ClientGuard><ZoomLayout><DashboardPage><FavorisPage /></DashboardPage></ZoomLayout></ClientGuard>
            } />
            <Route path="/login" element={<ZoomLayout><LoginGuard /></ZoomLayout>} />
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