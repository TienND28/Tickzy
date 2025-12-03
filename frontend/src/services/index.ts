// ============================= FRONTEND SERVICES INDEX =============================
// 🎯 Tất cả services đã kết nối với backend APIs có sẵn
// 🚫 LƯU Ý: KHÔNG SỬA CODE BACKEND - CHỈ SỬ DỤNG API CÓ SẴN

// Imports
import authService from './authService';
import adminService from './adminService';
import organizerService from './organizerService';
import userService from './userService';
import eventTypesService from './eventTypesService';
import eventService from './eventService';
import venueService from './venueService';
import emailService from './emailService';
import walletService from './walletService';

// Authentication Service - HOÀN THÀNH
export { authService };
export * from './authService';

// Admin Service - HOÀN THÀNH  
export { adminService };
export { getAllUsers, getUserById, createUser, updateUser, getAllEvents } from './adminService';
export { approveEvent as adminApproveEvent, rejectEvent as adminRejectEvent } from './adminService';

// Organizer Service - HOÀN THÀNH
export { organizerService };
export * from './organizerService';

// User Profile Service - HOÀN THÀNH
export { userService };
export * from './userService';

// Event Types Service - HOÀN THÀNH
export { eventTypesService };
export * from './eventTypesService';

// Event Service - MỚI TẠO
export { eventService };
export { getPublicEvents, createEvent, getOrganizerEvents, createOrganizerEvent, updateOrganizerEvent, deleteOrganizerEvent, getOrganizerEventById, getAdminEvents } from './eventService';
export { approveEvent as eventApproveEvent, rejectEvent as eventRejectEvent } from './eventService';

// Venue Service - MỚI TẠO
export { venueService };
export * from './venueService';

// Email Service - MỚI TẠO
export { emailService };
export * from './emailService';

// Wallet Service - PayOS integration
export { walletService };
export * from './walletService';

// ============================= USAGE EXAMPLES =============================

/*
// 1. AUTHENTICATION
import { authService } from '../services';

const handleLogin = async () => {
  try {
    const result = await authService.loginWithCredentials(email, password);
    console.log(' Login success:', result);
  } catch (error) {
    console.error(' Login failed:', error);
  }
};

// 2. GOOGLE OAUTH
const handleGoogleLogin = async () => {
  try {
    const result = await authService.initiateGoogleLogin();
    console.log(' Google login success:', result);
  } catch (error) {
    console.error(' Google login failed:', error);
  }
};

// 3. ADMIN OPERATIONS
import { adminService } from '../services';

const getAllUsers = async () => {
  const users = await adminService.getAllUsers();
  console.log('👥 Users:', users);
};

// 4. ORGANIZER OPERATIONS
import { organizerService } from '../services';

const getMyOrganizations = async () => {
  const orgs = await organizerService.getMyOrganizations();
  console.log('🏢 Organizations:', orgs);
};

// 5. EVENT MANAGEMENT
import { eventService } from '../services';

const getEvents = async () => {
  const events = await eventService.getPublicEvents();
  console.log('🎉 Events:', events);
};

// 6. VENUE MANAGEMENT
import { venueService } from '../services';

const getVenues = async () => {
  const venues = await venueService.getAllVenues();
  console.log('📍 Venues:', venues);
};
*/

// ============================= BACKEND ROUTES MAPPED =============================

/*
BACKEND ROUTES ĐƯỢC MAPPING:

✅ AUTH ROUTES (/api/auth):
- POST /login -> authService.loginWithCredentials()
- POST /register -> authService.registerWithCredentials()  
- GET /google -> authService.initiateGoogleLogin()
- POST /logout -> authService.logout()
- GET /sessions -> authService.getSessions()

✅ ADMIN ROUTES (/api/admin):
- GET /users -> adminService.getAllUsers()
- POST /users -> adminService.createUser()
- PUT /users/:id -> adminService.updateUser()
- DELETE /users/:id -> adminService.deleteUser()
- GET /organizations -> adminService.getAllOrganizations()
- GET /events -> adminService.getAllEvents()
- PUT /events/:id -> adminService.approveEvent(), rejectEvent()

✅ ORGANIZER ROUTES (/api/organizer):
- GET /organizations -> organizerService.getMyOrganizations()
- POST /organizations -> organizerService.createOrganization()
- PUT /organizations/:id -> organizerService.updateOrganization()
- DELETE /organizations/:id -> organizerService.deleteOrganization()
- GET /events -> eventService.getOrganizerEvents()
- POST /events -> eventService.createOrganizerEvent()
- PUT /events/:id -> eventService.updateOrganizerEvent()
- DELETE /events/:id -> eventService.deleteOrganizerEvent()

✅ USER ROUTES (/api/user):
- GET /profile -> userService.getUserProfile()
- PUT /profile -> userService.updateUserProfile()

✅ EVENT ROUTES (/api/events):
- GET / -> eventService.getPublicEvents()
- POST / -> eventService.createEvent()

✅ EVENT TYPE ROUTES (/api/event-types):
- GET / -> eventTypesService.getAllEventTypes()
- GET /:id -> eventTypesService.getEventTypeById()
- POST / -> eventTypesService.createEventType()
- PUT /:id -> eventTypesService.updateEventType()
- DELETE /:id -> eventTypesService.deleteEventType()

✅ VENUE ROUTES (/api/venues):
- GET / -> venueService.getAllVenues()
- GET /:id -> venueService.getVenueById()
- POST / -> venueService.createVenue()
- PUT /:id -> venueService.updateVenue()
- DELETE /:id -> venueService.deleteVenue()

✅ EMAIL ROUTES (/api/email):
- POST /send-verification -> emailService.sendVerificationEmail()
- GET /verify/:token -> emailService.verifyEmail()
*/

const services = {
  auth: authService,
  admin: adminService,
  organizer: organizerService,
  user: userService,
  eventTypes: eventTypesService,
  events: eventService,
  venues: venueService,
  email: emailService,
  wallet: walletService,
};

export default services;