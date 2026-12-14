
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

// Track whether a request has already been retried.
declare module 'axios' {
    interface InternalAxiosRequestConfig {
        _retry?: boolean;
    }
}

// API base URL from Vercel environment variables.
const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    'http://127.0.0.1:8000/api/';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Attach access token to every API request.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Automatically refresh expired access tokens.
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest =
            error.config as InternalAxiosRequestConfig | undefined;

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry &&
            !originalRequest.url?.includes('users/token/refresh/')
        ) {
            const refreshToken = localStorage.getItem('refresh_token');

            if (refreshToken) {
                originalRequest._retry = true;

                try {
                    const response = await api.post(
                        'users/token/refresh/',
                        {
                            refresh: refreshToken,
                        }
                    );

                    const newAccessToken = response.data.access;

                    localStorage.setItem(
                        'access_token',
                        newAccessToken
                    );

                    if (response.data.refresh) {
                        localStorage.setItem(
                            'refresh_token',
                            response.data.refresh
                        );
                    }

                    originalRequest.headers.Authorization =
                        `Bearer ${newAccessToken}`;

                    return api(originalRequest);

                } catch (refreshError) {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');

                    window.location.href = '/login';

                    return Promise.reject(refreshError);
                }
            }
        }

        return Promise.reject(error);
    }
);

export default api;
