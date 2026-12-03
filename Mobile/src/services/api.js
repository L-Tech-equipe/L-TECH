
import axios from 'axios';

const api = axios.create({
    baseURL: 'http://10.135.60.25:3000/api',
    timeout: 15000
});

export default api;
