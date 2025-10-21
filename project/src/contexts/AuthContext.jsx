import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const DEFAULT_PERMISSIONS = {
  systems_admin: { users: 'crud', products: 'crud', sales: 'crud', suppliers: 'crud', reports: 'crud', settings: 'crud' },
  admin: { users: 'read', products: 'crud', sales: 'crud', suppliers: 'crud', reports: 'crud', settings: 'read' },
  manager: { users: 'none', products: 'crud', sales: 'crud', suppliers: 'read', reports: 'read', settings: 'none' },
  supervisor: { users: 'none', products: 'read', sales: 'crud', suppliers: 'none', reports: 'read', settings: 'none' },
  cashier: { users: 'none', products: 'read', sales: 'create', suppliers: 'none', reports: 'none', settings: 'none' }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedPermissions = localStorage.getItem('rolePermissions');
    
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }
    
    if (savedPermissions) {
      try {
        setPermissions(JSON.parse(savedPermissions));
      } catch (e) {
        console.error('Failed to parse permissions');
      }
    }
    
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const timeout = setTimeout(() => {
      logout();
      alert('You have been logged out due to inactivity.');
    }, 30 * 60 * 1000);
    return () => clearTimeout(timeout);
  }, [isAuthenticated]);

  const login = async (username, password) => {
    try {
      const response = await fetch('http://localhost:3001/users');
      const users = await response.json();
      const foundUser = users.find(u => u.username === username && u.password === password && u.status === 'active');
      if (foundUser) {
        const { password: _, ...userWithoutPassword } = foundUser;
        setUser(userWithoutPassword);
        setIsAuthenticated(true);
        localStorage.setItem('user', JSON.stringify(userWithoutPassword));
        return { success: true };
      }
      return { success: false, message: 'Invalid credentials' };
    } catch (error) {
      return { success: false, message: 'Connection error. Please try again.' };
    }
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    localStorage.removeItem('user');
  };

  const hasPermission = (module, action) => {
    if (!user) return false;
    if (user.role === 'systems_admin') return true;
    const rolePerm = (permissions[user.role] || {})[module] || 'none';
    if (rolePerm === 'crud') return true;
    if (rolePerm === 'read' && action === 'read') return true;
    if (rolePerm === 'create' && action === 'create') return true;
    return false;
  };

  const updatePermissions = (newPermissions) => {
    setPermissions(newPermissions);
    localStorage.setItem('rolePermissions', JSON.stringify(newPermissions));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      login,
      logout,
      loading,
      hasPermission,
      updatePermissions,
      permissions
    }}>
      {children}
    </AuthContext.Provider>
  );
};