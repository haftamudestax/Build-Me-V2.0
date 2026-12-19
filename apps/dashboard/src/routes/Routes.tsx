import {
  Navigate,
  Route,
  Routes as RouterRoutes,
  useParams,
} from "react-router-dom";

import { ProtectedRoute } from "../features/auth/components/ProtectedRoute";
import { RoleRoute } from "../features/auth/components/RoleRoute";
import { LoginForm } from "../features/auth/components/LoginForm";
import { RegisterForm } from "../features/auth/components/RegisterForm";
import { ForgotPasswordForm } from "../features/auth/components/ForgotPasswordForm";
import { ResetPasswordForm } from "../features/auth/components/ResetPasswordForm";

import DashboardLayout from "../layouts/DashboardLayout/DashboardLayout";
import PublicLayout from "../layouts/PublicLayout/PublicLayout";

import { AnalyticsLayout } from "../pages/analytics/AnalyticsLayout";
import { AnalyticsOverviewPage } from "../pages/analytics/AnalyticsOverviewPage";
import { NavbarAnalyticsPage } from "../pages/analytics/NavbarAnalyticsPage";
import { HeroAnalyticsPage } from "../pages/analytics/HeroAnalyticsPage";
import { DeliveryProjectAnalyticsPage } from "../pages/analytics/DeliveryProjectAnalyticsPage";
import { MentorMeAnalyticsPage } from "../pages/analytics/MentorMeAnalyticsPage";
import { CoffeeWithMeAnalyticsPage } from "../pages/analytics/CoffeeWithMeAnalyticsPage";
import { OwnershipAuditAnalyticsPage } from "../pages/analytics/OwnershipAuditAnalyticsPage";
import { TalkToUsAnalyticsPage } from "../pages/analytics/TalkToUsAnalyticsPage";
import { FeedbackAnalyticsPage } from "../pages/analytics/FeedbackAnalyticsPage";

import { BookingsPage } from "../pages/bookings/BookingsPage";
import { DashboardOverviewPage } from "../pages/dashboard/DashboardOverviewPage";
import { EventsPage } from "../pages/events/EventsPage";
import { FeatureEventsPage } from "../pages/events/FeatureEventsPage";
import { EVENTS_PATH, featureEventsPath } from "../pages/events/eventPaths";
import { FeedbackPage } from "../pages/feedback/FeedbackPage";
import { LeadsPage } from "../pages/leads/LeadsPage";
import { UsersPage } from "../pages/users/UsersPage";
import { ConsentAnalyticsPage } from "../pages/analytics/ConsentAnalyticsPage";
import { ProductDetailPage } from "../pages/analytics/products/ProductDetailPage";
import { ProductsPage } from "../pages/analytics/products/ProductsPage";
import { PRODUCTS_PATH } from "../pages/analytics/products/productPaths";

function LoginPage() {
  return <LoginForm />;
}

function RegisterPage() {
  return <RegisterForm />;
}

function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}

/** Events used to live at /dashboard/events/:feature. Old links still work. */
function LegacyFeatureEventsRedirect() {
  const { feature } = useParams<{ feature: string }>();

  return (
    <Navigate to={feature ? featureEventsPath(feature) : EVENTS_PATH} replace />
  );
}

function UnauthorizedPage() {
  return (
    <section className="space-y-2" role="alert">
      <h1 className="text-2xl font-bold">Access denied</h1>
      <p>You do not have permission to access this page.</p>
    </section>
  );
}

function NotFoundPage() {
  return <h1 className="text-2xl font-bold">Page not found</h1>;
}

export default function AppRoutes() {
  return (
    <RouterRoutes>
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordForm />} />
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardOverviewPage />} />

          <Route
            element={<RoleRoute allowedRoles={["admin", "super_admin"]} />}
          >
            <Route path="/dashboard/users" element={<UsersPage />} />
            <Route path="/dashboard/feedback" element={<FeedbackPage />} />
            <Route path="/dashboard/bookings" element={<BookingsPage />} />
            <Route path="/dashboard/leads" element={<LeadsPage />} />

            {/* Analytics, with its Analytics and Events tabs */}
            <Route element={<AnalyticsLayout />}>
              <Route
                path="/dashboard/analytics"
                element={<AnalyticsOverviewPage />}
              />

              <Route path={EVENTS_PATH} element={<EventsPage />} />
              <Route
                path={`${EVENTS_PATH}/:feature`}
                element={<FeatureEventsPage />}
              />

              <Route path={PRODUCTS_PATH} element={<ProductsPage />} />
              <Route
                path={`${PRODUCTS_PATH}/:product`}
                element={<ProductDetailPage />}
              />

              <Route
                path="/dashboard/analytics/navbar"
                element={<NavbarAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/hero"
                element={<HeroAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/delivery-project"
                element={<DeliveryProjectAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/mentor-me"
                element={<MentorMeAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/coffee-with-me"
                element={<CoffeeWithMeAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/ownership-audit"
                element={<OwnershipAuditAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/talk-to-us"
                element={<TalkToUsAnalyticsPage />}
              />
              <Route
                path="/dashboard/analytics/feedback"
                element={<FeedbackAnalyticsPage />}
              />
            </Route>
            <Route
              path="/dashboard/analytics/consent"
              element={<ConsentAnalyticsPage />}
            />

            {/* Old Events addresses */}
            <Route
              path="/dashboard/events"
              element={<Navigate to={EVENTS_PATH} replace />}
            />
            <Route
              path="/dashboard/events/:feature"
              element={<LegacyFeatureEventsRedirect />}
            />
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </RouterRoutes>
  );
}
