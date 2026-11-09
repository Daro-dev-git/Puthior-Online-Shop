import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductVariant } from '../../types';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  User,
  CreditCard,
  Banknote,
  Percent,
  Sparkles,
  ArrowRight,
  Shirt,
  Receipt,
  Layers,
  ChevronLeft,
  ChevronRight,
  Filter,
  Palette,
  X,
  Tag,
  Calendar,
} from 'lucide-react';

export const PosSalesView: React.FC = () => {
  const {
    products,
    customers,
    getAvailableSizesForCode,
    getAvailableColorsForCodeAndSize,
    getAllColorsForCode,
    getVariant,
    getProductByCode,
    completeSale,
    isAdmin,
    showToast,
    colors,
    sizes,
    addVariantToProduct,
    addColor,
    addSize,
  } = useStore();

  // POS State
  const [selectedProductCode, setSelectedProductCode] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  // Other Color Modal state for POS
  const [showAddOtherColorModal, setShowAddOtherColorModal] = useState(false);
  const [otherColorMode, setOtherColorMode] = useState<'preset' | 'custom'>('preset');
  const [selectedColorPreset, setSelectedColorPreset] = useState<string>('');
  const [otherColorName, setOtherColorName] = useState<string>('');
  const [otherColorHex, setOtherColorHex] = useState<string>('#ec4899');
  const [otherColorPrice, setOtherColorPrice] = useState<number>(0);
  const [otherColorCost, setOtherColorCost] = useState<number>(0);
  const [otherColorStock, setOtherColorStock] = useState<number>(10);

  // Other Size Modal state for POS
  const [showAddOtherSizeModal, setShowAddOtherSizeModal] = useState(false);
  const [otherSizeMode, setOtherSizeMode] = useState<'preset' | 'custom'>('preset');
  const [selectedSizePreset, setSelectedSizePreset] = useState<string>('');
  const [otherSizeName, setOtherSizeName] = useState<string>('');
  const [otherSizeColor, setOtherSizeColor] = useState<string>('');
  const [otherSizePrice, setOtherSizePrice] = useState<number>(0);
  const [otherSizeCost, setOtherSizeCost] = useState<number>(0);
  const [otherSizeStock, setOtherSizeStock] = useState<number>(10);

  // Pagination & filter for POS product selector ("ensure there's no limited the sales product items. if it long, pls add next pages")
  const [productSearch, setProductSearch] = useState('');
  const [posPage, setPosPage] = useState<number>(1);
  const [posPageSize, setPosPageSize] = useState<number | 'all'>(12);
  const [posStockFilter, setPosStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  const [cashTendered, setCashTendered] = useState<string>('');

  // Cart
  const [cart, setCart] = useState<
    {
      variantId: string;
      productId: string;
      productCode: string;
      productName: string;
      size: string;
      color: string;
      actualPrice: number;
      sellingPrice: number;
      currentStock: number;
      quantity: number;
      image: string;
    }[]
  >([]);

  // Customer & Checkout info
  const [customerId, setCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'cod' | 'transfer'>('cash');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [saleDate, setSaleDate] = useState<string>('');

  // Filtered product codes list - ordered by Product Code
  const filteredProductList = useMemo(() => {
    return products
      .filter((p) => {
        const totalStock = p.Variants.reduce((s, v) => s + v.CurrentStock, 0);
        if (posStockFilter === 'in_stock' && totalStock === 0) return false;
        if (posStockFilter === 'low_stock' && (totalStock > 5 || totalStock === 0)) return false;
        if (posStockFilter === 'out_of_stock' && totalStock > 0) return false;

        if (!productSearch.trim()) return true;
        const q = productSearch.toLowerCase().trim();
        return (
          p.ProductCode.toLowerCase().includes(q) ||
          p.ProductName.toLowerCase().includes(q) ||
          p.Variants.some((v) => v.Size.toLowerCase().includes(q) || v.Color.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.ProductCode.localeCompare(b.ProductCode, undefined, { numeric: true, sensitivity: 'base' }));
  }, [products, productSearch, posStockFilter]);

  // Reset to page 1 on search or filter change
  useEffect(() => {
    setPosPage(1);
  }, [productSearch, posStockFilter, posPageSize]);

  const totalPosPages = posPageSize === 'all' ? 1 : Math.ceil(filteredProductList.length / posPageSize) || 1;
  const paginatedProductList = useMemo(() => {
    if (posPageSize === 'all') return filteredProductList;
    const start = (posPage - 1) * posPageSize;
    return filteredProductList.slice(start, start + posPageSize);
  }, [filteredProductList, posPage, posPageSize]);

  // Auto-select valid product code on initial load or if current is invalid
  useEffect(() => {
    if (filteredProductList.length > 0) {
      if (!selectedProductCode || !products.some((p) => p.ProductCode === selectedProductCode)) {
        setSelectedProductCode(filteredProductList[0].ProductCode);
      }
    }
  }, [filteredProductList, products, selectedProductCode]);

  // Load available sizes when Product Code changes
  const availableSizes = useMemo(() => {
    if (!selectedProductCode) return [];
    return getAvailableSizesForCode(selectedProductCode);
  }, [selectedProductCode, products, getAvailableSizesForCode]);

  const sizesKey = availableSizes.join(',');
  // Auto-select first size if current size is invalid or empty
  useEffect(() => {
    if (availableSizes.length > 0) {
      if (!selectedSize || !availableSizes.includes(selectedSize)) {
        setSelectedSize(availableSizes[0]);
      }
    } else if (selectedSize) {
      setSelectedSize('');
    }
  }, [selectedProductCode, sizesKey]);

  // Load available colors when size changes
  const availableColors = useMemo(() => {
    if (!selectedProductCode || !selectedSize) return [];
    return getAvailableColorsForCodeAndSize(selectedProductCode, selectedSize);
  }, [selectedProductCode, selectedSize, products, getAvailableColorsForCodeAndSize]);

  // Colors that exist on this product in other sizes (for convenient 1-click quick add/select)
  const otherColorsForProduct = useMemo(() => {
    if (!selectedProductCode) return [];
    const allColors = getAllColorsForCode(selectedProductCode);
    return allColors.filter((c) => !availableColors.includes(c));
  }, [selectedProductCode, getAllColorsForCode, availableColors]);

  const colorsKey = availableColors.join(',');
  // Color auto-selection logic
  useEffect(() => {
    if (availableColors.length === 1) {
      if (selectedColor !== availableColors[0]) {
        setSelectedColor(availableColors[0]);
      }
    } else if (availableColors.length > 1) {
      if (!selectedColor || !availableColors.includes(selectedColor)) {
        setSelectedColor(availableColors[0]);
      }
    } else if (selectedColor && availableColors.length === 0) {
      const existsOnProduct = products
        .find((p) => p.ProductCode === selectedProductCode)
        ?.Variants.some((v) => v.Color === selectedColor);
      if (!existsOnProduct) {
        setSelectedColor('');
      }
    }
  }, [colorsKey]);

  // Current matched variant
  const currentVariant = useMemo(() => {
    if (!selectedProductCode || !selectedSize || !selectedColor) return undefined;
    return getVariant(selectedProductCode, selectedSize, selectedColor);
  }, [selectedProductCode, selectedSize, selectedColor, products, getVariant]);

  const currentProduct = useMemo(() => {
    return getProductByCode(selectedProductCode);
  }, [selectedProductCode, products, getProductByCode]);

  // Handlers for Other Color in POS Terminal
  const openAddOtherColorModal = () => {
    if (!currentProduct) {
      showToast('Please select a product first', 'error');
      return;
    }
    if (!selectedSize) {
      showToast('Please select a size first', 'error');
      return;
    }

    const sampleVariant = currentProduct.Variants[0];
    setOtherColorMode('preset');
    const availableLower = new Set(availableColors.map((c) => c.toLowerCase()));
    const firstUnused = colors.find((c) => !availableLower.has(c.ColorName.toLowerCase()));
    setSelectedColorPreset(firstUnused?.ColorName || colors[0]?.ColorName || '');
    setOtherColorName('');
    setOtherColorHex('#ec4899');
    setOtherColorPrice(sampleVariant?.SellingPrice || 0);
    setOtherColorCost(sampleVariant?.ActualPrice || 0);
    setOtherColorStock(10);
    setShowAddOtherColorModal(true);
  };

  const handleQuickAddOtherColor = (colorName: string) => {
    if (!currentProduct || !selectedSize) {
      showToast('Please select a product and size first', 'error');
      return;
    }

    const existing = currentProduct.Variants.find(
      (v) =>
        v.Size.trim().toLowerCase() === selectedSize.trim().toLowerCase() &&
        v.Color.trim().toLowerCase() === colorName.trim().toLowerCase()
    );

    if (existing) {
      setSelectedColor(existing.Color);
      showToast(`Selected ${existing.Color}`);
      return;
    }

    const sampleVariant =
      currentProduct.Variants.find((v) => v.Color.trim().toLowerCase() === colorName.trim().toLowerCase()) ||
      currentProduct.Variants[0];

    setOtherColorMode('preset');
    setSelectedColorPreset(colorName);
    setOtherColorName(colorName);
    setOtherColorPrice(sampleVariant?.SellingPrice || 0);
    setOtherColorCost(sampleVariant?.ActualPrice || 0);
    setOtherColorStock(10);
    setShowAddOtherColorModal(true);
  };

  const handleSaveOtherColor = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentProduct || !selectedSize) {
      showToast('Please select a product and size first', 'error');
      return;
    }

    const finalColorName = (otherColorMode === 'custom' ? otherColorName : selectedColorPreset).trim();
    if (!finalColorName) {
      showToast('Please specify a color name', 'error');
      return;
    }

    // Add to master colors if not existing
    const existingMasterColor = colors.find((c) => c.ColorName.toLowerCase() === finalColorName.toLowerCase());
    if (!existingMasterColor) {
      addColor(finalColorName, otherColorHex || '#ec4899');
    }

    // Check if variant already exists
    const existingVariant = currentProduct.Variants.find(
      (v) =>
        v.Size.trim().toLowerCase() === selectedSize.trim().toLowerCase() &&
        v.Color.trim().toLowerCase() === finalColorName.toLowerCase()
    );

    if (existingVariant) {
      setSelectedColor(existingVariant.Color);
      setShowAddOtherColorModal(false);
      showToast(`Selected existing color ${existingVariant.Color}`);
      return;
    }

    const res = addVariantToProduct(currentProduct.ProductID, {
      Size: selectedSize.trim(),
      Color: finalColorName,
      ActualPrice: Number(otherColorCost) || 0,
      SellingPrice: Number(otherColorPrice) || 0,
      CurrentStock: Number(otherColorStock) > 0 ? Number(otherColorStock) : 1,
      MinimumStock: 2,
      Status: 'active',
    });

    if (res.success) {
      setSelectedColor(finalColorName);
      setShowAddOtherColorModal(false);
      showToast(`Color "${finalColorName}" added to ${selectedProductCode} (Size ${selectedSize}) and selected for sale!`, 'success');
    } else {
      showToast(res.error || 'Failed to add variant', 'error');
    }
  };

  // Handlers for Other Size in POS Terminal
  const openAddOtherSizeModal = () => {
    if (!currentProduct) {
      showToast('Please select a product first', 'error');
      return;
    }

    const sampleVariant = currentProduct.Variants[0];
    const availableLower = new Set(availableSizes.map((s) => s.toLowerCase()));
    const firstUnusedSize = sizes.find((s) => !availableLower.has(s.SizeValue.toLowerCase()));
    setOtherSizeMode('preset');
    setSelectedSizePreset(firstUnusedSize?.SizeValue || sizes[0]?.SizeValue || '');
    setOtherSizeName('');
    setOtherSizeColor(selectedColor || availableColors[0] || sampleVariant?.Color || 'Default');
    setOtherSizePrice(sampleVariant?.SellingPrice || 0);
    setOtherSizeCost(sampleVariant?.ActualPrice || 0);
    setOtherSizeStock(10);
    setShowAddOtherSizeModal(true);
  };

  const handleSaveOtherSize = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentProduct) {
      showToast('Please select a product first', 'error');
      return;
    }

    const finalSizeVal = (otherSizeMode === 'custom' ? otherSizeName : selectedSizePreset).trim();
    if (!finalSizeVal) {
      showToast('Please specify a size value', 'error');
      return;
    }

    const finalColorVal = otherSizeColor.trim() || currentProduct.Variants[0]?.Color || 'Default';

    const existingMasterSize = sizes.find((s) => s.SizeValue.toLowerCase() === finalSizeVal.toLowerCase());
    if (!existingMasterSize) {
      addSize(finalSizeVal);
    }

    const existingVariant = currentProduct.Variants.find(
      (v) =>
        v.Size.trim().toLowerCase() === finalSizeVal.toLowerCase() &&
        v.Color.trim().toLowerCase() === finalColorVal.toLowerCase()
    );

    if (existingVariant) {
      setSelectedSize(existingVariant.Size);
      setSelectedColor(existingVariant.Color);
      setShowAddOtherSizeModal(false);
      showToast(`Selected existing size ${existingVariant.Size} (${existingVariant.Color})`);
      return;
    }

    const res = addVariantToProduct(currentProduct.ProductID, {
      Size: finalSizeVal,
      Color: finalColorVal,
      ActualPrice: Number(otherSizeCost) || 0,
      SellingPrice: Number(otherSizePrice) || 0,
      CurrentStock: Number(otherSizeStock) > 0 ? Number(otherSizeStock) : 1,
      MinimumStock: 2,
      Status: 'active',
    });

    if (res.success) {
      setSelectedSize(finalSizeVal);
      setSelectedColor(finalColorVal);
      setShowAddOtherSizeModal(false);
      showToast(`Added Size "${finalSizeVal}" (${finalColorVal}) to ${selectedProductCode} and selected for sale!`, 'success');
    } else {
      showToast(res.error || 'Failed to add size variant', 'error');
    }
  };

  // Add Item to Sale Cart
  const handleAddToCart = () => {
    if (!currentProduct || !currentVariant) {
      showToast('Please select a valid product, size, and color', 'error');
      return;
    }

    if (quantity <= 0) {
      showToast('Quantity must be at least 1', 'error');
      return;
    }

    const inCartQty = cart.find((i) => i.variantId === currentVariant.VariantID)?.quantity || 0;
    const totalRequested = inCartQty + quantity;

    if (totalRequested > currentVariant.CurrentStock) {
      showToast(
        `Insufficient stock! Only ${currentVariant.CurrentStock - inCartQty} available for ${selectedProductCode} (${selectedSize}/${selectedColor})`,
        'error'
      );
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.variantId === currentVariant.VariantID);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx].quantity += quantity;
        return copy;
      }
      return [
        ...prev,
        {
          variantId: currentVariant.VariantID,
          productId: currentProduct.ProductID,
          productCode: currentProduct.ProductCode,
          productName: currentProduct.ProductName,
          size: currentVariant.Size,
          color: currentVariant.Color,
          actualPrice: currentVariant.ActualPrice,
          sellingPrice: currentVariant.SellingPrice,
          currentStock: currentVariant.CurrentStock,
          quantity,
          image: currentProduct.Images[0]?.ImageURL || '',
        },
      ];
    });

    showToast(`Added ${quantity}x ${currentProduct.ProductName} (${selectedSize}/${selectedColor})`);
    setQuantity(1);
  };

  // Cart Qty modification
  const handleUpdateQty = (variantId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.variantId === variantId) {
            const newQty = item.quantity + delta;
            if (newQty > item.currentStock) {
              showToast(`Cannot exceed current stock of ${item.currentStock}`, 'error');
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as typeof cart
    );
  };

  const handleRemoveFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId));
  };

  // Totals
  const subtotal = useMemo(() => {
    return cart.reduce((acc, i) => acc + i.sellingPrice * i.quantity, 0);
  }, [cart]);

  const grandTotal = Math.max(0, subtotal - discount);

  // Complete checkout
  const handleCompleteSale = () => {
    if (cart.length === 0) {
      showToast('Sale cart is empty', 'error');
      return;
    }

    const payloadItems = cart.map((i) => ({
      VariantID: i.variantId,
      ProductID: i.productId,
      ProductCode: i.productCode,
      ProductName: i.productName,
      DressTypeName: '',
      Size: i.size,
      Color: i.color,
      ActualPrice: i.actualPrice,
      SellingPrice: i.sellingPrice,
      Quantity: i.quantity,
      CurrentStock: i.currentStock,
      ImageURL: i.image,
    }));

    const result = completeSale({
      items: payloadItems,
      customerId: customerId || undefined,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim() || undefined,
      discount: discount || 0,
      paymentMethod,
      notes: orderNotes.trim() || undefined,
      orderDate: saleDate && !isNaN(new Date(saleDate).getTime()) ? new Date(saleDate).toISOString() : undefined,
    });

    if (result.success) {
      setCart([]);
      setDiscount(0);
      setOrderNotes('');
      setCustomerId('');
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setSaleDate('');
    }
  };

  // Select customer from dropdown
  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    if (!id) {
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      return;
    }
    const cust = customers.find((c) => c.CustomerID === id);
    if (cust) {
      setCustomerName(cust.CustomerName);
      setCustomerPhone(cust.Phone);
    }
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200">
        <div>
          <h1 className="text-2xl font-bold font-display text-stone-900 tracking-tight">
            Sales & POS Terminal
          </h1>
          <p className="text-xs text-stone-500">
            Fast counter sales with auto-loaded variants, stock validation, and instant receipt generation
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-stone-400">Inventory Sync:</span>
          <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Real-Time
          </span>
        </div>
      </div>

      {/* POS Grid: Left is Item Builder, Right is Cart / Checkout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Product & Variant Auto-Loader (Sections 12, 13, 14) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Step 1: Select Product Code */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-bold text-stone-900 uppercase tracking-wider block">
                  1. Select Product Code (SKU)
                </label>
                <span className="text-[11px] text-stone-500">
                  Showing {filteredProductList.length === 0 ? 0 : (posPage - 1) * (posPageSize === 'all' ? filteredProductList.length : posPageSize) + 1} to{' '}
                  {posPageSize === 'all' ? filteredProductList.length : Math.min(posPage * posPageSize, filteredProductList.length)} of{' '}
                  {filteredProductList.length} dresses
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="w-40 sm:w-48 relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder="Filter SKU or name..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-8 pr-2 py-1 bg-stone-50 border border-stone-200 rounded text-xs focus:bg-white"
                  />
                </div>

                {/* Page Size Selector */}
                <select
                  value={posPageSize}
                  onChange={(e) => setPosPageSize(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="px-2 py-1 bg-stone-50 border border-stone-200 rounded text-[11px] font-medium"
                >
                  <option value={12}>12 / page</option>
                  <option value={24}>24 / page</option>
                  <option value="all">All items</option>
                </select>
              </div>
            </div>

            {/* Quick Stock Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs pb-1">
              <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider">Status:</span>
              {(
                [
                  { id: 'all', label: `All (${products.length})` },
                  { id: 'in_stock', label: 'In Stock' },
                  { id: 'low_stock', label: 'Low Stock' },
                  { id: 'out_of_stock', label: 'Sold Out' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPosStockFilter(tab.id)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    posStockFilter === tab.id
                      ? 'bg-rose-600 text-white font-bold shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Product Buttons Grid */}
            {paginatedProductList.length === 0 ? (
              <div className="p-8 text-center text-stone-400 bg-stone-50 rounded-lg border border-stone-200 text-xs">
                No dresses found matching "{productSearch}".
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                {paginatedProductList.map((p) => {
                  const isSelected = selectedProductCode === p.ProductCode;
                  const totalStock = p.Variants.reduce((s, v) => s + v.CurrentStock, 0);
                  const isSoldOut = totalStock === 0;
                  const isLow = totalStock > 0 && totalStock <= 5;

                  return (
                    <button
                      key={p.ProductID}
                      type="button"
                      onClick={() => setSelectedProductCode(p.ProductCode)}
                      className={`p-2 rounded-lg border text-left transition-all flex items-start gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-rose-50 border-rose-500 shadow-xs ring-1 ring-rose-300'
                          : 'bg-white border-stone-200 hover:border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      <div className="w-9 h-9 rounded bg-stone-100 overflow-hidden shrink-0 border border-stone-200 relative">
                        {p.Images[0]?.ImageURL ? (
                          <img
                            src={p.Images[0].ImageURL}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Shirt className="w-4 h-4 m-auto text-stone-400 mt-2.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-xs text-rose-950 truncate">
                            {p.ProductCode}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1 py-0.2 rounded shrink-0 ${
                              isSoldOut
                                ? 'bg-red-100 text-red-700'
                                : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isSoldOut ? 'Sold Out' : `${totalStock} pcs`}
                          </span>
                        </div>
                        <div className="text-[11px] font-medium text-stone-800 truncate">
                          {p.ProductName}
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono-numbers">
                          {p.Variants.length} variant{p.Variants.length !== 1 ? 's' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls ("ensure there's no limited the sales product items. if it long, pls add next pages") */}
            {posPageSize !== 'all' && totalPosPages > 1 && (
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-stone-500 font-mono">
                  Page {posPage} of {totalPosPages}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPosPage((prev) => Math.max(1, prev - 1))}
                    disabled={posPage <= 1}
                    className="px-2 py-1 border border-stone-200 rounded text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>

                  {/* Page pills (up to 5 pages shown) */}
                  <div className="hidden sm:flex items-center gap-1">
                    {Array.from({ length: totalPosPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === totalPosPages || Math.abs(p - posPage) <= 1)
                      .map((p, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const showEllipsis = prevPage && p - prevPage > 1;
                        return (
                          <React.Fragment key={p}>
                            {showEllipsis && <span className="px-1 text-stone-400 text-xs">...</span>}
                            <button
                              type="button"
                              onClick={() => setPosPage(p)}
                              className={`w-6 h-6 rounded text-xs font-mono font-medium flex items-center justify-center cursor-pointer ${
                                posPage === p
                                  ? 'bg-rose-600 text-white font-bold'
                                  : 'text-stone-600 hover:bg-stone-100'
                              }`}
                            >
                              {p}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPosPage((prev) => Math.min(totalPosPages, prev + 1))}
                    disabled={posPage >= totalPosPages}
                    className="px-2 py-1 border border-stone-200 rounded text-xs text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Step 2 & 3: Size & Color Auto-Selection (Section 12 & 13) */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs space-y-4">
            {/* Size Selector */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                  2. Select Size
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-stone-400">
                    {availableSizes.length} sizes available for {selectedProductCode}
                  </span>
                  <button
                    type="button"
                    onClick={openAddOtherSizeModal}
                    className="text-[11px] font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-0.5 rounded flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Other Size</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                      selectedSize === sz
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
                {availableSizes.length === 0 && (
                  <div className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 flex items-center gap-2">
                    <span>No sizes found. Click "+ Other Size" to add one for sale.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Color Selector with Auto-Selection Notice, Other Colors & + Other Color Button */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                  3. Select Color
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-stone-400">
                    {availableColors.length === 1
                      ? '1 color (Auto-selected)'
                      : `${availableColors.length} colors for Size ${selectedSize || '-'}`}
                  </span>
                  <button
                    type="button"
                    onClick={openAddOtherColorModal}
                    className="text-[11px] font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                  >
                    <Palette className="w-3 h-3" />
                    <span>+ Other Color</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {availableColors.map((cl) => {
                  const variantForStock = getVariant(selectedProductCode, selectedSize, cl);
                  const stock = variantForStock?.CurrentStock ?? 0;
                  return (
                    <button
                      key={cl}
                      type="button"
                      onClick={() => setSelectedColor(cl)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                        selectedColor === cl
                          ? 'bg-rose-50 text-rose-950 border-rose-500 ring-1 ring-rose-400 shadow-xs font-bold'
                          : 'bg-stone-50 text-stone-700 border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      <span>{cl}</span>
                      <span
                        className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                          stock === 0 ? 'bg-red-100 text-red-700' : 'bg-stone-200/70 text-stone-600'
                        }`}
                      >
                        {stock}
                      </span>
                    </button>
                  );
                })}

                {/* Direct inline "+ Other Color" button in the pill row */}
                <button
                  type="button"
                  onClick={openAddOtherColorModal}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-dashed border-rose-300 text-rose-700 hover:bg-rose-50 hover:border-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Other Color</span>
                </button>
              </div>

              {/* Quick-add pills for other colors that exist on this product in other sizes */}
              {otherColorsForProduct.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center flex-wrap gap-1.5 text-xs">
                  <span className="text-[11px] text-stone-500 font-medium">Product's other colors:</span>
                  {otherColorsForProduct.map((otherColor) => (
                    <button
                      key={otherColor}
                      type="button"
                      onClick={() => handleQuickAddOtherColor(otherColor)}
                      className="px-2 py-0.5 rounded text-[11px] bg-stone-100 hover:bg-rose-100 text-stone-700 hover:text-rose-800 border border-stone-200 hover:border-rose-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title={`Add & select ${otherColor} for Size ${selectedSize}`}
                    >
                      <Plus className="w-2.5 h-2.5 text-stone-400" />
                      <span>{otherColor}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Auto-Loaded Prices and Stock Display (Section 12 & 36) */}
            {currentVariant && currentProduct && (
              <div className="p-3 bg-rose-50/50 border border-rose-200 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-stone-900">
                      {currentProduct.ProductName}
                    </div>
                    <div className="text-xs text-stone-500 font-mono">
                      {selectedProductCode} · Size {selectedSize} · {selectedColor}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-stone-400">Unit Selling Price</div>
                    <div className="text-xl font-bold font-mono-numbers text-rose-700">
                      ${currentVariant.SellingPrice.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Details Banner */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-rose-200/60 text-xs">
                  <div>
                    <span className="text-stone-400 block text-[11px]">Current Stock</span>
                    <span
                      className={`font-mono-numbers font-bold ${
                        currentVariant.CurrentStock === 0
                          ? 'text-rose-600'
                          : currentVariant.CurrentStock <= 5
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {currentVariant.CurrentStock} units
                    </span>
                  </div>

                  {isAdmin && (
                    <div>
                      <span className="text-stone-400 block text-[11px]">Cost Price</span>
                      <span className="font-mono-numbers font-medium text-stone-700">
                        ${currentVariant.ActualPrice.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {isAdmin && (
                    <div>
                      <span className="text-stone-400 block text-[11px]">Profit / Unit</span>
                      <span className="font-mono-numbers font-bold text-emerald-700">
                        +${(currentVariant.SellingPrice - currentVariant.ActualPrice).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Quantity and Add Button */}
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex items-center border border-stone-300 rounded-lg bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-2.5 py-1.5 text-stone-600 hover:bg-stone-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={currentVariant.CurrentStock}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-14 text-center text-xs font-bold font-mono-numbers py-1 border-0 focus:ring-0"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(currentVariant.CurrentStock, q + 1))
                      }
                      className="px-2.5 py-1.5 text-stone-600 hover:bg-stone-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={currentVariant.CurrentStock <= 0}
                    onClick={handleAddToCart}
                    className="flex-1 py-2 px-4 bg-rose-600 hover:bg-rose-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white rounded-lg text-xs font-semibold shadow-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>
                      {currentVariant.CurrentStock > 0 ? 'Add to Sale Cart' : 'Out of Stock'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Active Sale Cart & Fast Checkout (Section 14) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-col h-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-rose-600" />
                <h2 className="text-sm font-bold text-stone-900">Current Sale Cart</h2>
              </div>
              <span className="text-xs font-mono-numbers text-stone-500">
                {cart.length} line items
              </span>
            </div>

            {/* Cart Items List */}
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 flex-1">
              {cart.length === 0 ? (
                <div className="p-8 text-center text-stone-400 space-y-2">
                  <ShoppingCart className="w-8 h-8 mx-auto text-stone-300" />
                  <p className="text-xs">No items in sale cart yet</p>
                  <p className="text-[11px] text-stone-400">
                    Select a dress product and click "Add to Sale Cart"
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const lineTotal = item.sellingPrice * item.quantity;
                  return (
                    <div
                      key={item.variantId}
                      className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-stone-900 truncate">
                          {item.productName}
                        </div>
                        <div className="text-[11px] text-stone-500 font-mono">
                          {item.productCode} · Size {item.size} · {item.color}
                        </div>
                        <div className="text-[11px] text-stone-600 font-mono-numbers">
                          ${item.sellingPrice.toFixed(2)} each
                        </div>
                      </div>

                      {/* Quantity Modifier */}
                      <div className="flex items-center border border-stone-300 rounded bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.variantId, -1)}
                          className="px-1.5 py-1 text-stone-500 hover:bg-stone-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-bold font-mono-numbers text-[11px]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.variantId, 1)}
                          className="px-1.5 py-1 text-stone-500 hover:bg-stone-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Subtotal & Delete */}
                      <div className="text-right">
                        <div className="font-bold font-mono-numbers text-stone-900">
                          ${lineTotal.toFixed(2)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(item.variantId)}
                          className="text-[10px] text-stone-400 hover:text-rose-600 mt-0.5 inline-block"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Customer & Payment Selection */}
            <div className="pt-2 border-t border-stone-200 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                    Customer Account
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="w-full px-2 py-1.5 bg-stone-50 border border-stone-200 rounded text-xs"
                  >
                    <option value="">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c.CustomerID} value={c.CustomerID}>
                        {c.CustomerName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-2 py-1.5 bg-stone-50 border border-stone-200 rounded text-xs"
                  />
                </div>
              </div>

              {/* Sale Date (Back-date Option) */}
              <div className="p-2 bg-amber-50/60 rounded-lg border border-amber-200/70 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                    <span>Sale Date (Back-date Option)</span>
                  </label>
                  {saleDate ? (
                    <button
                      type="button"
                      onClick={() => setSaleDate('')}
                      className="text-[10px] text-amber-800 hover:text-rose-600 font-semibold cursor-pointer underline"
                    >
                      Reset (Today)
                    </button>
                  ) : (
                    <span className="text-[10px] text-amber-700 font-medium">Defaults to Current Time</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="datetime-local"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="flex-1 px-2 py-1 bg-white border border-amber-300 rounded text-xs font-mono-numbers"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const yest = new Date(Date.now() - 24 * 60 * 60 * 1000);
                      const pad = (n: number) => String(n).padStart(2, '0');
                      setSaleDate(`${yest.getFullYear()}-${pad(yest.getMonth() + 1)}-${pad(yest.getDate())}T${pad(yest.getHours())}:${pad(yest.getMinutes())}`);
                    }}
                    className="px-2 py-1 text-[10px] font-semibold bg-white hover:bg-amber-100 text-stone-700 border border-amber-300 rounded cursor-pointer transition-colors whitespace-nowrap"
                    title="Set to Yesterday"
                  >
                    Yesterday
                  </button>
                </div>
              </div>

              {/* Payment Methods */}
              <div>
                <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                  Payment Method
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['cash', 'card', 'transfer', 'cod'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`py-1.5 px-2 rounded text-[11px] font-semibold uppercase border transition-all text-center ${
                        paymentMethod === m
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cash payment change calculator */}
              {paymentMethod === 'cash' && (
                <div className="p-2.5 bg-stone-50 rounded-lg border border-stone-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-stone-700">Cash Received ($):</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      placeholder={grandTotal.toFixed(2)}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-24 px-2 py-1 text-right bg-white border border-stone-300 rounded text-xs font-mono-numbers font-bold"
                    />
                  </div>
                  {cashTendered && parseFloat(cashTendered) >= grandTotal && (
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-200/60">
                      <span className="text-emerald-700 font-semibold">Change to Return:</span>
                      <span className="font-mono-numbers font-bold text-emerald-800 text-sm">
                        ${(parseFloat(cashTendered) - grandTotal).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Discount Input */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-stone-600 text-xs">Discount ($):</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={discount}
                  onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-20 px-2 py-1 text-right bg-stone-50 border border-stone-200 rounded text-xs font-mono-numbers"
                />
              </div>
            </div>

            {/* Calculations Breakdown */}
            <div className="pt-2 border-t border-stone-200 space-y-1.5 text-xs font-mono-numbers">
              <div className="flex justify-between text-stone-500">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-rose-600">
                  <span>Discount</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                <span>Grand Total</span>
                <span className="text-rose-700">${grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Complete Sale Action */}
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCompleteSale}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white rounded-lg text-sm font-bold shadow-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Receipt className="w-4 h-4" />
              <span>Complete Sale (${grandTotal.toFixed(2)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal: Add Other Color directly in POS Terminal */}
      {showAddOtherColorModal && currentProduct && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Add Other Color for Sale</h3>
                  <p className="text-[11px] text-stone-500 font-mono">
                    {selectedProductCode} · Size {selectedSize}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddOtherColorModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="flex border-b border-stone-200 mt-3">
              <button
                type="button"
                onClick={() => setOtherColorMode('preset')}
                className={`flex-1 py-1.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  otherColorMode === 'preset'
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Store Colors ({colors.length})
              </button>
              <button
                type="button"
                onClick={() => setOtherColorMode('custom')}
                className={`flex-1 py-1.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  otherColorMode === 'custom'
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                + Custom / New Color
              </button>
            </div>

            <form onSubmit={handleSaveOtherColor} className="space-y-3.5 pt-3 text-xs">
              {otherColorMode === 'preset' ? (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1.5">
                    Choose from Store Colors:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-1 bg-stone-50 rounded-lg border border-stone-200">
                    {colors.map((c) => {
                      const isSelected = selectedColorPreset === c.ColorName;
                      return (
                        <button
                          key={c.ColorID}
                          type="button"
                          onClick={() => setSelectedColorPreset(c.ColorName)}
                          className={`p-1.5 rounded-md text-left text-xs border flex items-center gap-1.5 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-rose-50 border-rose-500 font-bold text-rose-950 ring-1 ring-rose-400'
                              : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-stone-300 shrink-0"
                            style={{ backgroundColor: c.HexCode }}
                          />
                          <span className="truncate">{c.ColorName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      New Color Name (English / Khmer)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Peach, Rose Gold, ទឹកសណ្តេក..."
                      value={otherColorName}
                      onChange={(e) => setOtherColorName(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:bg-white focus:ring-1 focus:ring-rose-500"
                      required={otherColorMode === 'custom'}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-stone-700 mb-1">
                      Color Swatch / Hex
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={otherColorHex}
                        onChange={(e) => setOtherColorHex(e.target.value)}
                        className="w-9 h-8 p-0 border border-stone-300 rounded cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={otherColorHex}
                        onChange={(e) => setOtherColorHex(e.target.value)}
                        className="w-28 px-2 py-1.5 bg-stone-50 border border-stone-300 rounded text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Price and Stock Configuration */}
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-stone-100">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Selling Price (Retail)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-stone-400">$</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={otherColorPrice}
                      onChange={(e) => setOtherColorPrice(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-2 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono-numbers font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Initial Stock Available
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={otherColorStock}
                    onChange={(e) => setOtherColorStock(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono-numbers font-bold"
                    required
                  />
                </div>
              </div>

              {isAdmin && (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Actual Cost Price
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-stone-400">$</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={otherColorCost}
                      onChange={(e) => setOtherColorCost(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-2 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono-numbers"
                    />
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddOtherColorModal(false)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add & Select for Sale</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Other Size directly in POS Terminal */}
      {showAddOtherSizeModal && currentProduct && (
        <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-stone-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Tag className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Add Other Size for Sale</h3>
                  <p className="text-[11px] text-stone-500 font-mono">
                    Product: {selectedProductCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddOtherSizeModal(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="flex border-b border-stone-200 mt-3">
              <button
                type="button"
                onClick={() => setOtherSizeMode('preset')}
                className={`flex-1 py-1.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  otherSizeMode === 'preset'
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Store Sizes ({sizes.length})
              </button>
              <button
                type="button"
                onClick={() => setOtherSizeMode('custom')}
                className={`flex-1 py-1.5 text-xs font-semibold border-b-2 cursor-pointer transition-colors ${
                  otherSizeMode === 'custom'
                    ? 'border-rose-600 text-rose-700'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                + Custom Size
              </button>
            </div>

            <form onSubmit={handleSaveOtherSize} className="space-y-3.5 pt-3 text-xs">
              {otherSizeMode === 'preset' ? (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1.5">
                    Choose from Store Sizes:
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-36 overflow-y-auto p-1 bg-stone-50 rounded-lg border border-stone-200">
                    {sizes.map((s) => {
                      const isSelected = selectedSizePreset === s.SizeValue;
                      return (
                        <button
                          key={s.SizeID}
                          type="button"
                          onClick={() => setSelectedSizePreset(s.SizeValue)}
                          className={`py-1.5 px-2 rounded text-center text-xs font-mono font-bold border cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                              : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {s.SizeValue}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Custom Size Value
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 14, XL, XXL, Free Size..."
                    value={otherSizeName}
                    onChange={(e) => setOtherSizeName(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono focus:bg-white focus:ring-1 focus:ring-rose-500"
                    required={otherSizeMode === 'custom'}
                    autoFocus
                  />
                </div>
              )}

              {/* Color associated with this size */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Color for this Size
                </label>
                <select
                  value={otherSizeColor}
                  onChange={(e) => setOtherSizeColor(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:bg-white"
                >
                  {Array.from(
                    new Set([
                      ...getAllColorsForCode(selectedProductCode),
                      ...colors.map((c) => c.ColorName),
                    ])
                  ).map((cl) => (
                    <option key={cl} value={cl}>
                      {cl}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price and Stock Configuration */}
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-stone-100">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Selling Price (Retail)
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-stone-400">$</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={otherSizePrice}
                      onChange={(e) => setOtherSizePrice(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-2 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono-numbers font-bold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Initial Stock Available
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={otherSizeStock}
                    onChange={(e) => setOtherSizeStock(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono-numbers font-bold"
                    required
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setShowAddOtherSizeModal(false)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-stone-700 hover:bg-stone-50 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add & Select for Sale</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
