import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

// Auth
export const adminLogin = (data) => api.post('/auth/admin/login', data);
export const restaurantLogin = (data) => api.post('/auth/restaurant/login', data);
export const logout = () => api.post('/auth/logout');
export const getMe = () => api.get('/auth/me');

// Admin
export const getAdminDashboard = () => api.get('/admin/dashboard');
export const getRestaurants = (params) => api.get('/admin/restaurants', { params });
export const createRestaurant = (data) => api.post('/admin/restaurants', data);
export const getRestaurant = (id) => api.get(`/admin/restaurants/${id}`);
export const updateRestaurant = (id, data) => api.put(`/admin/restaurants/${id}`, data);
export const toggleRestaurant = (id) => api.patch(`/admin/restaurants/${id}/toggle`);
export const deleteRestaurant = (id) => api.delete(`/admin/restaurants/${id}`);
export const resetRestaurantPassword = (id) => api.patch(`/admin/restaurants/${id}/reset-password`);
export const getAdminOrders = (params) => api.get('/admin/orders', { params });
export const getAdminSettings = () => api.get('/admin/settings');

// Restaurant Profile
export const getProfile = () => api.get('/restaurant/profile');
export const updateProfile = (data) => api.put('/restaurant/profile', data);
export const uploadLogo = (formData) => api.post('/restaurant/upload/logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const uploadCover = (formData) => api.post('/restaurant/upload/cover', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const changePassword = (data) => api.put('/restaurant/change-password', data);
export const getAnalytics = () => api.get('/restaurant/analytics');

// Menu
export const getCategories = () => api.get('/menu/categories');
export const createCategory = (data) => api.post('/menu/categories', data);
export const updateCategory = (id, data) => api.put(`/menu/categories/${id}`, data);
export const toggleCategory = (id) => api.patch(`/menu/categories/${id}/toggle`);
export const deleteCategory = (id) => api.delete(`/menu/categories/${id}`);
export const reorderCategories = (orderedIds) => api.put('/menu/categories-reorder', { orderedIds });
export const getMenuItems = (categoryId) => api.get('/menu/items', { params: { categoryId } });
export const getAllMenuItems = () => api.get('/menu/items');
export const createMenuItem = (formData) => api.post('/menu/items', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const updateMenuItem = (id, formData) => api.put(`/menu/items/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const toggleMenuItem = (id) => api.patch(`/menu/items/${id}/toggle`);
export const deleteMenuItem = (id) => api.delete(`/menu/items/${id}`);
export const reorderMenuItems = (orderedIds) => api.put('/menu/items-reorder', { orderedIds });

// Tables
export const getTables = () => api.get('/tables');
export const createTable = (data) => api.post('/tables', data);
export const createTablesBulk = (data) => api.post('/tables/bulk', data);
export const updateTable = (id, data) => api.put(`/tables/${id}`, data);
export const toggleTable = (id) => api.patch(`/tables/${id}/toggle`);
export const deleteTable = (id) => api.delete(`/tables/${id}`);
export const regenerateQR = (id) => api.patch(`/tables/${id}/regenerate-qr`);
export const deactivateAllTables = () => api.patch('/tables/deactivate-all');
export const activateAllTables = () => api.patch('/tables/activate-all');
export const regenerateAllQR = () => api.patch('/tables/regenerate-all-qr');

// Orders
export const getOrders = (params) => api.get('/orders', { params });
export const getLiveOrders = () => api.get('/orders/live');
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });
export const getOrderStats = () => api.get('/orders/stats');

// Payments
export const createPaymentIntent = (data) => api.post('/payments/create-intent', data);
export const confirmMockPayment = (orderId) => api.post('/payments/confirm-mock', { orderId });

// Public
export const getPublicMenu = (slug) => api.get(`/public/menu/${slug}`);
export const validateTable = (slug, tableNumber) => api.get(`/public/table/${slug}/${tableNumber}`);

export default api;
