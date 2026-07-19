import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Modal, TextInput, Alert } from 'react-native';
import { apiService } from '../../services/api';
import ScreenBackground from '../../components/ScreenBackground';
import { TrendingUp, CreditCard, DollarSign, PieChart, Users, Wallet, AlertCircle, Calendar, Trophy, ChevronDown, ChevronUp, Check, X, Receipt } from 'lucide-react-native';
import { useFocusEffect, useRouter } from 'expo-router';

export default function FinanceScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState<'thisMonth' | 'lastMonth' | 'thisYear' | 'custom'>('thisMonth');

  // Custom Date Modal & States
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [appliedCustomRange, setAppliedCustomRange] = useState<{ start: string; end: string } | null>(null);

  // Accordion Expansion State for Trainer Leaderboard
  const [expandedTrainerId, setExpandedTrainerId] = useState<string | null>(null);

  // Analytics State
  const [analyticsData, setAnalyticsData] = useState<any>(null);

  const fetchAnalytics = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    try {
      let startDateStr = '';
      let endDateStr = '';

      if (period === 'custom' && appliedCustomRange) {
        startDateStr = appliedCustomRange.start;
        endDateStr = appliedCustomRange.end;
      } else {
        const now = new Date();
        if (period === 'thisMonth') {
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          startDateStr = start.toISOString();
          endDateStr = end.toISOString();
        } else if (period === 'lastMonth') {
          const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          const end = new Date(now.getFullYear(), now.getMonth(), 0);
          startDateStr = start.toISOString();
          endDateStr = end.toISOString();
        } else if (period === 'thisYear') {
          const start = new Date(now.getFullYear(), 0, 1);
          const end = new Date(now.getFullYear(), 11, 31);
          startDateStr = start.toISOString();
          endDateStr = end.toISOString();
        }
      }

      const res = await apiService.getFinanceAnalytics({
        startDate: startDateStr,
        endDate: endDateStr
      });

      if (res.success && res.data) {
        setAnalyticsData(res.data);
      }
    } catch (e) {
      console.error('Error fetching financial analytics:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAnalytics();
    }, [period, appliedCustomRange])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchAnalytics(true);
  };

  const toggleExpandTrainer = (id: string) => {
    setExpandedTrainerId(prev => (prev === id ? null : id));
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
    setDatePickerVisible(false);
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
    setDatePickerVisible(false);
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

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const getAvatarBg = (name: string) => {
    const code = (name.charCodeAt(0) || 0) + (name.charCodeAt(1) || 0);
    const colors = [
      'bg-red-600',
      'bg-emerald-600',
      'bg-blue-600',
      'bg-purple-600'
    ];
    return colors[code % colors.length];
  };

  const formatCurrency = (val?: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatMonthLabel = (isoDate?: string) => {
    if (!isoDate) return '';
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateShort = (isoDate?: string) => {
    if (!isoDate) return 'N/A';
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  };

  // Safe Data Extraction
  const summary = analyticsData?.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 };
  const dateRange = analyticsData?.reportDateRange;

  // PT vs Membership Data
  const ptVsMemList = analyticsData?.ptVsMembership || [];
  const membershipItem = ptVsMemList.find((i: any) => i.name === 'Membership') || { value: 0, count: 0 };
  const ptItem = ptVsMemList.find((i: any) => i.name === 'PT') || { value: 0, count: 0 };
  const ptVsMemTotal = (membershipItem.value || 0) + (ptItem.value || 0);
  const memPct = ptVsMemTotal > 0 ? ((membershipItem.value / ptVsMemTotal) * 100).toFixed(1) : '0';
  const ptPct = ptVsMemTotal > 0 ? ((ptItem.value / ptVsMemTotal) * 100).toFixed(1) : '0';

  // New vs Renewal Data
  const newVsRenList = analyticsData?.newVsRenewal || [];
  const renewalItem = newVsRenList.find((i: any) => i.name === 'Renewal') || { value: 0, count: 0 };
  const newMemberItem = newVsRenList.find((i: any) => i.name === 'New Member') || { value: 0, count: 0 };
  const newVsRenTotal = (renewalItem.value || 0) + (newMemberItem.value || 0);
  const renPct = newVsRenTotal > 0 ? ((renewalItem.value / newVsRenTotal) * 100).toFixed(1) : '0';
  const newMemberPct = newVsRenTotal > 0 ? ((newMemberItem.value / newVsRenTotal) * 100).toFixed(1) : '0';

  // Payment Modes, Dues & Leaderboard
  const paymentModes = analyticsData?.paymentModes || {};
  const pendingDues = analyticsData?.pendingDues || [];
  const trainerLeaderboard = analyticsData?.trainerLeaderboard || [];

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScreenBackground />
      <ScrollView
        className="flex-1 bg-transparent px-4"
        contentContainerStyle={{ paddingTop: 100, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
        }
      >
        {/* Header & Integrated Period Selector Button */}
        <View className="flex-row justify-between items-start mb-4">
          <View className="flex-1 pr-2">
            <Text className="text-xl font-medium text-slate-100 tracking-tight">Financial Analytics</Text>
            {dateRange ? (
              <Text className="text-xs font-semibold text-emerald-400 mt-0.5">
                {formatMonthLabel(dateRange.startDate)} → {formatMonthLabel(dateRange.endDate)}
              </Text>
            ) : (
              <Text className="text-xs font-normal text-slate-400 mt-0.5">Deep dive into revenue & expenses</Text>
            )}
          </View>

          <View className="flex-row items-center space-x-2">
            {/* View All Transactions Log Icon Button */}
            <TouchableOpacity
              onPress={() => router.push('/transactions')}
              style={{ outlineStyle: 'none' } as any}
              className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl shadow-sm active:bg-slate-800 items-center justify-center flex-row space-x-1"
            >
              <Receipt size={18} color="#4ade80" />
            </TouchableOpacity>

            {/* Compact Calendar Icon Button */}
            <TouchableOpacity
              onPress={() => setDatePickerVisible(true)}
              style={{ outlineStyle: 'none' } as any}
              className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl shadow-sm active:bg-slate-800 items-center justify-center"
            >
              <Calendar size={18} color="#3b82f6" />
            </TouchableOpacity>
          </View>
        </View>

        {loading && !refreshing ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        ) : (
        <View className="space-y-5 pb-12">
          {/* 2-Tier KPI Summary Section */}
          <View className="space-y-3">
              {/* Hero Card: Total Income */}
              <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl flex-row items-center justify-between shadow-sm">
                <View>
                  <Text className="text-slate-400 text-xs font-normal mb-0.5">Total Income</Text>
                  <Text className="text-emerald-400 text-2xl font-semibold tracking-tight">
                    {formatCurrency(summary.totalIncome)}
                  </Text>
                </View>

                <View className="bg-emerald-500/20 p-3 rounded-2xl">
                  <TrendingUp size={22} color="#4ade80" />
                </View>
              </View>

              {/* Sub Row: Membership Revenue & PT Revenue */}
              <View className="flex-row space-x-3">
                {/* Membership Card */}
                <View className="flex-1 bg-slate-900 border border-slate-800/80 p-4 rounded-3xl flex-row items-center justify-between shadow-sm">
                  <View className="flex-1 pr-1">
                    <Text className="text-slate-400 text-[11px] font-normal" numberOfLines={1}>Membership</Text>
                    <Text className="text-rose-400 text-base font-semibold tracking-tight mt-0.5" numberOfLines={1}>
                      {formatCurrency(membershipItem.value)}
                    </Text>
                  </View>
                  <View className="bg-rose-500/20 p-2 rounded-xl">
                    <CreditCard size={15} color="#f87171" />
                  </View>
                </View>

                {/* PT Revenue Card */}
                <View className="flex-1 bg-slate-900 border border-slate-800/80 p-4 rounded-3xl flex-row items-center justify-between shadow-sm">
                  <View className="flex-1 pr-1">
                    <Text className="text-slate-400 text-[11px] font-normal" numberOfLines={1}>PT Revenue</Text>
                    <Text className="text-amber-400 text-base font-semibold tracking-tight mt-0.5" numberOfLines={1}>
                      {formatCurrency(ptItem.value)}
                    </Text>
                  </View>
                  <View className="bg-amber-500/20 p-2 rounded-xl">
                    <DollarSign size={15} color="#fb923c" />
                  </View>
                </View>
              </View>
            </View>

            {/* REPORT CARD 1: PT vs Membership Breakdown */}
            <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl space-y-4 shadow-sm">
              <View className="flex-row items-center border-b border-slate-800/60 pb-2.5">
                <PieChart size={16} color="#3b82f6" className="mr-2" />
                <Text className="text-slate-100 font-semibold text-xs">PT vs Membership Breakdown</Text>
              </View>

              {/* Ratio Progress Bar */}
              <View className="h-2.5 w-full bg-slate-800 rounded-full flex-row overflow-hidden">
                <View style={{ width: `${memPct}%` }} className="h-full bg-rose-500" />
                <View style={{ width: `${ptPct}%` }} className="h-full bg-amber-500" />
              </View>

              {/* Spacious 2-Row List */}
              <View className="space-y-4 pt-2">
                {/* Row 1: Membership */}
                <View className="bg-transparent flex-row justify-between items-center">
                  <View className="flex-row items-center space-x-2.5">
                    <View className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <View>
                      <Text className="text-rose-400 text-xs font-semibold">Membership Plans</Text>
                      <Text className="text-slate-400 text-[10px] font-normal">{membershipItem.count || 0} Payments</Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-slate-100 font-semibold text-sm tracking-tight">{formatCurrency(membershipItem.value)}</Text>
                    <Text className="text-rose-400 text-[10px] font-medium">{memPct}% Share</Text>
                  </View>
                </View>

                {/* Row 2: PT */}
                <View className="bg-transparent flex-row justify-between items-center">
                  <View className="flex-row items-center space-x-2.5">
                    <View className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    <View>
                      <Text className="text-amber-400 text-xs font-semibold">Personal Training (PT)</Text>
                      <Text className="text-slate-400 text-[10px] font-normal">{ptItem.count || 0} Payments</Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-slate-100 font-semibold text-sm tracking-tight">{formatCurrency(ptItem.value)}</Text>
                    <Text className="text-amber-400 text-[10px] font-medium">{ptPct}% Share</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* REPORT CARD 2: Membership: New vs Renewal Breakdown */}
            <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl space-y-4 shadow-sm">
              <View className="flex-row items-center border-b border-slate-800/60 pb-2.5">
                <Users size={16} color="#10b981" className="mr-2" />
                <Text className="text-slate-100 font-semibold text-xs">New vs Renewal Breakdown</Text>
              </View>

              {/* Ratio Progress Bar */}
              <View className="h-2.5 w-full bg-slate-800 rounded-full flex-row overflow-hidden">
                <View style={{ width: `${renPct}%` }} className="h-full bg-rose-500" />
                <View style={{ width: `${newMemberPct}%` }} className="h-full bg-emerald-500" />
              </View>

              {/* Spacious 2-Row List */}
              <View className="space-y-4 pt-2">
                {/* Row 1: Renewal */}
                <View className="bg-transparent flex-row justify-between items-center">
                  <View className="flex-row items-center space-x-2.5">
                    <View className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <View>
                      <Text className="text-rose-400 text-xs font-semibold">Renewal Memberships</Text>
                      <Text className="text-slate-400 text-[10px] font-normal">{renewalItem.count || 0} Members</Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-slate-100 font-semibold text-sm tracking-tight">{formatCurrency(renewalItem.value)}</Text>
                    <Text className="text-rose-400 text-[10px] font-medium">{renPct}% Share</Text>
                  </View>
                </View>

                {/* Row 2: New Member */}
                <View className="bg-transparent flex-row justify-between items-center">
                  <View className="flex-row items-center space-x-2.5">
                    <View className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <View>
                      <Text className="text-emerald-400 text-xs font-semibold">New Member Admissions</Text>
                      <Text className="text-slate-400 text-[10px] font-normal">{newMemberItem.count || 0} Members</Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-slate-100 font-semibold text-sm tracking-tight">{formatCurrency(newMemberItem.value)}</Text>
                    <Text className="text-emerald-400 text-[10px] font-medium">{newMemberPct}% Share</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* REPORT CARD 3: Payment Modes Breakdown (Spacious Row Layout) */}
            <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl space-y-4 shadow-sm">
              <View className="flex-row items-center border-b border-slate-800/60 pb-2.5">
                <Wallet size={16} color="#c084fc" className="mr-2" />
                <Text className="text-slate-100 font-semibold text-xs">Payment Methods Breakdown</Text>
              </View>

              <View className="space-y-4 pt-1">
                {[
                  { key: 'upi', label: 'UPI Payment', color: 'text-purple-400', badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
                  { key: 'card', label: 'Card Payment', color: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
                  { key: 'cash', label: 'Cash Payment', color: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30' }
                ].map(({ key, label, color, badge }) => {
                  const itemData = paymentModes[key] || { amount: 0, count: 0 };
                  const amount = typeof itemData === 'number' ? itemData : itemData.amount || 0;
                  const count = typeof itemData === 'number' ? 0 : itemData.count || 0;
                  const total = summary.totalIncome || 1;
                  const pct = Math.round((amount / total) * 100);

                  return (
                    <View key={key} className="bg-transparent flex-row items-center justify-between">
                      <View className="space-y-1">
                        <View className="flex-row items-center space-x-2">
                          <Text className={`text-sm font-semibold ${color}`}>{label}</Text>
                          <View className={`px-2 py-0.5 rounded-full border ${badge}`}>
                            <Text className="text-[10px] font-medium">{pct}%</Text>
                          </View>
                        </View>
                        <Text className="text-slate-400 text-xs font-normal">{count} Payments recorded</Text>
                      </View>

                      <Text className="text-slate-100 font-semibold text-base tracking-tight">{formatCurrency(amount)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* REPORT CARD 4: Trainer Leaderboard */}
            {trainerLeaderboard.length > 0 ? (
              <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl space-y-4 shadow-sm">
                <View className="flex-row items-center border-b border-slate-800/60 pb-2.5">
                  <Trophy size={16} color="#eab308" className="mr-2" />
                  <Text className="text-slate-100 font-semibold text-xs">Trainer Leaderboard ({trainerLeaderboard.length})</Text>
                </View>

                <View className="space-y-5 pt-1">
                  {trainerLeaderboard.map((t: any, index: number) => {
                    const trainerKey = t.id || `trainer-${index}`;
                    const isExpanded = expandedTrainerId === trainerKey;

                    return (
                      <TouchableOpacity
                        key={trainerKey}
                        onPress={() => toggleExpandTrainer(trainerKey)}
                        activeOpacity={0.7}
                        style={{ outlineStyle: 'none' } as any}
                        className="bg-transparent"
                      >
                        {/* Top Row: Avatar + Full Trainer Name (Left) | Chevron (Right) */}
                        <View className="flex-row items-center justify-between mb-3.5">
                          <View className="flex-row items-center space-x-2.5 flex-1 pr-2">
                            <View className={`h-9 w-9 rounded-full ${getAvatarBg(t.name)} items-center justify-center shadow-sm`}>
                              <Text className="text-white font-medium text-xs">{getInitials(t.name)}</Text>
                            </View>

                            <Text className="text-slate-100 font-semibold text-base tracking-tight" numberOfLines={1}>
                              {toTitleCase(t.name)}
                            </Text>
                          </View>

                          {isExpanded ? <ChevronUp size={18} color="#3b82f6" /> : <ChevronDown size={18} color="#64748b" />}
                        </View>

                        {/* Bottom Metric Strip (3 Columns with Clear Uppercase Labels) */}
                        <View className="flex-row justify-between items-center pt-3 border-t border-slate-800/60">
                          {/* Col 1: Clients */}
                          <View className="flex-1">
                            <Text className="text-slate-500 text-[9px] font-medium uppercase tracking-wider mb-0.5">CLIENTS</Text>
                            <Text className="text-blue-400 text-xs font-semibold">{t.ptCount || 0} Active</Text>
                          </View>

                          {/* Col 2: PT Revenue */}
                          <View className="flex-1 items-center">
                            <Text className="text-slate-500 text-[9px] font-medium uppercase tracking-wider mb-0.5">PT REVENUE</Text>
                            <Text className="text-slate-200 text-xs font-semibold">{formatCurrency(t.revenue)}</Text>
                          </View>

                          {/* Col 3: Incentive */}
                          <View className="flex-1 items-end">
                            <Text className="text-slate-500 text-[9px] font-medium uppercase tracking-wider mb-0.5">INCENTIVE</Text>
                            <Text className="text-emerald-400 text-xs font-medium">{formatCurrency(t.incentive)}</Text>
                          </View>
                        </View>

                        {/* Expanded PT Member Breakdown & Justification */}
                        {isExpanded ? (
                          <View className="pt-3 border-t border-slate-800/80 space-y-2 mt-1">
                            <Text className="text-xs font-semibold text-slate-300">
                              PT Member Breakdown & Justification
                            </Text>

                            {t.clients && t.clients.length > 0 ? (
                              <View className="space-y-2">
                                {t.clients.map((c: any, cIdx: number) => (
                                  <View key={cIdx} className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl space-y-1">
                                    {/* Member Name & Incentive */}
                                    <View className="flex-row justify-between items-center">
                                      <Text className="text-rose-400 text-xs font-medium" numberOfLines={1}>
                                        {toTitleCase(c.name)}
                                      </Text>

                                      <Text className="text-emerald-400 font-semibold text-xs">
                                        +{formatCurrency(c.incentive)}
                                      </Text>
                                    </View>

                                    {/* Paid Date + Duration + Tier Rate + Revenue */}
                                    <View className="flex-row justify-between items-center pt-0.5">
                                      <Text className="text-slate-400 text-[10px] font-normal">
                                        Paid: {formatDateShort(c.paymentDate)} • ({c.monthsDuration || 1} mo)
                                      </Text>

                                      <View className="flex-row items-center space-x-1.5">
                                        <View className="bg-rose-950/80 border border-rose-900/60 px-1.5 py-[1px] rounded-md">
                                          <Text className="text-rose-300 text-[9px] font-medium">{c.rate || 40}% Tier</Text>
                                        </View>
                                        <Text className="text-slate-200 text-xs font-medium">{formatCurrency(c.monthlyRevenue)}</Text>
                                      </View>
                                    </View>
                                  </View>
                                ))}

                                {/* Breakdown Total Footer */}
                                <View className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl flex-row justify-between items-center mt-1">
                                  <Text className="text-slate-300 text-xs font-semibold">TOTAL</Text>
                                  <View className="flex-row items-center space-x-3">
                                    <Text className="text-slate-200 font-semibold text-xs">{formatCurrency(t.revenue)}</Text>
                                    <Text className="text-emerald-400 font-medium text-xs">{formatCurrency(t.incentive)}</Text>
                                  </View>
                                </View>
                              </View>
                            ) : (
                              <Text className="text-slate-500 text-xs font-normal py-1">No active PT clients for this period.</Text>
                            )}
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {/* REPORT CARD 5: Pending & Overdue Dues List */}
            {pendingDues.length > 0 ? (
              <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-3xl space-y-4 shadow-sm">
                <View className="flex-row justify-between items-center border-b border-slate-800/60 pb-2.5">
                  <View className="flex-row items-center">
                    <AlertCircle size={16} color="#f87171" className="mr-2" />
                    <Text className="text-slate-100 font-semibold text-xs">Outstanding Dues ({pendingDues.length})</Text>
                  </View>
                </View>

                <View className="space-y-4 pt-1">
                  {pendingDues.slice(0, 5).map((item: any) => (
                    <View key={item._id} className="bg-transparent flex-row justify-between items-center">
                      <View>
                        <Text className="text-rose-400 text-xs font-semibold">{toTitleCase(item.name)}</Text>
                        <Text className="text-slate-400 text-[10px] font-normal mt-0.5">📞 {item.phone || 'No phone'}</Text>
                      </View>

                      <View className="items-end">
                        <Text className="text-rose-400 font-semibold text-xs">{formatCurrency(item.balance)}</Text>
                        <Text className="text-slate-400 text-[9px] font-normal mt-0.5">Paid {formatCurrency(item.totalPaid)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        )}

        {/* Date Range Picker Bottom Sheet Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={datePickerVisible}
          onRequestClose={() => setDatePickerVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setDatePickerVisible(false)}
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
                <TouchableOpacity onPress={() => setDatePickerVisible(false)}>
                  <X size={18} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              {/* Standard Period Options List */}
              <View className="space-y-2">
                {[
                  { id: 'thisMonth', label: 'This Month' },
                  { id: 'lastMonth', label: 'Last Month' },
                  { id: 'thisYear', label: 'This Year' }
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => {
                      setPeriod(opt.id as any);
                      setDatePickerVisible(false);
                    }}
                    style={{ outlineStyle: 'none' } as any}
                    className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${period === opt.id
                      ? 'bg-blue-600/20 border-blue-500/50'
                      : 'bg-slate-950/60 border-slate-800'
                      }`}
                  >
                    <Text className={`text-sm font-medium ${period === opt.id ? 'text-blue-400 font-semibold' : 'text-slate-200'}`}>
                      {opt.label}
                    </Text>
                    {period === opt.id ? <Check size={16} color="#3b82f6" /> : null}
                  </TouchableOpacity>
                ))}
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
                    className="bg-transparent"
                    placeholder="e.g. 2026-07-01"
                    placeholderTextColor="#64748b"
                    value={customStartDate}
                    onChangeText={setCustomStartDate}
                  />
                </View>

                <View>
                  <Text className="text-slate-400 text-xs font-normal mb-1">End Date (YYYY-MM-DD):</Text>
                  <TextInput
                    className="bg-transparent"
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
      </ScrollView>
    </View>
  );
}
