import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Users, UserCheck, UserX, UserPlus, DollarSign, 
  Calendar, AlertCircle, Bell, Activity, ArrowUpRight, 
  Clock, CheckCircle2, ChevronRight, Wallet 
} from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

interface DashboardStats {
  totalClients: number;
  activeClients: number;
  inactiveClients: number;
  newClientsThisMonth: number;
  renewedThisMonth: number;
  totalDues: number;
  todaysDues: number;
  totalOverdue: number;
  activePT: number;
  inactivePT: number;
  todaysPresent: number;
  todaysAbsent: number;
  noMembership: number;
  pendingClients: number;
  totalTrainers: number;
  membershipExpiring: {
    today: number;
    days1to3: number;
    days4to8: number;
    days9to15: number;
    expiringThisMonth: number;
    expiredUnder30Days: number;
  };
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const fetchStats = async () => {
    try {
      const res = await apiService.getDashboardStats();
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch (e) {
      console.error('Failed to load dashboard stats:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  if (loading && !stats) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  const activePercent = stats?.totalClients 
    ? Math.round(((stats.activeClients || 0) / stats.totalClients) * 100) 
    : 0;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  // Hero Stats config
  const heroStats = [
    {
      name: 'Total Clients',
      value: stats?.totalClients || 0,
      icon: Users,
      trend: '+12%',
      color: 'from-blue-500 to-cyan-500',
      textColor: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      subtext: 'Total registered'
    },
    {
      name: 'Active Members',
      value: stats?.activeClients || 0,
      icon: UserCheck,
      trend: '+5%',
      color: 'from-emerald-500 to-teal-500',
      textColor: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      subtext: 'Active plans'
    },
    {
      name: 'Total Dues',
      value: stats?.totalDues || 0,
      icon: DollarSign,
      trend: '-2%',
      color: 'from-rose-500 to-orange-500',
      textColor: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      subtext: 'Pending payments'
    },
    {
      name: 'New This Month',
      value: stats?.newClientsThisMonth || 0,
      icon: UserPlus,
      trend: '+8%',
      color: 'from-violet-500 to-fuchsia-500',
      textColor: 'text-violet-400',
      bgColor: 'bg-violet-500/10',
      subtext: 'Fresh joiners'
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-slate-950 px-4 py-4"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
      }
    >
      {/* Welcome Banner */}
      <View className="mb-6 flex-row items-center justify-between bg-slate-900/40 border border-slate-900 p-4 rounded-3xl">
        <View className="flex-row items-center space-x-3">
          <View className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Text className="text-white font-extrabold text-base">{user?.name?.[0] || 'A'}</Text>
          </View>
          <View className="pl-3">
            <Text className="text-slate-400 text-xs font-semibold">Welcome back</Text>
            <Text className="text-lg font-bold text-white leading-tight">{user?.name || 'Admin'}</Text>
          </View>
        </View>
        <TouchableOpacity 
          onPress={() => router.push('/(tabs)/settings')}
          className="bg-slate-900 border border-slate-800 p-2.5 rounded-full"
        >
          <Bell size={18} className="text-slate-300" />
        </TouchableOpacity>
      </View>

      {/* Hero Stats Grid */}
      <View className="flex-row flex-wrap justify-between mb-2">
        {heroStats.map((stat, index) => (
          <TouchableOpacity
            key={index}
            activeOpacity={0.7}
            onPress={() => router.push('/(tabs)/members')}
            className="w-[48%] bg-slate-900 border border-slate-850/80 p-4 rounded-3xl mb-4 relative overflow-hidden"
          >
            <View className="absolute right-0 top-0 -mr-4 -mt-4 h-16 w-16 rounded-full bg-gradient-to-br from-blue-500/10 to-violet-600/10 blur-md"></View>
            <View className="flex-row justify-between items-center mb-3">
              <View className={`${stat.bgColor} p-2.5 rounded-xl`}>
                <stat.icon size={18} className={stat.textColor} />
              </View>
              <Text className="text-[9px] font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                {stat.trend}
              </Text>
            </View>
            <Text className="text-2xl font-black text-white">{stat.value}</Text>
            <Text className="text-slate-300 text-xs font-bold mt-1.5">{stat.name}</Text>
            <Text className="text-slate-500 text-[10px] mt-0.5">{stat.subtext}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Interactive Gauge Panel */}
      <View className="bg-slate-900 border border-slate-850 p-5 rounded-3xl mb-6">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-slate-300 text-xs font-bold uppercase tracking-wider">Active Client Ratio</Text>
          <Text className="text-blue-400 font-extrabold text-sm">{activePercent}% Active</Text>
        </View>
        {/* Custom Progress Bar */}
        <View className="w-full h-3 bg-slate-950 rounded-full overflow-hidden mb-2 border border-slate-800">
          <View 
            style={{ width: `${activePercent}%` }} 
            className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full" 
          />
        </View>
        <Text className="text-[10px] text-slate-500 font-semibold">
          {stats?.activeClients} active members out of {stats?.totalClients} total registered gym users.
        </Text>
      </View>

      {/* Daily Operations Section */}
      <View className="bg-slate-900 border border-slate-850 p-5 rounded-3xl mb-6">
        <View className="flex-row items-center mb-4 border-b border-slate-800/80 pb-3">
          <Activity size={18} className="text-blue-400 mr-2" />
          <Text className="text-base font-extrabold text-white">Daily Operations</Text>
        </View>
        <View className="flex-row justify-between">
          <View className="items-center flex-1 py-1">
            <UserCheck size={20} className="text-emerald-400 mb-2" />
            <Text className="text-lg font-bold text-white">{stats?.todaysPresent || 0}</Text>
            <Text className="text-slate-400 text-[9px] text-center font-bold uppercase tracking-wider mt-0.5">Present</Text>
          </View>
          <View className="items-center flex-1 py-1">
            <UserX size={20} className="text-rose-400 mb-2" />
            <Text className="text-lg font-bold text-white">{stats?.todaysAbsent || 0}</Text>
            <Text className="text-slate-400 text-[9px] text-center font-bold uppercase tracking-wider mt-0.5">Absent</Text>
          </View>
          <View className="items-center flex-1 py-1">
            <Users size={20} className="text-blue-400 mb-2" />
            <Text className="text-lg font-bold text-white">{stats?.totalTrainers || 0}</Text>
            <Text className="text-slate-400 text-[9px] text-center font-bold uppercase tracking-wider mt-0.5">Trainers</Text>
          </View>
          <View className="items-center flex-1 py-1">
            <Clock size={20} className="text-amber-400 mb-2" />
            <Text className="text-lg font-bold text-white">0</Text>
            <Text className="text-slate-400 text-[9px] text-center font-bold uppercase tracking-wider mt-0.5">Follows</Text>
          </View>
        </View>
      </View>

      {/* Financials & Statuses */}
      <View className="flex-row justify-between mb-6">
        {/* Financial Overview Card */}
        <View className="w-[48%] bg-slate-900 border border-slate-850 p-4 rounded-3xl justify-between">
          <View className="border-b border-slate-800 pb-2 mb-3 flex-row items-center">
            <Wallet size={15} className="text-emerald-400 mr-1.5" />
            <Text className="text-xs font-bold text-white">Financials</Text>
          </View>
          <View className="space-y-3">
            <TouchableOpacity 
              activeOpacity={0.7}
              onPress={() => router.push('/(tabs)/finance')}
              className="bg-slate-950/60 border border-slate-800/60 p-2.5 rounded-xl flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <AlertCircle size={12} className="text-rose-500 mr-1.5" />
                <Text className="text-slate-400 text-[9px] font-bold uppercase">Overdue</Text>
              </View>
              <Text className="text-white font-extrabold text-xs">{stats?.totalOverdue || 0}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              activeOpacity={0.7}
              onPress={() => router.push('/(tabs)/finance')}
              className="bg-slate-950/60 border border-slate-800/60 p-2.5 rounded-xl flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <Calendar size={12} className="text-blue-500 mr-1.5" />
                <Text className="text-slate-400 text-[9px] font-bold uppercase">Today Dues</Text>
              </View>
              <Text className="text-white font-extrabold text-xs">{stats?.todaysDues || 0}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Client Status Badge Grid */}
        <View className="w-[48%] bg-slate-900 border border-slate-850 p-4 rounded-3xl">
          <View className="border-b border-slate-800 pb-2 mb-3 flex-row items-center">
            <Users size={15} className="text-violet-400 mr-1.5" />
            <Text className="text-xs font-bold text-white">Statuses</Text>
          </View>
          <View className="flex-row flex-wrap justify-between">
            <View className="w-[47%] bg-slate-850 p-2 rounded-lg items-center mb-2 border border-slate-800/30">
              <Text className="text-slate-300 font-black text-xs">{stats?.inactiveClients || 0}</Text>
              <Text className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">Inactive</Text>
            </View>
            <View className="w-[47%] bg-emerald-500/10 p-2 rounded-lg items-center mb-2 border border-emerald-500/20">
              <Text className="text-emerald-400 font-black text-xs">{stats?.renewedThisMonth || 0}</Text>
              <Text className="text-[8px] text-emerald-500 font-bold uppercase mt-0.5">Renewed</Text>
            </View>
            <View className="w-[47%] bg-rose-500/10 p-2 rounded-lg items-center border border-rose-500/20">
              <Text className="text-rose-400 font-black text-xs">{stats?.noMembership || 0}</Text>
              <Text className="text-[8px] text-rose-500 font-bold uppercase mt-0.5">No Plan</Text>
            </View>
            <View className="w-[47%] bg-amber-500/10 p-2 rounded-lg items-center border border-amber-500/20">
              <Text className="text-amber-400 font-black text-xs">{stats?.pendingClients || 0}</Text>
              <Text className="text-[8px] text-amber-500 font-bold uppercase mt-0.5">Pending</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Expiring Soon Section */}
      <View className="bg-slate-900 border border-slate-855 p-5 rounded-3xl mb-6">
        <View className="flex-row items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <View className="flex-row items-center">
            <Clock size={18} className="text-rose-500 mr-2" />
            <Text className="text-base font-extrabold text-white">Expiring Soon</Text>
          </View>
          <View className="bg-rose-500/20 border border-rose-500/30 px-3 py-0.5 rounded-full">
            <Text className="text-rose-400 text-[10px] font-black">
              {(stats?.membershipExpiring.today || 0) + (stats?.membershipExpiring.days1to3 || 0)} Immediate
            </Text>
          </View>
        </View>

        <View className="space-y-3">
          {/* Today */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-rose-500 mr-2.5 shadow-md shadow-rose-500" />
              <Text className="text-slate-300 text-sm font-semibold">Expiring Today</Text>
            </View>
            <Text className="text-white font-extrabold text-sm">{stats?.membershipExpiring.today || 0}</Text>
          </View>

          {/* 1-3 Days */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-orange-500 mr-2.5 shadow-md shadow-orange-500" />
              <Text className="text-slate-300 text-sm font-semibold">1-3 Days</Text>
            </View>
            <Text className="text-white font-extrabold text-sm">{stats?.membershipExpiring.days1to3 || 0}</Text>
          </View>

          {/* 4-8 Days */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-yellow-500 mr-2.5" />
              <Text className="text-slate-300 text-sm font-semibold">4-8 Days</Text>
            </View>
            <Text className="text-white font-extrabold text-sm">{stats?.membershipExpiring.days4to8 || 0}</Text>
          </View>

          {/* 9-15 Days */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-blue-550 mr-2.5" />
              <Text className="text-slate-300 text-sm font-semibold">9-15 Days</Text>
            </View>
            <Text className="text-white font-extrabold text-sm">{stats?.membershipExpiring.days9to15 || 0}</Text>
          </View>

          <View className="h-px bg-slate-800 my-1.5" />

          {/* This Month */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-slate-550 mr-2.5" />
              <Text className="text-slate-300 text-sm font-semibold">This Month</Text>
            </View>
            <Text className="text-white font-extrabold text-sm">{stats?.membershipExpiring.expiringThisMonth || 0}</Text>
          </View>

          {/* Expired < 30 days */}
          <View className="flex-row justify-between items-center py-1">
            <View className="flex-row items-center">
              <View className="h-2 w-2 rounded-full bg-red-900 mr-2.5 border border-red-800" />
              <Text className="text-slate-400 text-sm font-semibold">Expired (&lt;30d)</Text>
            </View>
            <Text className="text-rose-400 font-extrabold text-sm">{stats?.membershipExpiring.expiredUnder30Days || 0}</Text>
          </View>
        </View>
      </View>

      {/* Quick Action Buttons */}
      <Text className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 pl-1">Quick Actions</Text>
      <View className="flex-row justify-between mb-10">
        <TouchableOpacity
          onPress={() => router.push('/member-form')}
          activeOpacity={0.8}
          className="w-[48%] bg-blue-600 active:bg-blue-700 py-4 px-4 rounded-2xl items-center flex-row justify-center space-x-2 shadow-lg shadow-blue-500/25"
        >
          <Users size={16} color="#ffffff" className="mr-2" />
          <Text className="text-white font-black text-sm">Add Member</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/(tabs)/finance')}
          activeOpacity={0.8}
          className="w-[48%] bg-slate-900 active:bg-slate-800 py-4 px-4 rounded-2xl items-center flex-row justify-center space-x-2 border border-slate-850"
        >
          <DollarSign size={16} color="#cbd5e1" className="mr-2" />
          <Text className="text-slate-200 font-black text-sm">Record Payment</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
