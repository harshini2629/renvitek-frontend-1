// import { createContext, useState } from "react";

// export const AuthContext = createContext();

// export const AuthProvider = ({ children }) => {
//   const [token, setToken] = useState(sessionStorage.getItem("token"));

//   const login = (token) => {
//     sessionStorage.setItem("token", token);
//     setToken(token);
//   };

//   const logout = () => {
//     sessionStorage.removeItem("token");
//     setToken(null);
//   };

//   return (
//     <AuthContext.Provider value={{ token, login, logout }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };
import { createContext, useContext, useState, useEffect } from "react";
import API from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // ✅ NEW

  // ✅ Hydrate user from localStorage (with sessionStorage migration)
  useEffect(() => {
    let storedUser = localStorage.getItem("user");
    let storedToken = localStorage.getItem("token");

    // Migrate from sessionStorage if localStorage is empty
    if (!storedUser && sessionStorage.getItem("user")) {
      storedUser = sessionStorage.getItem("user");
      localStorage.setItem("user", storedUser);
      sessionStorage.removeItem("user");
    }
    if (!storedToken && sessionStorage.getItem("token")) {
      storedToken = sessionStorage.getItem("token");
      localStorage.setItem("token", storedToken);
      sessionStorage.removeItem("token");
    }

    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, []);

  const login = async (client_name, pin) => {
    try {
      console.log("Attempting login for:", { client_name, pin });
      const res = await API.post("/api/auth/login", { client_name, pin });

      const { token, data } = res.data;

      localStorage.setItem("token", token);

      // Decode plant_id from JWT payload (base64)
      let plant_id = null;
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        plant_id = payload.plant_id;
      } catch (e) {
        console.error("Failed to decode JWT:", e);
      }

      const rawPlant = data.plant;
      if (rawPlant && typeof rawPlant.digesters === "string") {
        try {
          rawPlant.digesters = JSON.parse(rawPlant.digesters);
        } catch (e) {
          console.error("Failed to parse digesters JSON string:", e);
        }
      }

      const userData = {
        plant: { ...rawPlant, id: plant_id },
        client_name: client_name, // Store the login name
        is_admin: data.is_admin || false,
        access: data.access || { rrr: false }, // ✅ Strict: default to false if missing
      };

      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);

      return { success: true };
    } catch (err) {
      console.error("Login API error:", err.response?.data || err.message);
      return {
        success: false,
        message: err.response?.data?.message || err.message || "Invalid credentials",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const refreshPlantInfo = async () => {
    if (!user?.plant?.id) return;
    try {
      const res = await API.get(`/api/admin/plant/${user.plant.id}`);
      if (res.data.success) {
        // getPlant returns { data: { plant, recalculated_rrr, recalculated_cbg } }
        // We only want the plant object, not the wrapper
        const rawPlant = res.data.data?.plant || res.data.data;

        // Normalize: admin endpoint returns plant_digesters (Supabase join key)
        // but the rest of the app expects user.plant.digesters
        if (rawPlant.plant_digesters && !rawPlant.digesters) {
          rawPlant.digesters = rawPlant.plant_digesters;
        }

        // Parse digesters if it's a JSON string
        if (rawPlant.digesters && typeof rawPlant.digesters === "string") {
          try { rawPlant.digesters = JSON.parse(rawPlant.digesters); } catch (e) {}
        }

        updateUserPlant(rawPlant);
        return rawPlant;
      }
    } catch (err) {
      console.error("Failed to refresh plant info:", err);
    }
  };

  const updateUserPlant = (newPlantData) => {
    if (!user) return;
    const updatedUser = {
      ...user,
      plant: { ...user.plant, ...newPlantData }
    };
    localStorage.setItem("user", JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const changePin = async (current_pin, new_pin) => {
    return await API.post("/api/auth/change-pin", { current_pin, new_pin });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, updateUserPlant, refreshPlantInfo, changePin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
