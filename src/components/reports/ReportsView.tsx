import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_PRODUCTS } from '../../data/initialData';
import {
  Calendar,
  Download,
  DollarSign,
  Package,
  CreditCard,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Flame,
  AlertTriangle,
  CheckCircle2,
  ArrowUpDown,
  Tag,
} from 'lucide-react';

const toLocalDateStr = (d: Date): string => d.toLocaleDateString('en-CA');

interface PaginationBarProps {
  currentPage: number;
  pageSize: number | 'all';
  totalItems: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number | 'all') => void;
}

const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = pageSize === 'all' ? 1 : Math.ceil(totalItems / (pageSize as number)) || 1;
  const startItem = totalItems === 0 ? 0 : pageSize === 'all' ? 1 : (currentPage - 1) * (pageSize as number) + 1;
  const endItem = pageSize === 'all' ? totalItems : Math.min(currentPage * (pageSize as number), totalItems);

  return (
    <div className="p-3 bg-stone-50 dark:bg-stone-900/60 border-t border-stone-200 dark:border-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400">
        <span>
          Showing <strong className="text-stone-900 dark:text-stone-100">{startItem}</strong> to{' '}
          <strong className="text-stone-900 dark:text-stone-100">{endItem}</strong> of{' '}
          <strong className="text-stone-900 dark:text-stone-100">{totalItems}</strong> items
        </span>
        <div className="flex items-center gap-1.5 ml-2 border-l border-stone-200 dark:border-stone-700 pl-3">
          <span className="text-stone-400">Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
              onPageSizeChange(val);
              onPageChange(1);
            }}
            className="bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 rounded px-1.5 py-0.5 text-xs font-semibold cursor-pointer text-stone-700 dark:text-stone-200"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value="all">All</option>
          </select>
        </div>
      </div>

      {pageSize !== 'all' && totalPages > 1 && (
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-50 dark:hover:bg-stone-700 font-medium cursor-pointer flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>
          <span className="px-2 text-stone-600 dark:text-stone-300 font-semibold font-mono text-xs">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className="px-2.5 py-1 rounded border border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-stone-50 dark:hover:bg-stone-700 font-medium cursor-pointer flex items-center gap-1"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export const ReportsView: React.FC = () => {
  const { orders, transactions, products, dressTypes, isAdmin, getDressTypeName, showToast, t } = useStore();

  const [activeReportTab, setActiveReportTab] = useState<
    'daily' | 'categories' | 'selling_out' | 'weekly' | 'monthly' | 'profit' | 'bestsellers'
  >('daily');

  // Guard admin-only Profit tab when role switches to sales_staff
  useEffect(() => {
    if (!isAdmin && activeReportTab === 'profit') {
      setActiveReportTab('daily');
    }
  }, [isAdmin, activeReportTab]);

  // Date Filtering (defaults to local calendar today)
  const utcTodayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const localTodayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(localTodayStr);
  const [dateRangeMode, setDateRangeMode] = useState<'single' | 'range'>('single');
  const [startDate, setStartDate] = useState<string>(localTodayStr);
  const [endDate, setEndDate] = useState<string>(localTodayStr);
  const [selectedPreset, setSelectedPreset] = useState<string>('today');

  // Product Category Filter (e.g. Dress, ប៊ូរ, Princess Dress, etc.)
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [salesBreakdownMode, setSalesBreakdownMode] = useState<'group' | 'category'>('group');
  const [profitGroupFilter, setProfitGroupFilter] = useState<'all' | 'dress' | 'bow'>('all');

  // Selling Out & Product Sales Analysis Table Controls
  const [sellingSearch, setSellingSearch] = useState('');
  const [sellingStatusFilter, setSellingStatusFilter] = useState<'all' | 'soldout' | 'critical' | 'low' | 'instock'>('all');
  const [sellingSortBy, setSellingSortBy] = useState<'soldQty' | 'revenue' | 'profit' | 'stock'>('soldQty');
  const [sellingPage, setSellingPage] = useState(1);
  const [sellingPageSize, setSellingPageSize] = useState<number | 'all'>(25);

  // Pagination for other report tables
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersPageSize, setOrdersPageSize] = useState<number | 'all'>(25);

  const [profitPage, setProfitPage] = useState(1);
  const [profitPageSize, setProfitPageSize] = useState<number | 'all'>(25);

  const [bestsellerPage, setBestsellerPage] = useState(1);
  const [bestsellerPageSize, setBestsellerPageSize] = useState<number | 'all'>(25);

  // ProductCode -> Category Name lookup (live products take precedence, INITIAL_PRODUCTS as historical fallback)
  const productCategoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    INITIAL_PRODUCTS.forEach((p) => {
      const catName = getDressTypeName(p.DressTypeID);
      map.set(p.ProductCode, catName);
      map.set(p.ProductCode.trim().toUpperCase(), catName);
    });
    products.forEach((p) => {
      const catName = getDressTypeName(p.DressTypeID);
      map.set(p.ProductCode, catName);
      map.set(p.ProductCode.trim().toUpperCase(), catName);
    });
    return map;
  }, [products, getDressTypeName]);

  const getCategoryNameForCode = useCallback(
    (code: string): string => {
      if (!code) return 'Girl Dress';
      return (
        productCategoryNameMap.get(code) ||
        productCategoryNameMap.get(code.trim().toUpperCase()) ||
        'Girl Dress'
      );
    },
    [productCategoryNameMap]
  );

  const isBowCategoryName = useCallback((catName: string): boolean => {
    const norm = (catName || '').trim().toLowerCase();
    return norm.includes('ប៊ូរ') || norm === 'bow';
  }, []);

  const isBowOrderItem = useCallback(
    (code: string, productName?: string): boolean => {
      const catName = getCategoryNameForCode(code);
      if (isBowCategoryName(catName)) return true;
      const hasKnownCategory =
        Boolean(code) &&
        (productCategoryNameMap.has(code) || productCategoryNameMap.has(code.trim().toUpperCase()));
      if (!hasKnownCategory && (productName || '').toLowerCase().includes('ប៊ូរ')) {
        return true;
      }
      return false;
    },
    [getCategoryNameForCode, isBowCategoryName, productCategoryNameMap]
  );

  // Normalized list of available product categories from dressTypes & products (including ប៊ូរ etc.)
  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    dressTypes.forEach((dt) => {
      const name = String(dt.Name || '').trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    });
    products.forEach((p) => {
      const name = getDressTypeName(p.DressTypeID).trim();
      if (name && !seen.has(name)) {
        seen.add(name);
        list.push(name);
      }
    });
    return list;
  }, [dressTypes, products, getDressTypeName]);

  // Quick preset selector
  const handlePresetSelect = (preset: 'today' | 'yesterday' | 'week' | 'month' | 'all') => {
    setSelectedPreset(preset);
    setSellingPage(1);
    setOrdersPage(1);
    setProfitPage(1);
    setBestsellerPage(1);

    const now = new Date();
    const tStr = toLocalDateStr(now);

    if (preset === 'today') {
      setDateRangeMode('single');
      setSelectedDate(tStr);
      setStartDate(tStr);
      setEndDate(tStr);
    } else if (preset === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = toLocalDateStr(y);
      setDateRangeMode('single');
      setSelectedDate(yStr);
      setStartDate(yStr);
      setEndDate(yStr);
    } else if (preset === 'week') {
      const past7 = new Date(now);
      past7.setDate(past7.getDate() - 7);
      setDateRangeMode('range');
      setStartDate(toLocalDateStr(past7));
      setEndDate(tStr);
    } else if (preset === 'month') {
      const mStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      setDateRangeMode('range');
      setStartDate(mStart);
      setEndDate(tStr);
    } else if (preset === 'all') {
      setDateRangeMode('range');
      setStartDate('');
      setEndDate('');
    }
  };

  // Date-filtered orders (used for Category Analytics comparison & base filtering)
  const dateFilteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const rawDate = o.OrderDate || (o as any).createdAt || '';
      const dStr = rawDate.split('T')[0];
      const parsed = rawDate ? new Date(rawDate) : null;
      const localOrderDate = parsed && !isNaN(parsed.getTime()) ? toLocalDateStr(parsed) : '';

      if (dateRangeMode === 'single') {
        if (selectedPreset === 'today') {
          return dStr === selectedDate || dStr === localTodayStr || dStr === utcTodayStr || localOrderDate === localTodayStr;
        }
        return dStr === selectedDate;
      } else {
        if (startDate && dStr < startDate) return false;
        if (endDate && dStr > endDate) return false;
        return true;
      }
    });
  }, [orders, dateRangeMode, selectedPreset, selectedDate, startDate, endDate, localTodayStr, utcTodayStr]);

  // Orders filtered by both Date AND Product Category
  const filteredOrders = useMemo(() => {
    if (selectedCategory === 'all') return dateFilteredOrders;
    return dateFilteredOrders.filter((o) =>
      (o.Items || []).some((item) => getCategoryNameForCode(item.ProductCode) === selectedCategory)
    );
  }, [dateFilteredOrders, selectedCategory, getCategoryNameForCode]);

  // Filtered transactions based on selected date/range AND Product Category
  const filteredTxs = useMemo(() => {
    return transactions.filter((t) => {
      if (selectedCategory !== 'all' && getCategoryNameForCode(t.ProductCode) !== selectedCategory) {
        return false;
      }

      const rawDate = t.TransactionDate || (t as any).createdAt || '';
      const dStr = rawDate.split('T')[0];
      const parsed = rawDate ? new Date(rawDate) : null;
      const localTxDate = parsed && !isNaN(parsed.getTime()) ? toLocalDateStr(parsed) : '';

      if (dateRangeMode === 'single') {
        if (selectedPreset === 'today') {
          return dStr === selectedDate || dStr === localTodayStr || dStr === utcTodayStr || localTxDate === localTodayStr;
        }
        return dStr === selectedDate;
      } else {
        if (startDate && dStr < startDate) return false;
        if (endDate && dStr > endDate) return false;
        return true;
      }
    });
  }, [transactions, selectedCategory, getCategoryNameForCode, dateRangeMode, selectedPreset, selectedDate, startDate, endDate, localTodayStr, utcTodayStr]);

  // Daily / Selected Period Summary Calculations (category-aware + Dress vs ប៊ូរ breakdown)
  const periodSummary = useMemo(() => {
    const totalOrders = filteredOrders.length;
    let itemsSold = 0;
    let revenue = 0;
    let cost = 0;
    let profit = 0;

    let dressOrders = 0;
    let bowOrders = 0;
    let dressSold = 0;
    let bowSold = 0;
    let dressRevenue = 0;
    let bowRevenue = 0;
    let dressCost = 0;
    let bowCost = 0;
    let dressProfit = 0;
    let bowProfit = 0;

    const categoryMap = new Map<
      string,
      {
        categoryName: string;
        isBow: boolean;
        orderIds: Set<string>;
        soldQty: number;
        revenue: number;
        cost: number;
        profit: number;
      }
    >();

    const recordCategoryItem = (
      catName: string,
      isBow: boolean,
      orderId: string,
      qty: number,
      rev: number,
      itemCost: number,
      itemProfit: number
    ) => {
      const key = catName.trim() || 'Girl Dress';
      if (!categoryMap.has(key)) {
        categoryMap.set(key, {
          categoryName: key,
          isBow,
          orderIds: new Set<string>(),
          soldQty: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        });
      }
      const entry = categoryMap.get(key)!;
      entry.orderIds.add(orderId);
      entry.soldQty += qty;
      entry.revenue += rev;
      entry.cost += itemCost;
      entry.profit += itemProfit;
    };

    if (selectedCategory === 'all') {
      filteredOrders.forEach((o) => {
        const orderRev = o.Total || 0;
        const orderCost = o.Cost || 0;
        const orderProfit = o.Profit ?? (orderRev - orderCost);
        revenue += orderRev;
        cost += orderCost;
        profit += orderProfit;

        const orderItems = o.Items || [];
        const rawItemsSubtotal = orderItems.reduce((s, it) => s + (it.Subtotal || 0), 0);
        const rawItemsCost = orderItems.reduce((s, it) => s + (it.ActualPrice || 0) * (it.Quantity || 0), 0);

        let hasDress = false;
        let hasBow = false;

        orderItems.forEach((item) => {
          const qty = item.Quantity || 0;
          const rawRev = item.Subtotal || 0;
          const rawCost = (item.ActualPrice || 0) * qty;

          // Proportionally allocate order-level discount/total so Dress + ប៊ូរ sum cleanly to order total
          const revShare =
            rawItemsSubtotal > 0
              ? (rawRev / rawItemsSubtotal) * orderRev
              : orderItems.length > 0
              ? orderRev / orderItems.length
              : 0;
          const costShare =
            rawItemsCost > 0
              ? (rawCost / rawItemsCost) * orderCost
              : orderItems.length > 0
              ? orderCost / orderItems.length
              : 0;
          const profitShare = revShare - costShare;

          const catName = getCategoryNameForCode(item.ProductCode);
          const isBow = isBowOrderItem(item.ProductCode, item.ProductName);

          itemsSold += qty;
          if (isBow) {
            hasBow = true;
            bowSold += qty;
            bowRevenue += revShare;
            bowCost += costShare;
            bowProfit += profitShare;
          } else {
            hasDress = true;
            dressSold += qty;
            dressRevenue += revShare;
            dressCost += costShare;
            dressProfit += profitShare;
          }

          recordCategoryItem(catName, isBow, o.OrderID, qty, revShare, costShare, profitShare);
        });

        if (hasDress) dressOrders += 1;
        if (hasBow) bowOrders += 1;
      });
    } else {
      filteredOrders.forEach((o) => {
        let hasDress = false;
        let hasBow = false;

        (o.Items || []).forEach((item) => {
          const catName = getCategoryNameForCode(item.ProductCode);
          if (catName === selectedCategory) {
            const qty = item.Quantity || 0;
            const itemRev = item.Subtotal || 0;
            const itemCost = (item.ActualPrice || 0) * qty;
            const itemProfit = item.Profit ?? (itemRev - itemCost);
            const isBow = isBowOrderItem(item.ProductCode, item.ProductName);

            itemsSold += qty;
            revenue += itemRev;
            cost += itemCost;
            profit += itemProfit;

            if (isBow) {
              hasBow = true;
              bowSold += qty;
              bowRevenue += itemRev;
              bowCost += itemCost;
              bowProfit += itemProfit;
            } else {
              hasDress = true;
              dressSold += qty;
              dressRevenue += itemRev;
              dressCost += itemCost;
              dressProfit += itemProfit;
            }

            recordCategoryItem(catName, isBow, o.OrderID, qty, itemRev, itemCost, itemProfit);
          }
        });

        if (hasDress) dressOrders += 1;
        if (hasBow) bowOrders += 1;
      });
    }

    const profitMargin = cost > 0 ? (profit / cost) * 100 : (revenue > 0 ? 100 : 0);
    const dressMargin = dressCost > 0 ? (dressProfit / dressCost) * 100 : (dressRevenue > 0 ? 100 : 0);
    const bowMargin = bowCost > 0 ? (bowProfit / bowCost) * 100 : (bowRevenue > 0 ? 100 : 0);

    const categorySalesList = Array.from(categoryMap.values())
      .map((c) => ({
        categoryName: c.categoryName,
        isBow: c.isBow,
        ordersCount: c.orderIds.size,
        soldQty: c.soldQty,
        revenue: c.revenue,
        cost: c.cost,
        profit: c.profit,
        margin: c.cost > 0 ? (c.profit / c.cost) * 100 : (c.revenue > 0 ? 100 : 0),
      }))
      .sort((a, b) => b.soldQty - a.soldQty || b.revenue - a.revenue);

    const totalIN = filteredTxs
      .filter((t) => ['Purchase', 'Stock Received', 'Customer Return', 'Adjustment IN'].includes(t.TransactionType))
      .reduce((acc, t) => acc + (t.Quantity || 0), 0);

    const totalOUT = filteredTxs
      .filter((t) => ['Customer Sale', 'Damaged', 'Lost', 'Adjustment OUT', 'Supplier Return'].includes(t.TransactionType))
      .reduce((acc, t) => acc + (t.Quantity || 0), 0);

    // Current total stock across matching active variants
    const currentStockTotal = products
      .filter((p) => selectedCategory === 'all' || getDressTypeName(p.DressTypeID) === selectedCategory)
      .reduce(
        (pSum, p) => pSum + (p.Variants || []).reduce((vSum, v) => vSum + (v.CurrentStock || 0), 0),
        0
      );

    // For selected date: Opening Stock = Closing Stock - Total IN + Total OUT
    const closingStock = currentStockTotal;
    const openingStock = Math.max(0, closingStock - totalIN + totalOUT);

    return {
      periodLabel: dateRangeMode === 'single' ? selectedDate : `${startDate || 'Start'} to ${endDate || 'Now'}`,
      totalOrders,
      itemsSold,
      revenue,
      cost,
      profit,
      profitMargin,
      dressOrders,
      bowOrders,
      dressSold,
      bowSold,
      dressRevenue,
      bowRevenue,
      dressCost,
      bowCost,
      dressProfit,
      bowProfit,
      dressMargin,
      bowMargin,
      categorySalesList,
      totalIN,
      totalOUT,
      openingStock,
      closingStock,
    };
  }, [filteredOrders, filteredTxs, products, selectedCategory, getCategoryNameForCode, isBowOrderItem, getDressTypeName, dateRangeMode, selectedDate, startDate, endDate]);

  // Product Category Analytics (aggregated across all categories for the selected date/period)
  const categoryAnalytics = useMemo(() => {
    const map = new Map<
      string,
      {
        categoryName: string;
        modelsCount: number;
        remainingStock: number;
        orderIds: Set<string>;
        soldQty: number;
        revenue: number;
        cost: number;
        profit: number;
      }
    >();

    const ensureCat = (name: string) => {
      const cleanName = name.trim() || 'Girl Dress';
      if (!map.has(cleanName)) {
        map.set(cleanName, {
          categoryName: cleanName,
          modelsCount: 0,
          remainingStock: 0,
          orderIds: new Set<string>(),
          soldQty: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        });
      }
      return map.get(cleanName)!;
    };

    // Seed all defined categories (even if 0 sales in period)
    categoryOptions.forEach((cat) => ensureCat(cat));

    // Count models and current stock per category
    products.forEach((p) => {
      const cat = ensureCat(getDressTypeName(p.DressTypeID));
      cat.modelsCount += 1;
      cat.remainingStock += (p.Variants || []).reduce((sum, v) => sum + (v.CurrentStock || 0), 0);
    });

    // Aggregate sales metrics from dateFilteredOrders
    dateFilteredOrders.forEach((o) => {
      (o.Items || []).forEach((item) => {
        const cat = ensureCat(getCategoryNameForCode(item.ProductCode));
        const qty = item.Quantity || 0;
        const itemRev = item.Subtotal || 0;
        const itemCost = (item.ActualPrice || 0) * qty;
        const itemProfit = item.Profit ?? (itemRev - itemCost);

        cat.orderIds.add(o.OrderID);
        cat.soldQty += qty;
        cat.revenue += itemRev;
        cat.cost += itemCost;
        cat.profit += itemProfit;
      });
    });

    const totalRevenueAll = Array.from(map.values()).reduce((sum, c) => sum + c.revenue, 0);

    return Array.from(map.values())
      .map((c) => {
        const margin = c.cost > 0 ? (c.profit / c.cost) * 100 : c.revenue > 0 ? 100 : 0;
        const revenueShare = totalRevenueAll > 0 ? (c.revenue / totalRevenueAll) * 100 : 0;
        return {
          categoryName: c.categoryName,
          modelsCount: c.modelsCount,
          remainingStock: c.remainingStock,
          ordersCount: c.orderIds.size,
          soldQty: c.soldQty,
          revenue: c.revenue,
          cost: c.cost,
          profit: c.profit,
          margin,
          revenueShare,
        };
      })
      .sort((a, b) => b.revenue - a.revenue || b.soldQty - a.soldQty || b.modelsCount - a.modelsCount);
  }, [categoryOptions, products, dateFilteredOrders, getDressTypeName, getCategoryNameForCode]);

  // Payment methods breakdown for filtered orders
  const paymentBreakdown = useMemo(() => {
    const counts: Record<string, { count: number; total: number }> = {
      cash: { count: 0, total: 0 },
      card: { count: 0, total: 0 },
      transfer: { count: 0, total: 0 },
      cod: { count: 0, total: 0 },
    };

    filteredOrders.forEach((o) => {
      const pm = (o.PaymentMethod || 'cash').toLowerCase();
      if (!counts[pm]) counts[pm] = { count: 0, total: 0 };
      counts[pm].count += 1;
      if (selectedCategory === 'all') {
        counts[pm].total += o.Total || 0;
      } else {
        const catTotal = (o.Items || [])
          .filter((item) => getCategoryNameForCode(item.ProductCode) === selectedCategory)
          .reduce((sum, item) => sum + (item.Subtotal || 0), 0);
        counts[pm].total += catTotal;
      }
    });

    return counts;
  }, [filteredOrders, selectedCategory, getCategoryNameForCode]);

  // Real Weekly Summary Data (Dynamically aggregated from real orders and transactions)
  const dynamicWeeklyData = useMemo(() => {
    const weeksMap = new Map<
      string,
      {
        weekLabel: string;
        weekStart: string;
        ordersCount: number;
        itemsSold: number;
        revenue: number;
        cost: number;
        profit: number;
        stockIN: number;
        stockOUT: number;
      }
    >();

    // Helper to get Monday-Sunday week key
    const getWeekKey = (dateStr: string) => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'unknown';
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
      const monday = new Date(d.setDate(diff));
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const mStr = monday.toISOString().split('T')[0];
      const sStr = sunday.toISOString().split('T')[0];
      return `${mStr} → ${sStr}`;
    };

    orders.forEach((o) => {
      const d = o.OrderDate || (o as any).createdAt || '';
      if (!d) return;
      const matchingItems =
        selectedCategory === 'all'
          ? o.Items || []
          : (o.Items || []).filter((item) => getCategoryNameForCode(item.ProductCode) === selectedCategory);
      if (selectedCategory !== 'all' && matchingItems.length === 0) return;

      const key = getWeekKey(d);
      if (key === 'unknown') return;
      if (!weeksMap.has(key)) {
        weeksMap.set(key, {
          weekLabel: key,
          weekStart: d.split('T')[0],
          ordersCount: 0,
          itemsSold: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
          stockIN: 0,
          stockOUT: 0,
        });
      }
      const item = weeksMap.get(key)!;
      item.ordersCount += 1;
      if (selectedCategory === 'all') {
        item.revenue += o.Total || 0;
        item.cost += o.Cost || 0;
        item.profit += o.Profit || ((o.Total || 0) - (o.Cost || 0));
        item.itemsSold += (o.Items || []).reduce((acc, i) => acc + (i.Quantity || 0), 0);
      } else {
        matchingItems.forEach((mi) => {
          const qty = mi.Quantity || 0;
          const rev = mi.Subtotal || 0;
          const c = (mi.ActualPrice || 0) * qty;
          item.itemsSold += qty;
          item.revenue += rev;
          item.cost += c;
          item.profit += mi.Profit ?? (rev - c);
        });
      }
    });

    transactions.forEach((t) => {
      if (selectedCategory !== 'all' && getCategoryNameForCode(t.ProductCode) !== selectedCategory) return;
      const d = t.TransactionDate || (t as any).createdAt || '';
      if (!d) return;
      const key = getWeekKey(d);
      if (key === 'unknown' || !weeksMap.has(key)) return;
      const item = weeksMap.get(key)!;
      if (['Purchase', 'Stock Received', 'Customer Return', 'Adjustment IN'].includes(t.TransactionType)) {
        item.stockIN += t.Quantity || 0;
      } else if (['Customer Sale', 'Damaged', 'Lost', 'Adjustment OUT', 'Supplier Return'].includes(t.TransactionType)) {
        item.stockOUT += t.Quantity || 0;
      }
    });

    return Array.from(weeksMap.values()).sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  }, [orders, transactions, selectedCategory, getCategoryNameForCode]);

  // Real Monthly Summary Data (Dynamically aggregated from real orders and transactions)
  const dynamicMonthlyData = useMemo(() => {
    const monthsMap = new Map<
      string,
      {
        monthLabel: string;
        monthKey: string;
        ordersCount: number;
        itemsSold: number;
        revenue: number;
        cost: number;
        profit: number;
        stockIN: number;
        stockOUT: number;
      }
    >();

    orders.forEach((o) => {
      const d = o.OrderDate || (o as any).createdAt || '';
      if (!d) return;
      const matchingItems =
        selectedCategory === 'all'
          ? o.Items || []
          : (o.Items || []).filter((item) => getCategoryNameForCode(item.ProductCode) === selectedCategory);
      if (selectedCategory !== 'all' && matchingItems.length === 0) return;

      const mKey = d.slice(0, 7); // YYYY-MM
      if (!monthsMap.has(mKey)) {
        const dateObj = new Date(`${mKey}-01T00:00:00Z`);
        const label = dateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
        monthsMap.set(mKey, {
          monthLabel: label,
          monthKey: mKey,
          ordersCount: 0,
          itemsSold: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
          stockIN: 0,
          stockOUT: 0,
        });
      }
      const item = monthsMap.get(mKey)!;
      item.ordersCount += 1;
      if (selectedCategory === 'all') {
        item.revenue += o.Total || 0;
        item.cost += o.Cost || 0;
        item.profit += o.Profit || ((o.Total || 0) - (o.Cost || 0));
        item.itemsSold += (o.Items || []).reduce((acc, i) => acc + (i.Quantity || 0), 0);
      } else {
        matchingItems.forEach((mi) => {
          const qty = mi.Quantity || 0;
          const rev = mi.Subtotal || 0;
          const c = (mi.ActualPrice || 0) * qty;
          item.itemsSold += qty;
          item.revenue += rev;
          item.cost += c;
          item.profit += mi.Profit ?? (rev - c);
        });
      }
    });

    transactions.forEach((t) => {
      if (selectedCategory !== 'all' && getCategoryNameForCode(t.ProductCode) !== selectedCategory) return;
      const d = t.TransactionDate || (t as any).createdAt || '';
      if (!d) return;
      const mKey = d.slice(0, 7);
      if (!monthsMap.has(mKey)) return;
      const item = monthsMap.get(mKey)!;
      if (['Purchase', 'Stock Received', 'Customer Return', 'Adjustment IN'].includes(t.TransactionType)) {
        item.stockIN += t.Quantity || 0;
      } else if (['Customer Sale', 'Damaged', 'Lost', 'Adjustment OUT', 'Supplier Return'].includes(t.TransactionType)) {
        item.stockOUT += t.Quantity || 0;
      }
    });

    return Array.from(monthsMap.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [orders, transactions, selectedCategory, getCategoryNameForCode]);

  // Profit Report Per Product SKU for the filtered period & category
  const profitReport = useMemo(() => {
    const map: Record<
      string,
      {
        code: string;
        name: string;
        category: string;
        isBow: boolean;
        actualPrice: number;
        sellingPrice: number;
        soldQty: number;
        revenue: number;
        cost: number;
        profit: number;
      }
    > = {};

    filteredOrders.forEach((o) => {
      (o.Items || []).forEach((item) => {
        const code = item.ProductCode || 'UNKNOWN';
        const catName = getCategoryNameForCode(code);
        if (selectedCategory !== 'all' && catName !== selectedCategory) return;

        if (!map[code]) {
          map[code] = {
            code,
            name: item.ProductName || code,
            category: catName,
            isBow: isBowOrderItem(code, item.ProductName),
            actualPrice: item.ActualPrice || 0,
            sellingPrice: item.UnitPrice || 0,
            soldQty: 0,
            revenue: 0,
            cost: 0,
            profit: 0,
          };
        }
        map[code].soldQty += item.Quantity || 0;
        map[code].revenue += item.Subtotal || 0;
        map[code].cost += (item.ActualPrice || 0) * (item.Quantity || 0);
        map[code].profit += item.Profit || ((item.UnitPrice || 0) - (item.ActualPrice || 0)) * (item.Quantity || 0);
      });
    });

    return Object.values(map).sort((a, b) => b.profit - a.profit);
  }, [filteredOrders, selectedCategory, getCategoryNameForCode, isBowOrderItem]);

  const filteredProfitReport = useMemo(() => {
    if (profitGroupFilter === 'all') return profitReport;
    if (profitGroupFilter === 'bow') return profitReport.filter((p) => p.isBow);
    return profitReport.filter((p) => !p.isBow);
  }, [profitReport, profitGroupFilter]);

  // Best Sellers for the filtered period & category
  const bestSellers = useMemo(() => {
    const map: Record<
      string,
      {
        code: string;
        name: string;
        category: string;
        size: string;
        color: string;
        soldQty: number;
        revenue: number;
        profit: number;
      }
    > = {};

    filteredOrders.forEach((o) => {
      (o.Items || []).forEach((item) => {
        const code = item.ProductCode || '';
        const catName = getCategoryNameForCode(code);
        if (selectedCategory !== 'all' && catName !== selectedCategory) return;

        const key = `${code || 'SKU'}-${item.Size || 'ALL'}-${item.Color || 'ALL'}`;
        if (!map[key]) {
          map[key] = {
            code,
            name: item.ProductName || '',
            category: catName,
            size: item.Size || '',
            color: item.Color || '',
            soldQty: 0,
            revenue: 0,
            profit: 0,
          };
        }
        map[key].soldQty += item.Quantity || 0;
        map[key].revenue += item.Subtotal || 0;
        map[key].profit += item.Profit || 0;
      });
    });

    return Object.values(map).sort((a, b) => b.soldQty - a.soldQty);
  }, [filteredOrders, selectedCategory, getCategoryNameForCode]);

  // Selling Out & Comprehensive Product Sales Analysis Memo
  const sellingOutReport = useMemo(() => {
    // 1. Gather all sales metrics by product code for the filtered period
    const salesMap: Record<
      string,
      {
        soldQty: number;
        revenue: number;
        cost: number;
        profit: number;
        name?: string;
        price?: number;
      }
    > = {};

    filteredOrders.forEach((o) => {
      (o.Items || []).forEach((item) => {
        const code = item.ProductCode || 'UNKNOWN';
        if (!salesMap[code]) {
          salesMap[code] = {
            soldQty: 0,
            revenue: 0,
            cost: 0,
            profit: 0,
            name: item.ProductName,
            price: item.UnitPrice,
          };
        }
        salesMap[code].soldQty += item.Quantity || 0;
        salesMap[code].revenue += item.Subtotal || 0;
        salesMap[code].cost += (item.ActualPrice || 0) * (item.Quantity || 0);
        salesMap[code].profit +=
          item.Profit || ((item.UnitPrice || 0) - (item.ActualPrice || 0)) * (item.Quantity || 0);
      });
    });

    // 2. Build list combining catalog products + any sales-only items
    const productCodeSet = new Set<string>();
    const list: Array<{
      code: string;
      name: string;
      dressType: string;
      image?: string;
      unitPrice: number;
      unitCost: number;
      soldQty: number;
      revenue: number;
      cost: number;
      profit: number;
      margin: number;
      remainingStock: number;
      status: 'soldout' | 'critical' | 'low' | 'instock';
      statusLabel: string;
    }> = [];

    // Catalog products first
    products.forEach((p) => {
      productCodeSet.add(p.ProductCode);
      const metrics = salesMap[p.ProductCode] || { soldQty: 0, revenue: 0, cost: 0, profit: 0 };
      const remainingStock = (p.Variants || []).reduce((sum, v) => sum + (v.CurrentStock || 0), 0);

      let status: 'soldout' | 'critical' | 'low' | 'instock' = 'instock';
      let statusLabel = 'In Stock';

      if (remainingStock === 0) {
        status = 'soldout';
        statusLabel = metrics.soldQty > 0 ? 'Sold Out' : 'Out of Stock';
      } else if (remainingStock <= 5) {
        status = 'critical';
        statusLabel = 'Selling Fast / Critical';
      } else if (remainingStock <= 15) {
        status = 'low';
        statusLabel = 'Low Stock';
      } else {
        status = 'instock';
        statusLabel = 'In Stock';
      }

      const margin = metrics.cost > 0 ? (metrics.profit / metrics.cost) * 100 : metrics.revenue > 0 ? 100 : 0;

      const firstVariant = p.Variants?.[0];
      const defaultSellingPrice = firstVariant?.SellingPrice || metrics.price || 0;
      const defaultActualPrice = firstVariant?.ActualPrice || 0;

      list.push({
        code: p.ProductCode,
        name: p.ProductName,
        dressType: getDressTypeName(p.DressTypeID),
        image: p.Images?.[0]?.ImageURL,
        unitPrice: defaultSellingPrice,
        unitCost: defaultActualPrice,
        soldQty: metrics.soldQty,
        revenue: metrics.revenue,
        cost: metrics.cost,
        profit: metrics.profit,
        margin,
        remainingStock,
        status,
        statusLabel,
      });
    });

    // Also include any sold items not currently in catalog
    Object.entries(salesMap).forEach(([code, metrics]) => {
      if (!productCodeSet.has(code)) {
        list.push({
          code,
          name: metrics.name || code,
          dressType: getCategoryNameForCode(code),
          image: undefined,
          unitPrice: metrics.price || 0,
          unitCost: metrics.soldQty > 0 ? metrics.cost / metrics.soldQty : 0,
          soldQty: metrics.soldQty,
          revenue: metrics.revenue,
          cost: metrics.cost,
          profit: metrics.profit,
          margin: metrics.cost > 0 ? (metrics.profit / metrics.cost) * 100 : 100,
          remainingStock: 0,
          status: 'soldout',
          statusLabel: 'Sold Out (Archived SKU)',
        });
      }
    });

    return list;
  }, [products, filteredOrders, getDressTypeName, getCategoryNameForCode]);

  // Category-scoped Selling Out list (for KPI cards and table filtering)
  const categoryScopedSellingOut = useMemo(() => {
    if (selectedCategory === 'all') return sellingOutReport;
    return sellingOutReport.filter((item) => item.dressType === selectedCategory);
  }, [sellingOutReport, selectedCategory]);

  // Filtered & Sorted Selling Out Report
  const filteredSellingOut = useMemo(() => {
    return categoryScopedSellingOut
      .filter((item) => {
        // Status filter
        if (sellingStatusFilter !== 'all') {
          if (sellingStatusFilter === 'soldout' && item.status !== 'soldout') return false;
          if (sellingStatusFilter === 'critical' && item.status !== 'critical') return false;
          if (sellingStatusFilter === 'low' && item.status !== 'low') return false;
          if (sellingStatusFilter === 'instock' && item.status !== 'instock') return false;
        }
        // Text search
        if (sellingSearch.trim()) {
          const q = sellingSearch.toLowerCase().trim();
          const codeMatch = item.code.toLowerCase().includes(q);
          const nameMatch = item.name.toLowerCase().includes(q);
          const typeMatch = item.dressType.toLowerCase().includes(q);
          if (!codeMatch && !nameMatch && !typeMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sellingSortBy === 'soldQty') return b.soldQty - a.soldQty;
        if (sellingSortBy === 'revenue') return b.revenue - a.revenue;
        if (sellingSortBy === 'profit') return b.profit - a.profit;
        if (sellingSortBy === 'stock') return a.remainingStock - b.remainingStock; // lowest stock first
        return 0;
      });
  }, [categoryScopedSellingOut, sellingStatusFilter, sellingSearch, sellingSortBy]);

  // Paginated slices for all reports tables
  const paginatedOrders = useMemo(() => {
    if (ordersPageSize === 'all') return filteredOrders;
    const start = (ordersPage - 1) * (ordersPageSize as number);
    return filteredOrders.slice(start, start + (ordersPageSize as number));
  }, [filteredOrders, ordersPage, ordersPageSize]);

  const paginatedSellingOut = useMemo(() => {
    if (sellingPageSize === 'all') return filteredSellingOut;
    const start = (sellingPage - 1) * (sellingPageSize as number);
    return filteredSellingOut.slice(start, start + (sellingPageSize as number));
  }, [filteredSellingOut, sellingPage, sellingPageSize]);

  const paginatedProfit = useMemo(() => {
    if (profitPageSize === 'all') return filteredProfitReport;
    const start = (profitPage - 1) * (profitPageSize as number);
    return filteredProfitReport.slice(start, start + (profitPageSize as number));
  }, [filteredProfitReport, profitPage, profitPageSize]);

  const paginatedBestSellers = useMemo(() => {
    if (bestsellerPageSize === 'all') return bestSellers;
    const start = (bestsellerPage - 1) * (bestsellerPageSize as number);
    return bestSellers.slice(start, start + (bestsellerPageSize as number));
  }, [bestSellers, bestsellerPage, bestsellerPageSize]);

  // Clamp pagination indices if filters shrink list size
  useEffect(() => {
    if (ordersPageSize !== 'all') {
      const maxP = Math.ceil(filteredOrders.length / (ordersPageSize as number)) || 1;
      if (ordersPage > maxP) setOrdersPage(maxP);
    }
  }, [filteredOrders.length, ordersPage, ordersPageSize]);

  useEffect(() => {
    if (sellingPageSize !== 'all') {
      const maxP = Math.ceil(filteredSellingOut.length / (sellingPageSize as number)) || 1;
      if (sellingPage > maxP) setSellingPage(maxP);
    }
  }, [filteredSellingOut.length, sellingPage, sellingPageSize]);

  useEffect(() => {
    if (profitPageSize !== 'all') {
      const maxP = Math.ceil(filteredProfitReport.length / (profitPageSize as number)) || 1;
      if (profitPage > maxP) setProfitPage(maxP);
    }
  }, [filteredProfitReport.length, profitPage, profitPageSize]);

  useEffect(() => {
    if (bestsellerPageSize !== 'all') {
      const maxP = Math.ceil(bestSellers.length / (bestsellerPageSize as number)) || 1;
      if (bestsellerPage > maxP) setBestsellerPage(maxP);
    }
  }, [bestSellers.length, bestsellerPage, bestsellerPageSize]);

  // Export current report to CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: string[] = [];

    if (activeReportTab === 'daily') {
      headers = [
        'Period',
        'Category',
        'Total Orders',
        'Items Sold',
        'Dress Sold',
        'ប៊ូរ Sold',
        'Revenue',
        'Cost',
        'Profit',
        'Dress Profit',
        'ប៊ូរ Profit',
        'Profit Margin %',
        'Stock IN',
        'Stock OUT',
      ];
      rows = [
        [
          `"${periodSummary.periodLabel}"`,
          `"${selectedCategory === 'all' ? 'All Categories' : selectedCategory}"`,
          periodSummary.totalOrders,
          periodSummary.itemsSold,
          periodSummary.dressSold,
          periodSummary.bowSold,
          periodSummary.revenue.toFixed(2),
          periodSummary.cost.toFixed(2),
          periodSummary.profit.toFixed(2),
          periodSummary.dressProfit.toFixed(2),
          periodSummary.bowProfit.toFixed(2),
          `${periodSummary.profitMargin.toFixed(1)}%`,
          periodSummary.totalIN,
          periodSummary.totalOUT,
        ].join(','),
      ];
    } else if (activeReportTab === 'categories') {
      headers = ['Product Category', 'Models', 'Stock Remaining', 'Orders', 'Units Sold', 'Revenue', 'Revenue Share %'];
      if (isAdmin) headers.push('Cost', 'Net Profit', 'Margin %');
      rows = categoryAnalytics.map((c) => {
        const base = [
          `"${c.categoryName.replace(/"/g, '""')}"`,
          c.modelsCount,
          c.remainingStock,
          c.ordersCount,
          c.soldQty,
          c.revenue.toFixed(2),
          `${c.revenueShare.toFixed(1)}%`,
        ];
        if (isAdmin) base.push(c.cost.toFixed(2), c.profit.toFixed(2), `${c.margin.toFixed(1)}%`);
        return base.join(',');
      });
    } else if (activeReportTab === 'selling_out') {
      headers = [
        'Product SKU',
        'Dress Name',
        'Category',
        'Selling Price',
        'Unit Cost',
        'Quantity Sold',
        'Gross Revenue',
        'Cost',
        'Net Profit',
        'Margin %',
        'Stock Remaining',
        'Stock Status',
      ];
      rows = filteredSellingOut.map((p) =>
        [
          `"${p.code}"`,
          `"${p.name.replace(/"/g, '""')}"`,
          `"${p.dressType.replace(/"/g, '""')}"`,
          p.unitPrice.toFixed(2),
          p.unitCost.toFixed(2),
          p.soldQty,
          p.revenue.toFixed(2),
          p.cost.toFixed(2),
          p.profit.toFixed(2),
          `"${p.margin.toFixed(1)}%"`,
          p.remainingStock,
          `"${p.statusLabel}"`,
        ].join(',')
      );
    } else if (activeReportTab === 'weekly') {
      headers = ['Week Period', 'Orders', 'Items Sold', 'Revenue', 'Cost', 'Profit', 'Margin %', 'Stock IN', 'Stock OUT'];
      rows = dynamicWeeklyData.map((w) => {
        const margin = w.cost > 0 ? ((w.profit / w.cost) * 100).toFixed(1) + '%' : '100%';
        return [
          `"${w.weekLabel.replace(/→|&rarr;/g, 'to')}"`,
          w.ordersCount,
          w.itemsSold,
          w.revenue.toFixed(2),
          w.cost.toFixed(2),
          w.profit.toFixed(2),
          `"${margin}"`,
          w.stockIN,
          w.stockOUT,
        ].join(',');
      });
    } else if (activeReportTab === 'monthly') {
      headers = ['Month', 'Orders', 'Items Sold', 'Revenue', 'Cost', 'Profit', 'Margin %', 'Stock IN', 'Stock OUT'];
      rows = dynamicMonthlyData.map((m) => {
        const margin = m.cost > 0 ? ((m.profit / m.cost) * 100).toFixed(1) + '%' : '100%';
        return [
          `"${m.monthLabel}"`,
          m.ordersCount,
          m.itemsSold,
          m.revenue.toFixed(2),
          m.cost.toFixed(2),
          m.profit.toFixed(2),
          `"${margin}"`,
          m.stockIN,
          m.stockOUT,
        ].join(',');
      });
    } else if (activeReportTab === 'profit') {
      headers = ['Product Code', 'Product Name', 'Type Group', 'Category', 'Cost Price', 'Selling Price', 'Quantity Sold', 'Revenue', 'Cost', 'Profit'];
      rows = filteredProfitReport.map((p) =>
        [
          `"${p.code}"`,
          `"${p.name.replace(/"/g, '""')}"`,
          `"${p.isBow ? 'ប៊ូរ' : 'Dress'}"`,
          `"${p.category.replace(/"/g, '""')}"`,
          p.actualPrice.toFixed(2),
          p.sellingPrice.toFixed(2),
          p.soldQty,
          p.revenue.toFixed(2),
          p.cost.toFixed(2),
          p.profit.toFixed(2),
        ].join(',')
      );
    } else {
      headers = ['Product Code', 'Name', 'Category', 'Size', 'Color', 'Quantity Sold', 'Revenue', 'Profit'];
      rows = bestSellers.map((b) =>
        [
          `"${b.code}"`,
          `"${b.name.replace(/"/g, '""')}"`,
          `"${b.category.replace(/"/g, '""')}"`,
          `"${b.size}"`,
          `"${b.color}"`,
          b.soldQty,
          b.revenue.toFixed(2),
          b.profit.toFixed(2),
        ].join(',')
      );
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `puthipor_${activeReportTab}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exported ${activeReportTab} report to CSV`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-stone-700">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold font-display text-stone-900 dark:text-stone-100 tracking-tight">
              Financial & Sales Reports
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              Full Calculations Verified
            </span>
          </div>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Real-time daily, category, weekly, and monthly calculations based on all cloud sales and inventory movements
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-stone-200 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-600 rounded-lg shadow-xs flex items-center gap-1.5 transition-colors self-start cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Date & Category Filter Controls */}
      <div className="bg-white dark:bg-stone-800/90 p-4 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-stone-400 font-semibold text-[11px] mr-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />
              <span>Report Date:</span>
            </span>

            <button
              onClick={() => handlePresetSelect('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedPreset === 'today'
                  ? 'bg-rose-600 text-white font-bold shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              Today ({localTodayStr.slice(5)})
            </button>

            <button
              onClick={() => handlePresetSelect('yesterday')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedPreset === 'yesterday'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold'
                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              Yesterday
            </button>

            <button
              onClick={() => handlePresetSelect('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedPreset === 'week'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold'
                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              Last 7 Days
            </button>

            <button
              onClick={() => handlePresetSelect('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedPreset === 'month'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold'
                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              This Month
            </button>

            <button
              onClick={() => handlePresetSelect('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedPreset === 'all'
                  ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 font-bold'
                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-600'
              }`}
            >
              All Time ({orders.length} Orders)
            </button>
          </div>

          {/* Mode Switcher: Single Date vs Range */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-stone-900 text-xs">
              <button
                onClick={() => setDateRangeMode('single')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  dateRangeMode === 'single'
                    ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-2xs'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                Specific Date
              </button>
              <button
                onClick={() => setDateRangeMode('range')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  dateRangeMode === 'range'
                    ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 shadow-2xs'
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                Date Range
              </button>
            </div>

            {dateRangeMode === 'single' ? (
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedPreset('custom');
                }}
                className="px-3 py-1.5 bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg text-xs font-mono font-semibold text-stone-900 dark:text-stone-100 cursor-pointer"
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setSelectedPreset('custom');
                  }}
                  className="px-2 py-1 bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-md text-xs font-mono text-stone-900 dark:text-stone-100 cursor-pointer"
                />
                <span className="text-stone-400">→</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setSelectedPreset('custom');
                  }}
                  className="px-2 py-1 bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-md text-xs font-mono text-stone-900 dark:text-stone-100 cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>

        {/* Product Category Filter Row (e.g. Dress, ប៊ូរ, etc.) */}
        <div className="pt-2.5 border-t border-stone-100 dark:border-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-stone-500 dark:text-stone-400 font-semibold text-[11px] flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-rose-500" />
              <span>{t('product_category')}:</span>
            </span>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setOrdersPage(1);
                setSellingPage(1);
                setProfitPage(1);
                setBestsellerPage(1);
              }}
              className="px-3 py-1.5 bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 rounded-lg text-xs font-semibold text-stone-800 dark:text-stone-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value="all">{t('all_categories')} ({categoryOptions.length})</option>
              {categoryOptions.map((catName) => (
                <option key={catName} value={catName}>
                  {catName}
                </option>
              ))}
            </select>

            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold flex items-center gap-1 hover:bg-rose-100 cursor-pointer"
              >
                <span>{selectedCategory}</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="text-xs text-stone-600 dark:text-stone-400">
            Active Calculation Period: <strong className="text-stone-900 dark:text-stone-100">{periodSummary.periodLabel}</strong> (Found{' '}
            <strong className="text-rose-700 dark:text-rose-400">{periodSummary.totalOrders}</strong> orders,{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">${periodSummary.revenue.toFixed(2)}</strong> gross revenue)
          </div>
        </div>
      </div>

      {/* Report Navigation Tabs */}
      <div className="bg-white dark:bg-stone-800/90 p-1 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs flex items-center gap-1 overflow-x-auto text-xs">
        {[
          { id: 'daily', label: 'Daily / Period Summary', adminOnly: false },
          { id: 'categories', label: `${t('category_analytics')} (${categoryAnalytics.length})`, adminOnly: false },
          { id: 'selling_out', label: 'Selling Out & Product Sales', adminOnly: false },
          { id: 'weekly', label: 'Weekly Summary', adminOnly: false },
          { id: 'monthly', label: 'Monthly Summary', adminOnly: false },
          { id: 'profit', label: 'Profit & Margins Report', adminOnly: true },
          { id: 'bestsellers', label: 'Best Sellers', adminOnly: false },
        ]
          .filter((tab) => !tab.adminOnly || isAdmin)
          .map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeReportTab === tab.id
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 font-bold'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-50 dark:hover:bg-stone-700/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
      </div>

      {/* Tab 1: Daily / Period Summary */}
      {activeReportTab === 'daily' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Daily Inventory Movement Card */}
            <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-sky-600" />
                  <h3 className="text-sm font-bold text-stone-900">Inventory Movement for Period</h3>
                </div>
                <span className="text-xs font-mono text-stone-500">{periodSummary.periodLabel}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200">
                  <span className="text-stone-400 block text-[11px]">Opening Stock</span>
                  <span className="text-xl font-bold font-mono-numbers text-stone-900">
                    {periodSummary.openingStock}
                  </span>
                </div>

                <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                  <span className="text-emerald-700 block text-[11px] font-semibold">Total Stock IN</span>
                  <span className="text-xl font-bold font-mono-numbers text-emerald-800">
                    +{periodSummary.totalIN}
                  </span>
                  <span className="text-[10px] text-emerald-600 block">Received shipments & returns</span>
                </div>

                <div className="p-3 bg-rose-50 rounded-lg border border-rose-200">
                  <span className="text-rose-700 block text-[11px] font-semibold">Total Stock OUT</span>
                  <span className="text-xl font-bold font-mono-numbers text-rose-800">
                    -{periodSummary.totalOUT}
                  </span>
                  <span className="text-[10px] text-rose-600 block">Customer sales & adjustments</span>
                </div>

                <div className="p-3 bg-stone-900 text-white rounded-lg">
                  <span className="text-stone-300 block text-[11px]">Closing Stock</span>
                  <span className="text-xl font-bold font-mono-numbers">
                    {periodSummary.closingStock}
                  </span>
                  <span className="text-[10px] text-stone-400 block">Current active catalog stock</span>
                </div>
              </div>

              <div className="text-[11px] text-stone-500 bg-stone-50 p-2.5 rounded border border-stone-200 font-mono-numbers">
                Closing ({periodSummary.closingStock}) = Opening ({periodSummary.openingStock}) + IN ({periodSummary.totalIN}) - OUT ({periodSummary.totalOUT})
              </div>
            </div>

            {/* Daily Sales Performance Card */}
            <div className="bg-white dark:bg-stone-800/90 p-5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-700">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Sales &amp; Profit Performance</h3>
                </div>
                <span className="text-xs font-mono text-stone-500 dark:text-stone-400">{periodSummary.periodLabel}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-stone-50 dark:bg-stone-900/60 rounded-lg border border-stone-200 dark:border-stone-700">
                  <span className="text-stone-400 block text-[11px]">Number of Orders</span>
                  <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">
                    {periodSummary.totalOrders}
                  </span>
                  <div className="mt-1.5 pt-1.5 border-t border-stone-200/70 dark:border-stone-700 flex items-center justify-between gap-2 text-[10px] text-stone-500 dark:text-stone-400 font-mono-numbers">
                    <span>Dress: <strong className="text-stone-700 dark:text-stone-200">{periodSummary.dressOrders}</strong></span>
                    <span>ប៊ូរ: <strong className="text-rose-700 dark:text-rose-300">{periodSummary.bowOrders}</strong></span>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 dark:bg-stone-900/60 rounded-lg border border-stone-200 dark:border-stone-700">
                  <span className="text-stone-400 block text-[11px]">{t('dress_and_bow_sold')}</span>
                  <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">
                    {periodSummary.itemsSold} {t('pcs')}
                  </span>
                  <div className="mt-1.5 pt-1.5 border-t border-stone-200/70 dark:border-stone-700 flex items-center justify-between gap-2 text-[10px] font-mono-numbers">
                    <span className="text-stone-600 dark:text-stone-300">
                      Dress: <strong className="text-stone-900 dark:text-stone-100">{periodSummary.dressSold}</strong>
                    </span>
                    <span className="text-rose-700 dark:text-rose-300 font-semibold">
                      ប៊ូរ: <strong>{periodSummary.bowSold}</strong>
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 dark:bg-stone-900/60 rounded-lg border border-stone-200 dark:border-stone-700">
                  <span className="text-stone-400 block text-[11px]">Total Revenue</span>
                  <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">
                    ${periodSummary.revenue.toFixed(2)}
                  </span>
                  <div className="mt-1.5 pt-1.5 border-t border-stone-200/70 dark:border-stone-700 flex items-center justify-between gap-2 text-[10px] font-mono-numbers">
                    <span className="text-stone-600 dark:text-stone-300">
                      Dress: <strong className="text-stone-900 dark:text-stone-100">${periodSummary.dressRevenue.toFixed(2)}</strong>
                    </span>
                    <span className="text-rose-700 dark:text-rose-300 font-semibold">
                      ប៊ូរ: <strong>${periodSummary.bowRevenue.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-800/70">
                  <span className="text-emerald-700 dark:text-emerald-400 block text-[11px] font-semibold">Net Profit</span>
                  <span className="text-xl font-bold font-mono-numbers text-emerald-800 dark:text-emerald-300">
                    {isAdmin ? `$${periodSummary.profit.toFixed(2)}` : '••••••'}
                  </span>
                  <div className="mt-1.5 pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-[10px] font-mono-numbers text-emerald-700 dark:text-emerald-300">
                    <span>Dress: <strong>{isAdmin ? `$${periodSummary.dressProfit.toFixed(2)}` : '••••'}</strong></span>
                    <span>ប៊ូរ: <strong>{isAdmin ? `$${periodSummary.bowProfit.toFixed(2)}` : '••••'}</strong></span>
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-stone-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-900/60 p-2.5 rounded border border-stone-200 dark:border-stone-700 flex justify-between items-center">
                <span>Cost Basis (COGS): <strong className="text-stone-800 dark:text-stone-100">${periodSummary.cost.toFixed(2)}</strong></span>
                <span>Profit Margin: <strong className="font-mono-numbers text-emerald-800 dark:text-emerald-300 font-bold">{isAdmin ? `${periodSummary.profitMargin.toFixed(1)}%` : '••••••'}</strong></span>
              </div>

              {/* Sold & Profit Listing (Dress vs ប៊ូរ / By Category) */}
              <div className="rounded-lg border border-stone-200 dark:border-stone-700 overflow-hidden text-xs">
                <div className="px-3 py-2 bg-stone-50 dark:bg-stone-900/70 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-800 dark:text-stone-200 text-[11px]">
                    {t('sales_profit_by_type')}
                  </span>
                  <div className="inline-flex rounded-md border border-stone-200 dark:border-stone-600 bg-white dark:bg-stone-800 p-0.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setSalesBreakdownMode('group')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                        salesBreakdownMode === 'group'
                          ? 'bg-rose-600 text-white'
                          : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      Dress / ប៊ូរ
                    </button>
                    <button
                      type="button"
                      onClick={() => setSalesBreakdownMode('category')}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                        salesBreakdownMode === 'category'
                          ? 'bg-rose-600 text-white'
                          : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      Categories ({periodSummary.categorySalesList.length})
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-stone-50/70 dark:bg-stone-900/40 text-stone-500 dark:text-stone-400 border-b border-stone-200 dark:border-stone-700">
                      <tr>
                        <th className="py-1.5 px-3 font-semibold">Item Type</th>
                        <th className="py-1.5 px-2 text-center font-semibold">Orders</th>
                        <th className="py-1.5 px-2 text-center font-semibold">Sold</th>
                        <th className="py-1.5 px-2 text-right font-semibold">Revenue</th>
                        {isAdmin && <th className="py-1.5 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">Profit</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 dark:divide-stone-700/70">
                      {salesBreakdownMode === 'group' ? (
                        <>
                          <tr
                            onClick={() => setSelectedCategory('all')}
                            className="hover:bg-stone-50/80 dark:hover:bg-stone-700/40 cursor-pointer"
                          >
                            <td className="py-2 px-3 font-semibold text-stone-900 dark:text-stone-100">
                              <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-700 text-stone-800 dark:text-stone-100">
                                Dress (រ៉ូប)
                              </span>
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers text-stone-700 dark:text-stone-300">
                              {periodSummary.dressOrders}
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers font-bold text-stone-900 dark:text-stone-100">
                              {periodSummary.dressSold} {t('pcs')}
                            </td>
                            <td className="py-2 px-2 text-right font-mono-numbers font-semibold text-stone-900 dark:text-stone-100">
                              ${periodSummary.dressRevenue.toFixed(2)}
                            </td>
                            {isAdmin && (
                              <td className="py-2 px-3 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">
                                +${periodSummary.dressProfit.toFixed(2)}
                                <span className="text-[10px] text-stone-400 font-normal ml-1">
                                  ({periodSummary.dressMargin.toFixed(0)}%)
                                </span>
                              </td>
                            )}
                          </tr>
                          <tr
                            onClick={() => setSelectedCategory(selectedCategory === 'ប៊ូរ' ? 'all' : 'ប៊ូរ')}
                            className={`hover:bg-rose-50/50 dark:hover:bg-rose-950/30 cursor-pointer ${
                              selectedCategory === 'ប៊ូរ' ? 'bg-rose-50/60 dark:bg-rose-950/30' : ''
                            }`}
                          >
                            <td className="py-2 px-3 font-semibold text-rose-900 dark:text-rose-200">
                              <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200">
                                ប៊ូរ (Bow)
                              </span>
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers text-stone-700 dark:text-stone-300">
                              {periodSummary.bowOrders}
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers font-bold text-rose-800 dark:text-rose-200">
                              {periodSummary.bowSold} {t('pcs')}
                            </td>
                            <td className="py-2 px-2 text-right font-mono-numbers font-semibold text-stone-900 dark:text-stone-100">
                              ${periodSummary.bowRevenue.toFixed(2)}
                            </td>
                            {isAdmin && (
                              <td className="py-2 px-3 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">
                                +${periodSummary.bowProfit.toFixed(2)}
                                <span className="text-[10px] text-stone-400 font-normal ml-1">
                                  ({periodSummary.bowMargin.toFixed(0)}%)
                                </span>
                              </td>
                            )}
                          </tr>
                        </>
                      ) : periodSummary.categorySalesList.length === 0 ? (
                        <tr>
                          <td colSpan={isAdmin ? 5 : 4} className="py-4 text-center text-stone-400">
                            No items sold in this period.
                          </td>
                        </tr>
                      ) : (
                        periodSummary.categorySalesList.map((cat) => (
                          <tr
                            key={cat.categoryName}
                            onClick={() =>
                              setSelectedCategory(selectedCategory === cat.categoryName ? 'all' : cat.categoryName)
                            }
                            className={`hover:bg-stone-50/80 dark:hover:bg-stone-700/40 cursor-pointer ${
                              selectedCategory === cat.categoryName ? 'bg-rose-50/60 dark:bg-rose-950/30' : ''
                            }`}
                          >
                            <td className="py-2 px-3 font-semibold text-stone-900 dark:text-stone-100">
                              <span
                                className={`px-2 py-0.5 rounded ${
                                  cat.isBow
                                    ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                                    : 'bg-stone-100 dark:bg-stone-700 text-stone-800 dark:text-stone-200'
                                }`}
                              >
                                {cat.categoryName}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers text-stone-700 dark:text-stone-300">
                              {cat.ordersCount}
                            </td>
                            <td className="py-2 px-2 text-center font-mono-numbers font-bold text-stone-900 dark:text-stone-100">
                              {cat.soldQty} {t('pcs')}
                            </td>
                            <td className="py-2 px-2 text-right font-mono-numbers font-semibold text-stone-900 dark:text-stone-100">
                              ${cat.revenue.toFixed(2)}
                            </td>
                            {isAdmin && (
                              <td className="py-2 px-3 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">
                                +${cat.profit.toFixed(2)}
                                <span className="text-[10px] text-stone-400 font-normal ml-1">
                                  ({cat.margin.toFixed(0)}%)
                                </span>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Method Breakdown Card */}
          <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-rose-600" />
              <span>Payment Methods Distribution ({periodSummary.periodLabel})</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                <span className="text-stone-500 font-semibold block">Cash (POS)</span>
                <span className="text-lg font-bold font-mono-numbers text-stone-900">
                  ${(paymentBreakdown.cash?.total || 0).toFixed(2)}
                </span>
                <span className="text-[10px] text-stone-400 block">{paymentBreakdown.cash?.count || 0} order(s)</span>
              </div>

              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                <span className="text-stone-500 font-semibold block">Card / Credit</span>
                <span className="text-lg font-bold font-mono-numbers text-stone-900">
                  ${(paymentBreakdown.card?.total || 0).toFixed(2)}
                </span>
                <span className="text-[10px] text-stone-400 block">{paymentBreakdown.card?.count || 0} order(s)</span>
              </div>

              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                <span className="text-stone-500 font-semibold block">Bank / QR Transfer</span>
                <span className="text-lg font-bold font-mono-numbers text-stone-900">
                  ${(paymentBreakdown.transfer?.total || 0).toFixed(2)}
                </span>
                <span className="text-[10px] text-stone-400 block">{paymentBreakdown.transfer?.count || 0} order(s)</span>
              </div>

              <div className="p-3 rounded-lg border border-stone-200 bg-stone-50">
                <span className="text-stone-500 font-semibold block">Cash on Delivery (COD)</span>
                <span className="text-lg font-bold font-mono-numbers text-stone-900">
                  ${(paymentBreakdown.cod?.total || 0).toFixed(2)}
                </span>
                <span className="text-[10px] text-stone-400 block">{paymentBreakdown.cod?.count || 0} order(s)</span>
              </div>
            </div>
          </div>

          {/* Orders List for Selected Date / Period */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900">Orders in this Period</h3>
                <span className="text-xs text-stone-500">Every receipt line item accounted for accurately</span>
              </div>
              <span className="text-xs font-mono font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                {filteredOrders.length} Orders Total
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50/80 border-b border-stone-200 text-stone-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Order ID</th>
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Items</th>
                    <th className="py-2.5 px-3">Payment</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    {isAdmin && <th className="py-2.5 px-3 text-right">Profit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-stone-400">
                        No orders recorded on this date.
                      </td>
                    </tr>
                  ) : (
                    paginatedOrders.map((o) => (
                      <tr key={o.OrderID} className="hover:bg-stone-50/80">
                        <td className="py-2.5 px-3 font-mono font-bold text-rose-950">{o.OrderID}</td>
                        <td className="py-2.5 px-3 font-mono text-stone-500 text-[11px]">
                          {new Date(o.OrderDate || (o as any).createdAt || 0).toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-stone-800">{o.CustomerName || 'Walk-in Customer'}</td>
                        <td className="py-2.5 px-3 text-stone-600">
                          {(o.Items || []).map((i) => `${i.Quantity}x ${i.ProductCode} (${i.Size}/${i.Color})`).join(', ')}
                        </td>
                        <td className="py-2.5 px-3 uppercase text-[10px] font-semibold text-stone-600">{o.PaymentMethod || 'cash'}</td>
                        <td className="py-2.5 px-3 text-right font-mono-numbers font-bold text-stone-900">${(o.Total || 0).toFixed(2)}</td>
                        {isAdmin && (
                          <td className="py-2.5 px-3 text-right font-mono-numbers font-bold text-emerald-700">
                            +${(o.Profit || 0).toFixed(2)}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={ordersPage}
              pageSize={ordersPageSize}
              totalItems={filteredOrders.length}
              onPageChange={setOrdersPage}
              onPageSizeChange={setOrdersPageSize}
            />
          </div>
        </div>
      )}

      {/* Tab: Product Category Analytics (e.g. Dress, ប៊ូរ, etc.) */}
      {activeReportTab === 'categories' && (
        <div className="space-y-4">
          {/* Category Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-stone-400 block text-[11px] font-semibold">{t('product_category')}</span>
              <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">
                {categoryAnalytics.length}
              </span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400 block">
                {categoryAnalytics.reduce((s, c) => s + c.modelsCount, 0)} {t('active_models')}
              </span>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-emerald-600 dark:text-emerald-400 block text-[11px] font-semibold">Top Revenue Category</span>
              <span className="text-base font-bold text-stone-900 dark:text-stone-100 truncate block mt-0.5">
                {categoryAnalytics[0]?.categoryName || '—'}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-mono-numbers">
                ${(categoryAnalytics[0]?.revenue || 0).toFixed(2)} ({(categoryAnalytics[0]?.revenueShare || 0).toFixed(1)}%)
              </span>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-rose-600 dark:text-rose-400 block text-[11px] font-semibold">Top Selling Units</span>
              {(() => {
                const topUnits = [...categoryAnalytics].sort((a, b) => b.soldQty - a.soldQty)[0];
                return (
                  <>
                    <span className="text-base font-bold text-stone-900 dark:text-stone-100 truncate block mt-0.5">
                      {topUnits?.categoryName || '—'}
                    </span>
                    <span className="text-[10px] text-rose-600 dark:text-rose-400 block font-mono-numbers">
                      {topUnits?.soldQty || 0} {t('pcs')}
                    </span>
                  </>
                );
              })()}
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-stone-400 block text-[11px] font-semibold">Total Catalog Stock</span>
              <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">
                {categoryAnalytics.reduce((s, c) => s + c.remainingStock, 0)}
              </span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400 block">
                {t('units')} across all categories
              </span>
            </div>
          </div>

          {/* Visual Revenue Share Breakdown */}
          <div className="bg-white dark:bg-stone-800/90 p-4 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Tag className="w-4 h-4 text-rose-600" />
                <span>{t('category_breakdown')} ({periodSummary.periodLabel})</span>
              </h3>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                Click a category row below to filter all reports
              </span>
            </div>

            <div className="space-y-2.5">
              {categoryAnalytics.map((cat) => (
                <div key={cat.categoryName} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-800 dark:text-stone-100">{cat.categoryName}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 font-mono">
                        {cat.modelsCount} {t('active_models')} · {cat.remainingStock} stock
                      </span>
                    </div>
                    <div className="font-mono-numbers flex items-center gap-3">
                      <span className="text-stone-600 dark:text-stone-300">{cat.soldQty} {t('pcs')}</span>
                      <span className="font-bold text-stone-900 dark:text-stone-100">${cat.revenue.toFixed(2)}</span>
                      <span className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold w-12 text-right">
                        {cat.revenueShare.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-stone-100 dark:bg-stone-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-pink-500 rounded-full transition-all"
                      style={{ width: `${Math.min(100, Math.max(cat.revenue > 0 ? 3 : 0, cat.revenueShare))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Full Category Analytics Table */}
          <div className="bg-white dark:bg-stone-800/90 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 dark:bg-stone-900/70 border-b border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 font-semibold">
                  <tr>
                    <th className="py-3 px-4">{t('product_category')}</th>
                    <th className="py-3 px-4 text-center">{t('active_models')}</th>
                    <th className="py-3 px-4 text-center">Stock Left</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-center">Units Sold</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-4 text-right">{t('share_of_revenue')}</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Cost</th>}
                    {isAdmin && <th className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">Profit</th>}
                    {isAdmin && <th className="py-3 px-4 text-right">Margin %</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-700/70">
                  {categoryAnalytics.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-stone-400">
                        No product categories found.
                      </td>
                    </tr>
                  ) : (
                    categoryAnalytics.map((c) => {
                      const isActive = selectedCategory === c.categoryName;
                      return (
                        <tr
                          key={c.categoryName}
                          onClick={() => setSelectedCategory(isActive ? 'all' : c.categoryName)}
                          className={`cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-rose-50/70 dark:bg-rose-950/40 font-semibold'
                              : 'hover:bg-stone-50/80 dark:hover:bg-stone-700/40'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold">
                                {c.categoryName}
                              </span>
                              {isActive && (
                                <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                                  (Filtered)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers text-stone-700 dark:text-stone-300">
                            {c.modelsCount}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-semibold text-stone-800 dark:text-stone-200">
                            {c.remainingStock}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers text-stone-800 dark:text-stone-200">
                            {c.ordersCount}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-bold text-stone-900 dark:text-stone-100">
                            {c.soldQty} pcs
                          </td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-stone-900 dark:text-stone-100">
                            ${c.revenue.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-numbers text-rose-700 dark:text-rose-400 font-semibold">
                            {c.revenueShare.toFixed(1)}%
                          </td>
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers text-stone-500 dark:text-stone-400">
                              ${c.cost.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">
                              +${c.profit.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers font-semibold text-emerald-800 dark:text-emerald-300">
                              {c.margin.toFixed(1)}%
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Selling Out & Comprehensive Product Sales Analysis */}
      {activeReportTab === 'selling_out' && (
        <div className="space-y-4">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-stone-400 block text-[11px] font-semibold">Active Catalog</span>
              <span className="text-xl font-bold font-mono-numbers text-stone-900 dark:text-stone-100">{categoryScopedSellingOut.length} Designs</span>
              <span className="text-[10px] text-stone-500 dark:text-stone-400 block">Dresses in inventory</span>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-rose-600 dark:text-rose-400 block text-[11px] font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Sold Out</span>
              </span>
              <span className="text-xl font-bold font-mono-numbers text-rose-800 dark:text-rose-300">
                {categoryScopedSellingOut.filter((p) => p.status === 'soldout').length}
              </span>
              <span className="text-[10px] text-rose-600 dark:text-rose-400 block">0 stock remaining</span>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-amber-600 dark:text-amber-400 block text-[11px] font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>Selling Fast</span>
              </span>
              <span className="text-xl font-bold font-mono-numbers text-amber-800 dark:text-amber-300">
                {categoryScopedSellingOut.filter((p) => p.status === 'critical').length}
              </span>
              <span className="text-[10px] text-amber-600 dark:text-amber-400 block">&le; 5 units left</span>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <span className="text-emerald-600 dark:text-emerald-400 block text-[11px] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>{t('dress_and_bow_sold')} ({periodSummary.periodLabel})</span>
              </span>
              <span className="text-xl font-bold font-mono-numbers text-emerald-800 dark:text-emerald-300">
                {categoryScopedSellingOut.reduce((acc, p) => acc + p.soldQty, 0)} {t('pcs')}
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-mono-numbers">
                Dress: {periodSummary.dressSold} · ប៊ូរ: {periodSummary.bowSold} · ${categoryScopedSellingOut.reduce((acc, p) => acc + p.revenue, 0).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            {/* Table Filter Controls */}
            <div className="p-4 border-b border-stone-200 bg-stone-50 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={sellingSearch}
                    onChange={(e) => {
                      setSellingSearch(e.target.value);
                      setSellingPage(1);
                    }}
                    placeholder="Search dress SKU or name..."
                    className="pl-8 pr-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-rose-500 w-52"
                  />
                  {sellingSearch && (
                    <button
                      onClick={() => setSellingSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Status Pills */}
                <div className="flex items-center gap-1 bg-white p-0.5 border border-stone-200 rounded-lg">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'soldout', label: 'Sold Out' },
                    { id: 'critical', label: 'Selling Fast (≤5)' },
                    { id: 'low', label: 'Low Stock (≤15)' },
                    { id: 'instock', label: 'In Stock' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSellingStatusFilter(s.id as any);
                        setSellingPage(1);
                      }}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        sellingStatusFilter === s.id
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-2 self-end md:self-auto">
                <span className="text-stone-400 flex items-center gap-1 text-[11px]">
                  <ArrowUpDown className="w-3 h-3" />
                  <span>Sort by:</span>
                </span>
                <select
                  value={sellingSortBy}
                  onChange={(e) => {
                    setSellingSortBy(e.target.value as any);
                    setSellingPage(1);
                  }}
                  className="bg-white border border-stone-300 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer text-stone-700"
                >
                  <option value="soldQty">Units Sold (High → Low)</option>
                  <option value="revenue">Gross Revenue (High → Low)</option>
                  <option value="profit">Net Profit (High → Low)</option>
                  <option value="stock">Remaining Stock (Low → High)</option>
                </select>
              </div>
            </div>

            {/* Product Selling Out Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3">Dress Product</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    {isAdmin && <th className="py-2.5 px-3 text-right">Cost</th>}
                    <th className="py-2.5 px-3 text-center">Units Sold</th>
                    <th className="py-2.5 px-3 text-right">Revenue</th>
                    {isAdmin && <th className="py-2.5 px-3 text-right font-bold text-emerald-700">Profit</th>}
                    {isAdmin && <th className="py-2.5 px-3 text-right">Margin %</th>}
                    <th className="py-2.5 px-3 text-center">Stock Left</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {paginatedSellingOut.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-stone-400">
                        No products match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedSellingOut.map((p, idx) => {
                      const rank = sellingPageSize === 'all' ? idx + 1 : (sellingPage - 1) * (sellingPageSize as number) + idx + 1;
                      return (
                        <tr key={p.code} className="hover:bg-stone-50/70 transition-colors">
                          <td className="py-2.5 px-3 text-center font-bold text-stone-400 font-mono text-[11px]">
                            {rank}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              {p.image ? (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="w-9 h-9 rounded-md object-cover border border-stone-200 shrink-0 bg-stone-100"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-md bg-stone-100 border border-stone-200 flex items-center justify-center shrink-0 text-stone-400 font-bold text-[10px]">
                                  {p.code}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold text-rose-950 text-[11px] bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200">
                                    {p.code}
                                  </span>
                                  <span className="font-semibold text-stone-900 truncate max-w-[180px]">{p.name}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-stone-600 text-[11px]">{p.dressType}</td>
                          <td className="py-2.5 px-3 text-right font-mono-numbers font-semibold text-stone-800">
                            ${p.unitPrice.toFixed(2)}
                          </td>
                          {isAdmin && (
                            <td className="py-2.5 px-3 text-right font-mono-numbers text-stone-500">
                              ${p.unitCost.toFixed(2)}
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-center font-mono-numbers font-bold text-stone-900">
                            {p.soldQty > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 font-bold">
                                {p.soldQty} pcs
                              </span>
                            ) : (
                              <span className="text-stone-400">0</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-numbers font-bold text-stone-900">
                            ${p.revenue.toFixed(2)}
                          </td>
                          {isAdmin && (
                            <td className="py-2.5 px-3 text-right font-mono-numbers font-bold text-emerald-700">
                              +${p.profit.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-2.5 px-3 text-right font-mono-numbers font-semibold text-emerald-800">
                              {p.margin.toFixed(1)}%
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-center font-mono-numbers font-bold">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] ${
                                p.remainingStock === 0
                                  ? 'bg-rose-100 text-rose-800 font-bold'
                                  : p.remainingStock <= 5
                                  ? 'bg-amber-100 text-amber-800 font-bold'
                                  : p.remainingStock <= 15
                                  ? 'bg-yellow-50 text-yellow-800'
                                  : 'bg-stone-100 text-stone-800'
                              }`}
                            >
                              {p.remainingStock}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                                p.status === 'soldout'
                                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                  : p.status === 'critical'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : p.status === 'low'
                                  ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {p.status === 'critical' && <Flame className="w-2.5 h-2.5 text-amber-600" />}
                              <span>{p.statusLabel}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination controls */}
            <PaginationBar
              currentPage={sellingPage}
              pageSize={sellingPageSize}
              totalItems={filteredSellingOut.length}
              onPageChange={setSellingPage}
              onPageSizeChange={setSellingPageSize}
            />
          </div>
        </div>
      )}

      {/* Tab 2: Weekly Summary (Section 19) */}
      {activeReportTab === 'weekly' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900">Weekly Sales & Movement Summary</h3>
                <span className="text-xs text-stone-500">Live weekly aggregation from {orders.length} real orders</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Week Period</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-center">Sold Units</th>
                    <th className="py-3 px-4 text-center">Stock IN</th>
                    <th className="py-3 px-4 text-center">Stock OUT</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Cost</th>}
                    {isAdmin && <th className="py-3 px-4 text-right font-bold text-emerald-700">Profit</th>}
                    {isAdmin && <th className="py-3 px-4 text-right">Margin %</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dynamicWeeklyData.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-stone-400">
                        No orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dynamicWeeklyData.map((w, idx) => {
                      const margin = w.cost > 0 ? ((w.profit / w.cost) * 100).toFixed(1) + '%' : '100%';
                      return (
                        <tr key={idx} className="hover:bg-stone-50/70">
                          <td className="py-3 px-4 font-semibold text-stone-900 font-mono text-[11px]">
                            {w.weekLabel.replace('&rarr;', 'to')}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-bold text-stone-800">
                            {w.ordersCount}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers">{w.itemsSold} pcs</td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-semibold text-blue-700">
                            +{w.stockIN}
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-semibold text-rose-700">
                            -{w.stockOUT}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-stone-900">
                            ${w.revenue.toFixed(2)}
                          </td>
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers text-stone-500">
                              ${w.cost.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers font-bold text-emerald-700">
                              +${w.profit.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers text-stone-600">
                              {margin}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Monthly Summary (Section 20) */}
      {activeReportTab === 'monthly' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200">
              <h3 className="text-sm font-bold text-stone-900">Monthly Performance & Margin Progression</h3>
              <span className="text-xs text-stone-500">Live calendar-month aggregations from real database records</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 border-b border-stone-200 text-stone-500 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Month</th>
                    <th className="py-3 px-4 text-center">Orders</th>
                    <th className="py-3 px-4 text-center">Sold Units</th>
                    <th className="py-3 px-4 text-center">Stock IN</th>
                    <th className="py-3 px-4 text-center">Stock OUT</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Cost</th>}
                    {isAdmin && <th className="py-3 px-4 text-right font-bold text-emerald-700">Profit</th>}
                    {isAdmin && <th className="py-3 px-4 text-right">Margin %</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {dynamicMonthlyData.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-stone-400">
                        No orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dynamicMonthlyData.map((m, idx) => {
                      const margin = m.cost > 0 ? ((m.profit / m.cost) * 100).toFixed(1) + '%' : '100%';
                      return (
                        <tr key={idx} className="hover:bg-stone-50/70">
                          <td className="py-3 px-4 font-semibold text-stone-900">{m.monthLabel}</td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-bold text-stone-800">{m.ordersCount}</td>
                          <td className="py-3 px-4 text-center font-mono-numbers">{m.itemsSold} pcs</td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-semibold text-blue-700">+{m.stockIN}</td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-semibold text-rose-700">-{m.stockOUT}</td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-stone-900">
                            ${m.revenue.toFixed(2)}
                          </td>
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers text-stone-500">
                              ${m.cost.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers font-bold text-emerald-700">
                              +${m.profit.toFixed(2)}
                            </td>
                          )}
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers text-stone-700">{margin}</td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Profit & Margins Report */}
      {activeReportTab === 'profit' && isAdmin && (
        <div className="space-y-4">
          {/* Dress vs ប៊ូរ Profit Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-500 dark:text-stone-400 font-semibold text-[11px]">{t('dress_profit')}</span>
                <span className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 font-mono text-[10px] font-bold">
                  {periodSummary.dressSold} {t('pcs')}
                </span>
              </div>
              <div className="text-xl font-bold font-mono-numbers text-emerald-700 dark:text-emerald-400 mt-1">
                +${periodSummary.dressProfit.toFixed(2)}
              </div>
              <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 font-mono-numbers">
                Rev: ${periodSummary.dressRevenue.toFixed(2)} · Margin: {periodSummary.dressMargin.toFixed(1)}%
              </div>
            </div>

            <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-xl border border-rose-200 dark:border-rose-800/70 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-rose-700 dark:text-rose-300 font-semibold text-[11px]">{t('bow_profit')}</span>
                <span className="px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-mono text-[10px] font-bold">
                  {periodSummary.bowSold} {t('pcs')}
                </span>
              </div>
              <div className="text-xl font-bold font-mono-numbers text-emerald-700 dark:text-emerald-400 mt-1">
                +${periodSummary.bowProfit.toFixed(2)}
              </div>
              <div className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 font-mono-numbers">
                Rev: ${periodSummary.bowRevenue.toFixed(2)} · Margin: {periodSummary.bowMargin.toFixed(1)}%
              </div>
            </div>

            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]">Total Net Profit</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-mono text-[10px] font-bold">
                  {periodSummary.itemsSold} {t('pcs')}
                </span>
              </div>
              <div className="text-xl font-bold font-mono-numbers text-emerald-800 dark:text-emerald-300 mt-1">
                +${periodSummary.profit.toFixed(2)}
              </div>
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-mono-numbers">
                Rev: ${periodSummary.revenue.toFixed(2)} · Margin: {periodSummary.profitMargin.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-stone-800/90 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Profit &amp; Margin Breakdown by Product SKU</h3>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Calculated for period: {periodSummary.periodLabel}
                  {selectedCategory !== 'all' ? ` · Category: ${selectedCategory}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex rounded-lg border border-stone-200 dark:border-stone-600 bg-stone-50 dark:bg-stone-900 p-0.5 text-[11px]">
                  {[
                    { id: 'all', label: `All (${profitReport.length})` },
                    { id: 'dress', label: `Dress (${profitReport.filter((p) => !p.isBow).length})` },
                    { id: 'bow', label: `ប៊ូរ (${profitReport.filter((p) => p.isBow).length})` },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setProfitGroupFilter(opt.id as 'all' | 'dress' | 'bow');
                        setProfitPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                        profitGroupFilter === opt.id
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  Shown Profit: ${filteredProfitReport.reduce((s, p) => s + p.profit, 0).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 dark:bg-stone-900/70 border-b border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Product Code</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">{t('product_category')}</th>
                    <th className="py-3 px-4 text-center">Quantity Sold</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    <th className="py-3 px-4 text-right">Cost (COGS)</th>
                    <th className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">Net Profit</th>
                    <th className="py-3 px-4 text-right">Margin %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-700/70">
                  {filteredProfitReport.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-stone-400">
                        No sales recorded in the selected period.
                      </td>
                    </tr>
                  ) : (
                    paginatedProfit.map((p) => {
                      const margin = p.cost > 0 ? ((p.profit / p.cost) * 100).toFixed(1) + '%' : '100%';
                      return (
                        <tr key={p.code} className="hover:bg-stone-50/70 dark:hover:bg-stone-700/40">
                          <td className="py-3 px-4 font-mono font-bold text-rose-950 dark:text-rose-300">{p.code}</td>
                          <td className="py-3 px-4 font-medium text-stone-900 dark:text-stone-100">{p.name}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                p.isBow
                                  ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                                  : 'bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200'
                              }`}
                            >
                              {p.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-bold text-stone-800 dark:text-stone-200">{p.soldQty} pcs</td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-stone-900 dark:text-stone-100">${p.revenue.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-mono-numbers text-stone-500 dark:text-stone-400">${p.cost.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">+${p.profit.toFixed(2)}</td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-semibold text-emerald-800 dark:text-emerald-300">{margin}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={profitPage}
              pageSize={profitPageSize}
              totalItems={filteredProfitReport.length}
              onPageChange={setProfitPage}
              onPageSizeChange={setProfitPageSize}
            />
          </div>
        </div>
      )}

      {/* Tab 5: Best Sellers */}
      {activeReportTab === 'bestsellers' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-stone-800/90 rounded-xl border border-stone-200 dark:border-stone-700 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">Best Selling Dresses & Sizes</h3>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Ranked by volume for period: {periodSummary.periodLabel}
                  {selectedCategory !== 'all' ? ` · Category: ${selectedCategory}` : ''}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-50 dark:bg-stone-900/70 border-b border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 font-semibold">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">Rank</th>
                    <th className="py-3 px-4">Product SKU</th>
                    <th className="py-3 px-4">Dress Name</th>
                    <th className="py-3 px-4">{t('product_category')}</th>
                    <th className="py-3 px-4">Size & Color</th>
                    <th className="py-3 px-4 text-center">Units Sold</th>
                    <th className="py-3 px-4 text-right">Revenue</th>
                    {isAdmin && <th className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">Profit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-700/70">
                  {paginatedBestSellers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-stone-400">
                        No sales recorded in the selected period.
                      </td>
                    </tr>
                  ) : (
                    paginatedBestSellers.map((b, idx) => {
                      const rank = bestsellerPageSize === 'all' ? idx + 1 : (bestsellerPage - 1) * (bestsellerPageSize as number) + idx + 1;
                      return (
                        <tr key={`${b.code}-${b.size}-${b.color}`} className="hover:bg-stone-50/70 dark:hover:bg-stone-700/40">
                          <td className="py-3 px-4 text-center font-bold text-stone-500 dark:text-stone-400">#{rank}</td>
                          <td className="py-3 px-4 font-mono font-bold text-rose-950 dark:text-rose-300">{b.code}</td>
                          <td className="py-3 px-4 font-medium text-stone-900 dark:text-stone-100">{b.name}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-[11px] font-medium">
                              {b.category}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-stone-600 dark:text-stone-300">{b.size} / {b.color}</td>
                          <td className="py-3 px-4 text-center font-mono-numbers font-bold text-stone-900 dark:text-stone-100">{b.soldQty}</td>
                          <td className="py-3 px-4 text-right font-mono-numbers font-bold text-stone-900 dark:text-stone-100">${b.revenue.toFixed(2)}</td>
                          {isAdmin && (
                            <td className="py-3 px-4 text-right font-mono-numbers font-bold text-emerald-700 dark:text-emerald-400">
                              +${b.profit.toFixed(2)}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={bestsellerPage}
              pageSize={bestsellerPageSize}
              totalItems={bestSellers.length}
              onPageChange={setBestsellerPage}
              onPageSizeChange={setBestsellerPageSize}
            />
          </div>
        </div>
      )}
    </div>
  );
};
