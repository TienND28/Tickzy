import axiosClient from "../api/axiosClient";

// ===========================================
// 🏢 ORGANIZER SERVICES (✅ READY - Cần Organizer Token)
// ===========================================

export interface Organization {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  logo?: File; // File upload
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: string;
}

// ===========================================
// 🏢 ORGANIZATION MANAGEMENT
// ===========================================

/**
 * Lấy danh sách organizations của organizer hiện tại
 * GET /api/organizer/organizations/mine
 */
export const getMyOrganizations = async (): Promise<Organization[]> => {
  try {
    const response = await axiosClient.get('/api/organizer/organizations/mine');
    const data = response.data as any;
    
    if (data.data && Array.isArray(data.data)) {
      return data.data;
    } else if (Array.isArray(data)) {
      return data;
    } else {
      return data.organizations || [];
    }
  } catch (error: any) {
    console.error('Error fetching my organizations:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy danh sách organizations';
    throw new Error(errorMessage);
  }
};

/**
 * Lấy chi tiết organization
 * GET /api/organizer/organizations/:id
 */
export const getOrganizationById = async (orgId: string): Promise<Organization> => {
  try {
    const response = await axiosClient.get(`/api/organizer/organizations/${orgId}`);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error fetching organization:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể lấy thông tin organization';
    throw new Error(errorMessage);
  }
};

/**
 * Tạo organization mới (với upload logo)
 * POST /api/organizer/organizations
 */
export const createOrganization = async (orgData: CreateOrganizationRequest): Promise<Organization> => {
  try {
    // Tạo FormData để support file upload
    const formData = new FormData();
    
    formData.append('name', orgData.name);
    if (orgData.description) formData.append('description', orgData.description);
    if (orgData.website) formData.append('website', orgData.website);
    if (orgData.email) formData.append('email', orgData.email);
    if (orgData.phone) formData.append('phone', orgData.phone);
    if (orgData.address) formData.append('address', orgData.address);
    if (orgData.logo) formData.append('logo', orgData.logo);
    
    const response = await axiosClient.post('/api/organizer/organizations', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    const data = response.data as any;
    return data.data || data;
  } catch (error: any) {
    console.error('Error creating organization:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể tạo organization';
    throw new Error(errorMessage);
  }
};

/**
 * Cập nhật organization
 * PUT /api/organizer/organizations/:id
 */
export const updateOrganization = async (orgId: string, orgData: UpdateOrganizationRequest): Promise<Organization> => {
  try {
    const response = await axiosClient.put(`/api/organizer/organizations/${orgId}`, orgData);
    const data = response.data as any;
    
    return data.data || data;
  } catch (error: any) {
    console.error('Error updating organization:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể cập nhật organization';
    throw new Error(errorMessage);
  }
};

/**
 * Xóa organization
 * DELETE /api/organizer/organizations/:id
 */
export const deleteOrganization = async (orgId: string): Promise<void> => {
  try {
    await axiosClient.delete(`/api/organizer/organizations/${orgId}`);
    console.log(`🗑️ Organization ${orgId} deleted successfully`);
  } catch (error: any) {
    console.error('Error deleting organization:', error);
    const errorMessage = error.response?.data?.message || 
                        error.response?.data?.error?.details?.[0] || 
                        'Không thể xóa organization';
    throw new Error(errorMessage);
  }
};

// ===========================================
// 🧪 TEST FUNCTIONS
// ===========================================

export const testOrganizerConnection = async (): Promise<boolean> => {
  try {
    await getMyOrganizations();
    console.log('✅ Organizer Organizations API connection successful');
    return true;
  } catch (error) {
    console.error('❌ Organizer Organizations API connection failed:', error);
    return false;
  }
};

// Export default organizerService
const organizerService = {
  getMyOrganizations,
  getOrganizationById,
  createOrganization,
  updateOrganization,
  deleteOrganization,
};

export default organizerService;