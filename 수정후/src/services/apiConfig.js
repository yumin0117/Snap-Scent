// 공개해도 되는 서버 주소만 Vite에 넣습니다. API 키는 서버 환경변수에만 둡니다.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const apiUrl = (path) => `${API_BASE_URL}${path}`;
