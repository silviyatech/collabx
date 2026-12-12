
import axios from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

// Allow Axios requests to track whether they have already been retried.
declare module 'axios' {
    interface InternalAxiosRequestConfig {
        _retry?: boolean;
    }
}

const api = axios.create({
    baseURL: 'http://127.0.0.1:8000/api/',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Attach the access token to every API request.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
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
                    // Request a new access token using the refresh token.
                    const response = await axios.post(
                        'http://127.0.0.1:8000/api/users/token/refresh/',
                        {
                            refresh: refreshToken,
                        }
                    );

                    const newAccessToken = response.data.access;

                    // Save the new access token.
                    localStorage.setItem('access_token', newAccessToken);

                    // Save a rotated refresh token if Django returns one.
                    if (response.data.refresh) {
                        localStorage.setItem(
                            'refresh_token',
                            response.data.refresh
                        );
                    }

                    // Retry the original failed request.
                    originalRequest.headers.Authorization =
                        `Bearer ${newAccessToken}`;

                    return api(originalRequest);

                } catch (refreshError) {
                    // Refresh token is also invalid or expired.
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
