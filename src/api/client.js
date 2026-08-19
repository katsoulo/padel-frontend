//Κεντρικο axios instance για επικοινωνια με το backend
import axios from "axios";

//const apiClient = axios.create({
//    baseURL: "http://localhost:3000",
//    withCredentials: true, 
//});

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://192.168.1.159:3000',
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

export default apiClient;
