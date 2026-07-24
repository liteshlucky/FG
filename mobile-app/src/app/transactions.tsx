import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { apiService } from '../services/api';
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, Calendar, Filter, X, Check, Wallet } from 'lucide-react-native';

export default function TransactionsScreen() {
  const router = useRouter();

  // Filters State
  const [period, setPeriod] = useState<'today' | 'thisWeek' | 'thisMonth' | 'lastMonth' | 'custom'>('thisMonth');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  
  // Custom Date Modal & States
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [appliedCustomRange, setAppliedCustomRange] = useState<{ start: string; end: string } | null>(null);

  // Pagination & List State
  const [transactions, setTransactions] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<any>({ totalIncome: 0, totalExpense: 0, netBalance: 0 });

  const getDateRangeForPeriod = () => {
    const now = new Date();
    let start = new Date();
    let end = new Date();

    if (period === 'custom' && appliedCustomRange) {
      return { startDate: appliedCustomRange.start, endDate: appliedCustomRange.end };
    }

    if (period === 'today') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (period === 'thisWeek') {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
      start = new Date(now.setDate(diff));
      start.setHours(0, 0, 0, 0);
      end = new Date();
      end.setHours(23, 59, 59, 999);
    } else if (period === 'thisMonth') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    } else if (period === 'lastMonth') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    }

    return {
      startDate: start.toISOString(),
      endDate: end.toISOString()
    };
  };

  const fetchTransactions = async (pageNum = 1, isRefreshing = false) => {
    if (pageNum === 1 && !isRefreshing) setLoading(true);
    if (pageNum > 1) setLoadingMore(true);

    try {
      const { startDate, endDate } = getDateRangeForPeriod();
      const params: any = {
        page: pageNum,
        limit: 20,
        startDate,
        endDate
      };

      if (typeFilter !== 'all') {
        params.type = typeFilter;
      }

      const res = await apiService.getTransactions(params);

      if (res.success && res.data) {
        const newRecords = res.data.records || [];
        setSummary(res.data.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 });

        if (pageNum === 1) {
          setTransactions(newRecords);
        } else {
          setTransactions(prev => [...prev, ...newRecords]);
        }

        setHasMore(res.data.pagination?.hasMore || false);
        setPage(pageNum);
      }
    } catch (e) {
      console.error('Error fetching transactions:', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTransactions(1);
  }, [period, typeFilter, appliedCustomRange]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTransactions(1, true);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore && !loading) {
      fetchTransactions(page + 1);
    }
  };

  const handleApplyPresetDays = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);

    const startIso = start.toISOString().split('T')[0];
    const endIso = end.toISOString().split('T')[0];

    setCustomStartDate(startIso);
    setCustomEndDate(endIso);
    setAppliedCustomRange({
      start: start.toISOString(),
      end: end.toISOString()
    });
    setPeriod('custom');
    setCustomModalVisible(false);
  };

  const handleApplyCustomDates = () => {
    if (!customStartDate || !customEndDate) {
      Alert.alert('Invalid Dates', 'Please enter both Start Date and End Date (YYYY-MM-DD)');
      return;
    }
    
    setAppliedCustomRange({
      start: new Date(customStartDate).toISOString(),
      end: new Date(customEndDate).toISOString()
    });
    setPeriod('custom');
    setCustomModalVisible(false);
  };

  const formatCurrency = (val?: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatDateShort = (isoDate?: string) => {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const toTitleCase = (str: string) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .split(' ')
      .filter(Boolean)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <View className="flex-1 bg-slate-950 px-3 pt-3">

      {/* Summary KPI Mini Bar */}
      <View className="bg-slate-900 border border-slate-800/80 p-3.5 rounded-2xl flex-row justify-between items-center mb-4 shadow-sm">
        <View>
          <Text className="text-slate-400 text-[10px] font-medium uppercase tracking-wider">TOTAL INCOME</Text>
          <Text className="text-emerald-400 text-base font-semibold mt-0.5">{formatCurrency(summary.totalIncome)}</Text>
        </View>

        <View className="h-8 w-[1px] bg-slate-800" />

        <View className="items-end">
          <Text className="text-slate-400 text-[10px] font-medium uppercase tracking-wider">NET BALANCE</Text>
          <Text className="text-slate-100 text-base font-semibold mt-0.5">{formatCurrency(summary.netBalance)}</Text>
        </View>
      </View>

      {/* Period Filter Chips (Horizontal Scroll Bar) */}
      <View className="mb-3">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { id: 'today', label: 'Today' },
            { id: 'thisWeek', label: 'This Week' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'lastMonth', label: 'Last Month' },
            { id: 'custom', label: 'Custom 📅' }
          ]}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isSelected = period === item.id;
            return (
              <TouchableOpacity
                onPress={() => {
                  if (item.id === 'custom') {
                    setCustomModalVisible(true);
                  } else {
                    setPeriod(item.id as any);
                  }
                }}
                style={{ outlineStyle: 'none' } as any}
                className={`px-3 py-1.5 rounded-xl border mr-2 ${
                  isSelected
                    ? 'bg-blue-600 border-blue-500'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <Text className={`text-xs font-medium ${isSelected ? 'text-white font-semibold' : 'text-slate-400'}`}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Type Filter Pills: All | Income | Expense */}
      <View className="flex-row space-x-2 mb-3">
        {[
          { id: 'all', label: 'All Types' },
          { id: 'income', label: 'Income Only' },
          { id: 'expense', label: 'Expenses Only' }
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            onPress={() => setTypeFilter(t.id as any)}
            style={{ outlineStyle: 'none' } as any}
            className={`flex-1 py-1.5 rounded-xl border items-center ${
              typeFilter === t.id
                ? 'bg-slate-800 border-slate-700'
                : 'bg-slate-950 border-slate-900'
            }`}
          >
            <Text className={`text-xs font-medium ${typeFilter === t.id ? 'text-blue-400 font-semibold' : 'text-slate-500'}`}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Transactions Infinite Scroll List */}
      {loading && !refreshing ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(item, index) => item._id || `tx-${index}`}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
          }
          ListEmptyComponent={
            <View className="py-20 items-center justify-center">
              <Wallet size={32} color="#64748b" className="mb-2" />
              <Text className="text-slate-400 text-sm font-medium">No transactions found</Text>
              <Text className="text-slate-600 text-xs font-normal mt-1">Try selecting a different date range or filter</Text>
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View className="py-4 items-center">
                <ActivityIndicator size="small" color="#3b82f6" />
              </View>
            ) : null
          }
          renderItem={({ item }) => {
            const isIncome = item.type === 'income';
            const modeLabel = (item.mode || 'Cash').toUpperCase();

            return (
              <View className="bg-slate-900 border border-slate-800/80 p-3.5 rounded-2xl mb-2.5 flex-row items-center justify-between shadow-sm">
                {/* Left: Type Icon + Title + Date */}
                <View className="flex-row items-center space-x-3 flex-1 pr-2">
                  <View className={`h-10 w-10 rounded-xl items-center justify-center ${
                    isIncome ? 'bg-emerald-500/20' : 'bg-rose-500/20'
                  }`}>
                    {isIncome ? (
                      <ArrowDownLeft size={20} color="#4ade80" />
                    ) : (
                      <ArrowUpRight size={20} color="#f87171" />
                    )}
                  </View>

                  <View className="flex-1">
                    <Text className="text-slate-100 font-semibold text-sm tracking-tight" numberOfLines={1}>
                      {toTitleCase(item.title)}
                    </Text>
                    <View className="flex-row items-center space-x-2 mt-0.5">
                      <Text className="text-slate-400 text-[10px] font-normal">
                        {formatDateShort(item.date)}
                      </Text>
                      <View className="bg-slate-950 px-1.5 py-[1px] rounded border border-slate-800">
                        <Text className="text-slate-400 text-[9px] font-medium">{modeLabel}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Right: Amount */}
                <Text className={`font-semibold text-sm tracking-tight ${
                  isIncome ? 'text-emerald-400' : 'text-rose-400'
                }`}>
                  {isIncome ? '+' : '-'}{formatCurrency(item.amount)}
                </Text>
              </View>
            );
          }}
        />
      )}

      {/* Date Range Picker Bottom Sheet Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={customModalVisible}
        onRequestClose={() => setCustomModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setCustomModalVisible(false)}
          style={{ outlineStyle: 'none' } as any}
          className="flex-1 bg-black/75 justify-end"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={{ outlineStyle: 'none' } as any}
            className="bg-slate-900 border-t border-slate-800 rounded-t-3xl p-6 space-y-4"
          >
            <View className="flex-row items-center justify-between border-b border-slate-800 pb-3 mb-1">
              <View className="flex-row items-center">
                <Calendar size={18} color="#3b82f6" className="mr-2" />
                <Text className="text-white font-semibold text-base">Select Date Range</Text>
              </View>
              <TouchableOpacity onPress={() => setCustomModalVisible(false)}>
                <X size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Quick Presets */}
            <Text className="text-slate-400 text-xs font-medium pt-2">Quick Day Presets:</Text>
            <View className="flex-row space-x-2">
              <TouchableOpacity
                onPress={() => handleApplyPresetDays(7)}
                className="flex-1 bg-slate-800 border border-slate-700 py-2.5 rounded-xl items-center"
              >
                <Text className="text-slate-200 text-xs font-medium">Last 7 Days</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleApplyPresetDays(30)}
                className="flex-1 bg-slate-800 border border-slate-700 py-2.5 rounded-xl items-center"
              >
                <Text className="text-slate-200 text-xs font-medium">Last 30 Days</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleApplyPresetDays(90)}
                className="flex-1 bg-slate-800 border border-slate-700 py-2.5 rounded-xl items-center"
              >
                <Text className="text-slate-200 text-xs font-medium">Last 90 Days</Text>
              </TouchableOpacity>
            </View>

            {/* Custom Range Inputs */}
            <Text className="text-slate-400 text-xs font-medium pt-2">Custom Start & End Dates:</Text>
            <View className="space-y-3">
              <View>
                <Text className="text-slate-400 text-xs font-normal mb-1">Start Date (YYYY-MM-DD):</Text>
                <TextInput
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs font-medium"
                  placeholder="e.g. 2026-07-01"
                  placeholderTextColor="#64748b"
                  value={customStartDate}
                  onChangeText={setCustomStartDate}
                />
              </View>

              <View>
                <Text className="text-slate-400 text-xs font-normal mb-1">End Date (YYYY-MM-DD):</Text>
                <TextInput
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs font-medium"
                  placeholder="e.g. 2026-07-31"
                  placeholderTextColor="#64748b"
                  value={customEndDate}
                  onChangeText={setCustomEndDate}
                />
              </View>
            </View>

            {/* Apply Custom Range Button */}
            <TouchableOpacity
              onPress={handleApplyCustomDates}
              style={{ outlineStyle: 'none' } as any}
              className="bg-blue-600 active:bg-blue-700 py-3.5 rounded-xl flex-row items-center justify-center space-x-2 mt-2 shadow-sm"
            >
              <Check size={16} color="#ffffff" className="mr-1.5" />
              <Text className="text-white font-semibold text-sm">Apply Custom Range</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
