import { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  // Rehydrate user from localStorage on first load
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("sams_user");
      if (storedUser && storedUser !== "undefined") {
        setUser(JSON.parse(storedUser));
      }
    } catch {
      // Corrupted data — wipe it
      localStorage.removeItem("sams_token");
      localStorage.removeItem("sams_user");
    }
  }, []);

  /**
   * Call after a successful login.
   * @param {string} token   - raw JWT string from res.data.token
   * @param {object} userData - user object from res.data.data
   */
  const login = (token, userData) => {
    localStorage.setItem("sams_token", token);
    localStorage.setItem("sams_user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("sams_token");
    localStorage.removeItem("sams_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};