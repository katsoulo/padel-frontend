import { Navigate } from "react-router-dom";

function ProtectedRoute ({ children, allowedRole }) {
    const token = localStorage.getItem('token')
    const user = JSON.parse(localStorage.getItem('user') || 'null')

    //Δεν ειναι συνδεμενος -> πισω στο login
    if (!token || !user) {
        return <Navigate to = "/login" replace />
    }

    //Συνδεμενος αλλα λάθος role (πχ PLAYER προσπαθει σε OWNER σελιδα)
    if (allowedRole && user.role !== allowedRole) {
        return <Navigate to = "/login" replace />
    }

    return children
}

export default ProtectedRoute