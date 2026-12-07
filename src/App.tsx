import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import KioskLayout from '@/kiosk/KioskLayout';
import HomePage from '@/kiosk/HomePage';
import ClassroomsPage from '@/kiosk/ClassroomsPage';
import TeachersPage, { TeacherDetailPage } from '@/kiosk/TeachersPage';
import AnnouncementsPage, { AnnouncementDetailPage } from '@/kiosk/AnnouncementsPage';
import OpportunitiesPage, { OpportunityDetailPage } from '@/kiosk/OpportunitiesPage';
import FormsPage, { FormPage, RequestsPage } from '@/kiosk/FormsPage';
import DepartmentPage, { ContactPage } from '@/kiosk/DepartmentPage';
import MyInfoPage from './kiosk/MyInfoPage';
import SearchPage from '@/kiosk/SearchPage';

// Admin is code-split: the kiosk never downloads admin code.
const AdminRoutes = lazy(() => import('@/admin/AdminRoutes'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<Spinner />}><AdminRoutes /></Suspense>} />
        <Route element={<KioskLayout />}>
          <Route index element={<HomePage />} />
          <Route path="department" element={<DepartmentPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="announcements/:id" element={<AnnouncementDetailPage />} />
          <Route path="teachers" element={<TeachersPage />} />
          <Route path="teachers/:id" element={<TeacherDetailPage />} />
          <Route path="classrooms" element={<ClassroomsPage />} />
          <Route path="opportunities" element={<OpportunitiesPage />} />
          <Route path="opportunities/:id" element={<OpportunityDetailPage />} />
          <Route path="forms" element={<FormsPage />} />
          <Route path="forms/:slug" element={<FormPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="me" element={<MyInfoPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
