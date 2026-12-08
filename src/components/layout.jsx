import { Suspense, lazy } from "react";
import FaqsPage from "../pages/faqs";
import { getSystemInfo } from "zmp-sdk";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
} from "zmp-ui";

import AppBottomNavigation from "./bottom-nav";
import HomePage from "../pages/index";
import ProceduresPage from "../pages/procedures";
import ProcedureDetailPage from "../pages/procedure-detail";
import PostsPage from "../pages/posts";
import PostDetailPage from "../pages/post-detail";
import NoticesPage from "../pages/notices";
import NoticeDetailPage from "../pages/notice-detail";
import AccountPage from "../pages/account";
import QueuePage from "../pages/queue";
import FeedbackPage from "../pages/feedback";

const EformsPage = lazy(() => import("../pages/eforms"));
const EformDetailPage = lazy(() => import("../pages/eform-detail"));
const pageFallback = <div className="p-6 text-center text-base text-gray-500">Đang tải…</div>;

const Layout = () => {
  return (
    <App theme={getSystemInfo().zaloTheme}>
      <SnackbarProvider>
        <ZMPRouter>
          <AnimationRoutes>
            <Route path="/" element={<HomePage />} />
            <Route path="/queue" element={<QueuePage />} />
            <Route path="/eforms" element={<Suspense fallback={pageFallback}><EformsPage /></Suspense>} />
            <Route path="/eforms/:stt" element={<Suspense fallback={pageFallback}><EformDetailPage /></Suspense>} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/procedures" element={<ProceduresPage />} />
            <Route path="/procedures/:id" element={<ProcedureDetailPage />} />
            <Route path="/posts" element={<PostsPage />} />
            <Route path="/posts/:id" element={<PostDetailPage />} />
            <Route path="/notices" element={<NoticesPage />} />
            <Route path="/notices/:id" element={<NoticeDetailPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/account" element={<AccountPage />} />
          </AnimationRoutes>
          <AppBottomNavigation />
        </ZMPRouter>
      </SnackbarProvider>
    </App>
  );
};
export default Layout;
