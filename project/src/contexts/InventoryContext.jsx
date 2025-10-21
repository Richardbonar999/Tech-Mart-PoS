import React, { createContext, useContext, useState, useEffect } from 'react';

const InventoryContext = createContext();

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};

export const InventoryProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
    fetchSuppliers();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch('http://localhost:3001/products');
      const data = await response.json();
      const uniqueProducts = ensureUniqueIds(data);
      setProducts(uniqueProducts);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const ensureUniqueIds = (products) => {
    if (!products || products.length === 0) return [];
    
    const seenIds = new Set();
    const uniqueProducts = [];
    const duplicatesFound = [];
    
    products.forEach(product => {
      let uniqueId = product.id;
      let counter = 1;
      
      while (seenIds.has(uniqueId)) {
        uniqueId = `${product.id}_${counter}`;
        counter++;
        duplicatesFound.push(product.id);
      }
      
      seenIds.add(uniqueId);
      
      if (uniqueId !== product.id) {
        console.warn(`Duplicate product ID found: ${product.id}. Assigned new ID: ${uniqueId}`);
        uniqueProducts.push({
          ...product,
          id: uniqueId
        });
      } else {
        uniqueProducts.push(product);
      }
    });
    
    if (duplicatesFound.length > 0) {
      console.warn(`Found ${duplicatesFound.length} duplicate product IDs:`, [...new Set(duplicatesFound)]);
    }
    
    return uniqueProducts;
  };

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('http://localhost:3001/suppliers');
      const data = await response.json();
      setSuppliers(data);
    } catch (error) {
      console.error('Failed to fetch suppliers:', error);
    }
  };

  const addProduct = async (product) => {
    try {
      // Get current currency from settings
      const settingsResponse = await fetch('http://localhost:3001/businessSettings');
      let currency = 'USD';
      if (settingsResponse.ok) {
        const settings = await settingsResponse.json();
        currency = settings.currency || 'USD';
      }

      const response = await fetch('http://localhost:3001/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...product,
          status: 'active',
          createdAt: new Date().toISOString().split('T')[0],
          currencyAtCreation: currency // ✅ Store currency at creation time
        }),
      });
      
      if (response.ok) {
        const newProduct = await response.json();
        setProducts(prev => [...prev, newProduct]);
        return { success: true, product: newProduct };
      } else {
        return { success: false, message: 'Failed to add product' };
      }
    } catch (error) {
      return { success: false, message: 'Network error' };
    }
  };

  const bulkAddProducts = async (productsArray) => {
    const results = [];
    for (const product of productsArray) {
      const result = await addProduct(product);
      results.push({
        product: product.name,
        success: result.success,
        message: result.message
      });
    }
    return results;
  };

  const updateProduct = async (id, updates) => {
    try {
      const response = await fetch(`http://localhost:3001/products/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        const updatedProduct = await response.json();
        setProducts(prev => 
          prev.map(product => 
            product.id === id ? updatedProduct : product
          )
        );
        return { success: true, product: updatedProduct };
      } else {
        return { success: false, message: 'Failed to update product' };
      }
    } catch (error) {
      return { success: false, message: 'Network error' };
    }
  };

  const deleteProduct = async (id) => {
    try {
      const response = await fetch(`http://localhost:3001/products/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setProducts(prev => prev.filter(product => product.id !== id));
        return { success: true };
      } else {
        return { success: false, message: 'Failed to delete product' };
      }
    } catch (error) {
      return { success: false, message: 'Network error' };
    }
  };

  const updateStock = async (id, newStock) => {
    setProducts(prev => 
      prev.map(product => 
        product.id === id ? { ...product, stock: newStock } : product
      )
    );
    return await updateProduct(id, { stock: newStock });
  };

  const getLowStockProducts = () => {
    return products.filter(product => product.stock <= product.minStock && product.stock > 0);
  };

  const getOutOfStockProducts = () => {
    return products.filter(product => product.stock === 0);
  };

  const getSupplierName = (supplierId) => {
    const supplier = suppliers.find(s => s.id === supplierId);
    return supplier ? supplier.name : 'Unknown Supplier';
  };

  const getProductsByDate = (date) => {
    return products.filter(product => product.createdAt === date);
  };

  return (
    <InventoryContext.Provider value={{
      products,
      suppliers,
      loading,
      addProduct,
      bulkAddProducts,
      updateProduct,
      deleteProduct,
      updateStock,
      getLowStockProducts,
      getOutOfStockProducts,
      getSupplierName,
      getProductsByDate,
      fetchProducts
    }}>
      {children}
    </InventoryContext.Provider>
  );
};