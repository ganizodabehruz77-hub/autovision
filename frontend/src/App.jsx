import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import { Loader } from "./components/States.jsx";

const Home = lazy(() => import("./pages/Home.jsx"));
const Catalog = lazy(() => import("./pages/Catalog.jsx"));
const Configurator = lazy(() => import("./pages/Configurator.jsx"));
const ConfigCard = lazy(() => import("./pages/ConfigCard.jsx"));
const OrderPage = lazy(() => import("./pages/OrderPage.jsx"));
const Compare = lazy(() => import("./pages/Compare.jsx"));
const TestDrive = lazy(() => import("./pages/TestDrive.jsx"));
const NotFound = lazy(() => import("./pages/NotFound.jsx"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const fullscreen = pathname.startsWith("/drive") || pathname.startsWith("/configure");
  return (
    <div className={`app ${fullscreen ? "app--full" : ""}`}>
      <ScrollToTop />
      <Header />
      <main className="main">
        <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/configure/:slug" element={<Configurator />} />
            <Route path="/c/:code" element={<ConfigCard />} />
            <Route path="/order/:code" element={<OrderPage />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/drive" element={<TestDrive />} />
            <Route path="/drive/:slug" element={<TestDrive />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!fullscreen && <Footer />}
    </div>
  );
}
