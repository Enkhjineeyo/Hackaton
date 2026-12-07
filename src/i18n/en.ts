import type { Dict } from './mn';
const en: Dict = {
  app: { name: 'ISMD CONNECT', dept: 'Information Systems Management Department', uni: 'University of Finance and Economics', devMode: 'DEV MODE — demo data stored in this browser, emails are NOT sent', demoData: 'Demo data' },
  common: {
    home: 'Home', back: 'Back', search: 'Search', close: 'Close', loading: 'Loading…', retry: 'Retry', all: 'All',
    noResults: 'No results found', mnOnly: 'Available in Mongolian only', download: 'Download', open: 'Open', minutes: 'min', more: 'Details',
    networkError: 'Connection lost. Please wait a moment and try again.', offline: 'Offline', online: 'Online',
    help: 'Help', today: 'Today', deadline: 'Deadline', daysLeft: '{{count}} days left', closed: 'Closed', closingSoon: 'Closing soon', openStatus: 'Open',
    updated: 'Last updated', email: 'Email', office: 'Office', officeHours: 'Office hours', apply: 'Apply', guideline: 'Guideline',
  },
  nav: {
    department: 'Department Information', announcements: 'Announcements & News', teachers: 'Teachers & Courses', classrooms: 'Classrooms & Live Schedule',
    opportunities: 'Opportunities & Events', forms: 'Forms & Applications', requests: 'Requests & Services', contact: 'Contact & Location',
  },
  navDesc: {
    department: 'About, programs, staff', announcements: 'Latest news and deadlines', teachers: 'Find instructors and courses',
    classrooms: 'Which rooms are free now?', opportunities: 'Scholarships, internships, competitions', forms: 'Open registrations',
    requests: 'Leave, meetings, guidelines', contact: 'Address, phone, location',
  },
  home: {
    searchPlaceholder: 'What are you looking for?', important: 'Important', upcoming: 'Upcoming', roomPreview: 'Classroom status',
    activeForms: 'Open registrations', touchToStart: 'Touch the screen to start',
    helpText: 'Tap a large card to open a section. Switch language at the top. The "Home" button at the bottom always brings you back. After 90 seconds of inactivity your information is cleared automatically.',
  },
  status: {
    in_progress: 'Class in progress', starting_soon: 'Starting soon', available: 'Available', unavailable: 'Unavailable', holiday: 'Holiday', unknown: 'Data not updated',
    remaining: '{{count}} min left', startsIn: 'in {{count}} min', next: 'Next class', noMore: 'No more classes today',
    disclaimer: 'Status is calculated from the timetable. Physical occupancy is not detected.',
    now: 'Happening now', todaySchedule: "Today's schedule", weekly: 'Weekly timetable', byRoom: 'By classroom', byTeacher: 'By instructor', rooms: 'Rooms',
    lastUpdate: 'Timetable last updated',
  },
  days: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  dept: { about: 'About', history: 'History', vision: 'Vision & Mission', programs: 'Programs', structure: 'Structure', student_life: 'Student Life', achievements: 'Achievements', contact: 'Contact', location: 'Location', staff: 'Staff', gallery: 'Gallery' },
  staff: { head: 'Head of Department', academic: 'Academic staff', administrative: 'Administrative staff' },
  teachers: { searchPlaceholder: 'Search by instructor name', courses: 'Courses taught', research: 'Research interests', bio: 'Biography', requestMeeting: 'Request a meeting', instructors: 'Instructors', courseList: 'Courses', emailHidden: 'Email not public', schedule: 'Teaching schedule' },
  ann: { department: 'Department', academic: 'Academic', opportunity: 'Opportunity', scholarship: 'Scholarship', internship: 'Internship', competition: 'Competition', event: 'Event', deadline: 'Deadline', admin: 'Administrative', register: 'Register', attachment: 'Attachment' },
  opp: {
    scholarship: 'Scholarship', internship: 'Internship', exchange: 'Exchange', job: 'Job', competition: 'Competition', hackathon: 'Hackathon', conference: 'Conference', seminar: 'Seminar', workshop: 'Workshop', event: 'Event',
    domestic: 'Domestic', international: 'International', organization: 'Organization', eligibility: 'Eligibility', funding: 'Funding', requiredDocs: 'Required documents', location: 'Location', contact: 'Contact', applyForm: 'Fill in application form', applyLink: 'Application link',
  },
  form: {
    submit: 'Submit', submitting: 'Submitting…', required: 'required', choose: 'Please choose', selectFile: 'Choose file', noFile: 'No file chosen',
    successTitle: 'Your request has been successfully submitted', requestId: 'Request ID', emailSent: 'A confirmation email has been sent to your email address.',
    emailFailed: 'Your request was saved, but the email could not be sent. The department will retry.', emailDev: 'DEV MODE: email not sent (email provider not configured).', emailNone: '',
    done: 'Finish', writeDown: 'Please note down your request ID.', closedMsg: 'This form is currently closed.', limitMsg: 'The submission limit has been reached.', rateMsg: 'Too many submissions. Please wait and try again.', serverMsg: 'A system error occurred. Please try again.',
    fixErrors: 'Please fix the highlighted fields.', noForms: 'No open forms right now.', deadline: 'Accepting until',
  },
  errors: { required: 'This field is required', invalid_email: 'Invalid email address', invalid_phone: 'Invalid phone number', invalid_student_id: 'Invalid student ID', invalid_date: 'Invalid date', invalid_time: 'Invalid time', invalid_option: 'Invalid choice', too_long: 'Too long', consent_required: 'Consent is required' },
  requests: { title: 'Requests & Services', subtitle: 'No account needed. Just enter your name, student ID and email.' },
  search: { title: 'Search', hint: 'Teachers, courses, rooms, announcements, opportunities, forms…', instructors: 'Instructors', courses: 'Courses', classrooms: 'Classrooms', announcements: 'Announcements', opportunities: 'Opportunities', forms: 'Forms', department: 'Department' },
  idle: { title: 'Are you still there?', body: 'Due to inactivity, your information will be cleared and the kiosk will return home in {{count}} seconds.', continue: 'Continue', reset: 'Finish now' },
  keyboard: { space: 'Space', done: 'Done', lang: 'МН', num: '123', abc: 'ABC' },
};
export default en;
