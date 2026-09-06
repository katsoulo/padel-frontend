//Κεντρικο axios instance για επικοινωνια με το backend
import axios from "axios";

const getDefaultBaseURL = () => `http://${window.location.hostname}:3000`;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || getDefaultBaseURL(),
  withCredentials: true,
})

//Interceptor για να προσθετει το token σε καθε αιτημα
apiClient.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
})

//Interceptor για το global loading state (συνδεεται απο το App.jsx)
let loadingHandlers = null;

export function attachLoadingInterceptors(startRequest, endRequest) {
  // Αν εχει ηδη συνδεθει (π.χ. λογω React StrictMode double-render), δεν το ξανακανουμε
  if (loadingHandlers) return;
  loadingHandlers = { startRequest, endRequest };

  apiClient.interceptors.request.use((config) => {
    startRequest();
    return config;
  }, (error) => {
    endRequest();
    return Promise.reject(error);
  });

  apiClient.interceptors.response.use((response) => {
    endRequest();
    return response;
  }, (error) => {
    endRequest();
    return Promise.reject(error);
  });
}

export default apiClient;