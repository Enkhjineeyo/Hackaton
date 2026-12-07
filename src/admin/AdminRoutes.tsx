import { Route, Routes } from 'react-router-dom';
import AdminLayout, { AdminLogin } from './AdminLayout';
import Dashboard from './Dashboard';
import RequestsAdmin, { EmailLogsAdmin, RequestDetail } from './RequestsAdmin';
import FormsAdmin, { FormBuilder, FormSubmissions } from './FormsAdmin';
import TimetableAdmin from './TimetableAdmin';
import { AnnouncementsAdmin, ClassroomsAdmin, CoursesAdmin, DepartmentAdmin, FilesAdmin, InstructorsAdmin, OpportunitiesAdmin, UsersAdmin } from './ContentPages';
import SettingsAdmin, { LogsAdmin } from './SettingsAdmin';

export default function AdminRoutes() {
  return (
    <Routes>
      <Route path="login" element={<AdminLogin />} />
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="requests" element={<RequestsAdmin />} />
        <Route path="requests/:id" element={<RequestDetail />} />
        <Route path="forms" element={<FormsAdmin />} />
        <Route path="forms/:id" element={<FormBuilder />} />
        <Route path="forms/:id/submissions" element={<FormSubmissions />} />
        <Route path="timetable" element={<TimetableAdmin />} />
        <Route path="classrooms" element={<ClassroomsAdmin />} />
        <Route path="announcements" element={<AnnouncementsAdmin />} />
        <Route path="opportunities" element={<OpportunitiesAdmin />} />
        <Route path="instructors" element={<InstructorsAdmin />} />
        <Route path="courses" element={<CoursesAdmin />} />
        <Route path="department" element={<DepartmentAdmin />} />
        <Route path="files" element={<FilesAdmin />} />
        <Route path="emails" element={<EmailLogsAdmin />} />
        <Route path="users" element={<UsersAdmin />} />
        <Route path="settings" element={<SettingsAdmin />} />
        <Route path="logs" element={<LogsAdmin />} />
      </Route>
    </Routes>
  );
}
