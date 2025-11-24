import axiosClient from '../api/axiosClient';

export interface Session {
    _id?: string;
    user?: any;
    ip?: string;
    userAgent?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: any;
}

interface ApiResponseWithData<T> {
    data: T;
    pagination?: any;
}

interface ApiResponseNested<T> {
    data: {
        data: T;
        pagination?: any;
    };
    pagination?: any;
}

const sessionService = {
    getAllSessions: async (params?: { page?: number; limit?: number }): Promise<{ items: Session[]; pagination?: any }> => {
        const q = params ? `?page=${params.page || 1}&limit=${params.limit || 20}` : '';
        const res = await axiosClient.get(`/api/sessions${q}`);
        // Backend may return { data: { data: [...], pagination } } or { data: [...] } or [...]
        const body = res.data as unknown;
        let items: Session[] = [];
        let pagination: any = undefined;
        
        if (!body) {
            items = [];
        } else if (Array.isArray(body)) {
            items = body as Session[];
        } else if (typeof body === 'object' && body !== null) {
            const bodyObj = body as Record<string, any>;
            if (Array.isArray(bodyObj.data)) {
                items = bodyObj.data as Session[];
                pagination = bodyObj.pagination || undefined;
            } else if (bodyObj.data && typeof bodyObj.data === 'object' && bodyObj.data !== null) {
                const nestedData = bodyObj.data as Record<string, any>;
                if (Array.isArray(nestedData.data)) {
                    items = nestedData.data as Session[];
                    pagination = nestedData.pagination || bodyObj.pagination || undefined;
                }
            }
            // try to find pagination in common locations
            if (!pagination) {
                pagination = bodyObj.pagination || (bodyObj.data && typeof bodyObj.data === 'object' && (bodyObj.data as Record<string, any>).pagination) || undefined;
            }
        }
        return { items, pagination };
    },
    getSessionById: async (id: string): Promise<Session> => {
        const res = await axiosClient.get(`/api/sessions/${id}`);
        const body = res.data as unknown;
        if (!body) return body as Session;
        if (typeof body === 'object' && body !== null) {
            const bodyObj = body as Record<string, any>;
            if (bodyObj.data) return bodyObj.data as Session;
        }
        return body as Session;
    },
    getSessionsByUserId: async (userId: string): Promise<Session[]> => {
        const res = await axiosClient.get(`/api/sessions/user/${userId}`);
        const body = res.data as unknown;
        if (!body) return [];
        if (Array.isArray(body)) return body as Session[];
        if (typeof body === 'object' && body !== null) {
            const bodyObj = body as Record<string, any>;
            if (Array.isArray(bodyObj.data)) return bodyObj.data as Session[];
            if (bodyObj.data && typeof bodyObj.data === 'object' && bodyObj.data !== null) {
                const nestedData = bodyObj.data as Record<string, any>;
                if (Array.isArray(nestedData.data)) return nestedData.data as Session[];
            }
        }
        return [];
    },
    deleteSession: async (id: string) => {
        const res = await axiosClient.delete(`/api/sessions/${id}`);
        return res.data;
    },
    deleteSessionsByUserId: async (userId: string) => {
        const res = await axiosClient.delete(`/api/sessions/user/${userId}`);
        return res.data;
    },
    deleteAllSessions: async () => {
        const res = await axiosClient.delete('/api/sessions');
        return res.data;
    },
};

export default sessionService;
