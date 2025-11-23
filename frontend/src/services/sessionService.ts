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

const sessionService = {
    getAllSessions: async (params?: { page?: number; limit?: number }): Promise<{ items: Session[]; pagination?: any }> => {
        const q = params ? `?page=${params.page || 1}&limit=${params.limit || 20}` : '';
        const res = await axiosClient.get(`/api/sessions${q}`);
        // Backend may return { data: { data: [...], pagination } } or { data: [...] } or [...]
        const body = res.data;
        let items: Session[] = [];
        let pagination: any = undefined;
        if (!body) {
            items = [];
        } else if (Array.isArray(body)) {
            items = body as Session[];
        } else if (Array.isArray(body.data)) {
            items = body.data as Session[];
            pagination = body.pagination || undefined;
        } else if (body.data && Array.isArray(body.data.data)) {
            items = body.data.data as Session[];
            pagination = body.data.pagination || body.pagination || undefined;
        } else {
            items = [];
        }
        // try to find pagination in common locations
        pagination = pagination || body.pagination || (body.data && body.data.pagination) || undefined;
        return { items, pagination };
    },
    getSessionById: async (id: string): Promise<Session> => {
        const res = await axiosClient.get(`/api/sessions/${id}`);
        const body = res.data;
        if (!body) return body;
        if (body.data) return body.data;
        return body;
    },
    getSessionsByUserId: async (userId: string): Promise<Session[]> => {
        const res = await axiosClient.get(`/api/sessions/user/${userId}`);
        const body = res.data;
        if (!body) return [];
        if (Array.isArray(body)) return body;
        if (Array.isArray(body.data)) return body.data;
        if (body.data && Array.isArray(body.data.data)) return body.data.data;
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
