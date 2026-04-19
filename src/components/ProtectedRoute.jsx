
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Layout from "./Layout";


const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <p className="p-8 text-center text-gray-500">Loading...</p>; // ✅ wait for hydration

  if (!user) return <Navigate to="/login" replace />;

  return <Layout>{children}</Layout>;
};

export default ProtectedRoute;
