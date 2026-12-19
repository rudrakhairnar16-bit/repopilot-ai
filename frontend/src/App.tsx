import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { MotionConfig, AnimatePresence } from "motion/react";
import { RepoPilotProvider } from "./context/RepoPilotContext";
import { Layout } from "./components/Layout";
import Overview from "./pages/Overview";
import Analyze from "./pages/Analyze";
import Impact from "./pages/Impact";
import Risk from "./pages/Risk";
import Tests from "./pages/Tests";
import Reports from "./pages/Reports";

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route index element={<Overview />} />
        <Route path="/overview" element={<Overview />} />
        <Route path="/analyze" element={<Analyze />} />
        <Route path="/impact" element={<Impact />} />
        <Route path="/risk" element={<Risk />} />
        <Route path="/tests" element={<Tests />} />
        <Route path="/reports" element={<Reports />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <RepoPilotProvider>
        <BrowserRouter>
          <Layout>
            <AnimatedRoutes />
          </Layout>
        </BrowserRouter>
      </RepoPilotProvider>
    </MotionConfig>
  );
}
