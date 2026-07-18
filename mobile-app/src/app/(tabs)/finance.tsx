import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl, ScrollView } from 'react-native';
import { apiService } from '../../services/api';
import { DollarSign, ArrowUpRight, ArrowDownRight, Calendar, Activity } from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';

interface TransactionRecord {
  _id: string;
  date: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  mode: string;
}

interface RenewalItem {
  _id: string;
  memberId: string;
  name: string;
  phone: string;
  expirationDate: string;
  planName: string;
  expectedRevenue: number;
  status: string;
}

export default function FinanceScreen() {
  const [activeSubTab, setActiveSubTab] = useState<'transactions' | 'renewals'>('transactions');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Transactions State
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netBalance: 0 });

  // Renewals State
  const [renewalsList, setRenewalsList] = useState<RenewalItem[]>([]);
  const [renewalMetrics, setRenewalMetrics] = useState({
    pendingCount: 0,
    expectedRevenue: 0,
    renewedCount: 0,
    realizedRevenue: 0,
    conversionRate: 0,
  });

  const fetchData = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    try {
      if (activeSubTab === 'transactions') {
        const res = await apiService.getFinanceSummary();
        if (res.success && res.data) {
          setTransactions(res.data.records || []);
          setSummary(res.data.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 });
        }
      } else {
        const res = await apiService.getRenewals();
        if (res.success && res.data) {
          setRenewalsList(res.data.pendingList || []);
          setRenewalMetrics(res.data.metrics || {
            pendingCount: 0,
            expectedRevenue: 0,
            renewedCount: 0,
            realizedRevenue: 0,
            conversionRate: 0,
          });
        }
      }
    } catch (e) {
      console.error('Error fetching finance data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [activeSubTab])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchData(true);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <View className="flex-1 bg-slate-950">
      {/* Sub-tabs header */}
      <View className="flex-row border-b border-slate-900 bg-slate-900/50 p-2">
        <TouchableOpacity
          onPress={() => setActiveSubTab('transactions')}
          className={`flex-1 py-3 rounded-lg items-center ${
            activeSubTab === 'transactions' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-semibold text-sm ${
              activeSubTab === 'transactions' ? 'text-white' : 'text-slate-400'
            }`}
          >
            Transactions
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => setActiveSubTab('renewals')}
          className={`flex-1 py-3 rounded-lg items-center ${
            activeSubTab === 'renewals' ? 'bg-blue-600' : 'bg-transparent'
          }`}
        >
          <Text
            className={`font-semibold text-sm ${
              activeSubTab === 'renewals' ? 'text-white' : 'text-slate-400'
            }`}
          >
            Renewals Target
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Body */}
      {loading && !refreshing ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : activeSubTab === 'transactions' ? (
        // TRANSACTIONS TAB VIEW
        <FlatList
          data={transactions}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 30 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
          }
          ListHeaderComponent={
            <View className="p-4 bg-slate-900/40 border-b border-slate-900 mb-4">
              {/* Summary Cards */}
              <View className="flex-row justify-between mb-4">
                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex-1 mr-2">
                  <Text className="text-slate-400 text-xs font-semibold">Total Income</Text>
                  <Text className="text-emerald-500 font-bold text-base mt-1">
                    {formatCurrency(summary.totalIncome)}
                  </Text>
                </View>
                
                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex-1 ml-2">
                  <Text className="text-slate-400 text-xs font-semibold">Total Expenses</Text>
                  <Text className="text-rose-500 font-bold text-base mt-1">
                    {formatCurrency(summary.totalExpense)}
                  </Text>
                </View>
              </View>

              <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl items-center flex-row justify-between">
                <Text className="text-slate-300 font-bold text-sm">Net Balance</Text>
                <Text className="text-white font-extrabold text-lg">
                  {formatCurrency(summary.netBalance)}
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="py-20 items-center justify-center">
              <Text className="text-slate-500 text-base">No transactions recorded</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="mx-4 mb-3 bg-slate-900 border border-slate-850 p-4 rounded-xl flex-row items-center justify-between">
              <View className="flex-row items-center space-x-3 flex-1 pr-3">
                <View
                  className={`p-2.5 rounded-lg items-center justify-center ${
                    item.type === 'income' ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                  }`}
                >
                  {item.type === 'income' ? (
                    <ArrowDownRight size={18} className="text-emerald-500" />
                  ) : (
                    <ArrowUpRight size={18} className="text-rose-500" />
                  )}
                </View>
                <View className="flex-1">
                  <Text className="text-white font-bold text-sm" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="text-slate-500 text-xs mt-1">
                    {item.category} • {formatDate(item.date)}
                  </Text>
                </View>
              </View>
              <View className="items-end">
                <Text
                  className={`font-bold text-sm ${
                    item.type === 'income' ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {item.type === 'income' ? '+' : '-'} {formatCurrency(item.amount)}
                </Text>
                <Text className="text-slate-600 text-[10px] uppercase font-bold mt-1">
                  {item.mode || 'Cash'}
                </Text>
              </View>
            </View>
          )}
        />
      ) : (
        // RENEWALS TARGET TAB VIEW
        <FlatList
          data={renewalsList}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 30 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
          }
          ListHeaderComponent={
            <View className="p-4 bg-slate-900/40 border-b border-slate-900 mb-4 space-y-4">
              {/* Metrics Banner */}
              <View className="flex-row flex-wrap justify-between">
                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl w-[48%] mb-4">
                  <Text className="text-slate-400 text-xs font-semibold">Expected Revenue</Text>
                  <Text className="text-blue-400 font-bold text-base mt-1">
                    {formatCurrency(renewalMetrics.expectedRevenue)}
                  </Text>
                </View>

                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl w-[48%] mb-4">
                  <Text className="text-slate-400 text-xs font-semibold">Realized Revenue</Text>
                  <Text className="text-emerald-400 font-bold text-base mt-1">
                    {formatCurrency(renewalMetrics.realizedRevenue)}
                  </Text>
                </View>

                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl w-[48%]">
                  <Text className="text-slate-400 text-xs font-semibold">Conversion Rate</Text>
                  <Text className="text-violet-400 font-bold text-base mt-1">
                    {renewalMetrics.conversionRate}%
                  </Text>
                </View>

                <View className="bg-slate-900 border border-slate-800 p-4 rounded-xl w-[48%]">
                  <Text className="text-slate-400 text-xs font-semibold">Pending Renewals</Text>
                  <Text className="text-amber-400 font-bold text-base mt-1">
                    {renewalMetrics.pendingCount} members
                  </Text>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="py-20 items-center justify-center">
              <Text className="text-slate-500 text-base">No pending renewals this month</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View className="mx-4 mb-3 bg-slate-900 border border-slate-850 p-4 rounded-xl">
              <View className="flex-row justify-between items-start">
                <View className="space-y-1">
                  <Text className="text-white font-bold text-base">{item.name}</Text>
                  <Text className="text-slate-400 text-xs">Plan: {item.planName}</Text>
                  <Text className="text-slate-500 text-[10px] mt-1 flex-row items-center">
                    Expires: {formatDate(item.expirationDate)}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-blue-400 font-bold text-sm">
                    {formatCurrency(item.expectedRevenue)} Expected
                  </Text>
                  <Text className="text-slate-500 text-xs mt-1">
                    ID: {item.memberId}
                  </Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
