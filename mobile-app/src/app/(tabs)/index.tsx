import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Dimensions } from 'react-native';
import { apiService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ScreenBackground from '../../components/ScreenBackground';
import {
  Users, UserCheck, UserX, UserPlus, DollarSign,
  Calendar, AlertCircle, Bell, Activity, ArrowUpRight,
  Clock, CheckCircle2, ChevronRight, Wallet
} from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

const { width, height } = Dimensions.get('window');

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

  // Attendance state
  const [attendance, setAttendance] = useState<any>(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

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

  const fetchAttendance = async () => {
    if (user?.role === 'trainer') {
      try {
        const res = await apiService.getAttendance();
        if (res.success) setAttendance(res.data);
      } catch (e) {
        console.error('Failed to load attendance:', e);
      }
    }
  };

  const handleAttendance = async (action: 'check-in' | 'check-out') => {
    setAttendanceLoading(true);
    try {
      let locationData = null;
      // Request location permission
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        locationData = await Location.getCurrentPositionAsync({});
      }
      
      const res = await apiService.markAttendance(action, locationData);
      if (res.success) {
        setAttendance(res.data);
        alert(res.message);
      } else {
        alert(res.error || 'Failed to mark attendance');
      }
    } catch (error) {
      console.error('Error marking attendance:', error);
      alert('Error marking attendance. Please check permissions.');
    } finally {
      setAttendanceLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStats();
      fetchAttendance();
    }, [user?.role])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
    fetchAttendance();
  };

  if (loading && !stats) {
    return (
      <View className="flex-1 items-center justify-center bg-[#020617]">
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
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScreenBackground />

      <ScrollView
        className="flex-1 px-3"
        contentContainerStyle={{ paddingTop: 100, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
        }
      >
        {/* Welcome Banner */}
        <View className="mb-6 flex-row items-center justify-between bg-white/5 border border-white/10 p-4 rounded-[28px] overflow-hidden">
          <View className="flex-row items-center space-x-3">
            <View className="h-11 w-11 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Text className="text-white font-semibold text-lg">{user?.name?.[0] || 'A'}</Text>
            </View>
            <View className="pl-3">
              <Text className="text-slate-300 text-[11px] font-medium uppercase tracking-widest mb-0.5">Welcome back</Text>
              <Text className="text-xl font-semibold text-white leading-tight">{user?.name || 'Admin'}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            className="bg-white/10 border border-white/10 p-3 rounded-full"
          >
            <Bell size={20} className="text-white" />
          </TouchableOpacity>
        </View>

        {/* Trainer Attendance Card */}
        {user?.role === 'trainer' && (
          <View className="mb-6 bg-white/5 border border-white/10 p-5 rounded-[28px] overflow-hidden">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-white font-semibold text-base">Today's Attendance</Text>
              {attendance?.checkIn && attendance?.checkOut ? (
                <View className="bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30">
                  <Text className="text-emerald-400 text-xs font-bold">Completed</Text>
                </View>
              ) : attendance?.checkIn ? (
                <View className="bg-amber-500/20 px-3 py-1 rounded-full border border-amber-500/30">
                  <Text className="text-amber-400 text-xs font-bold">Checked In</Text>
                </View>
              ) : null}
            </View>
            
            <View className="flex-row items-center justify-between">
              {attendance?.checkIn ? (
                <View className="flex-1 mr-2">
                  <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Check In Time</Text>
                  <Text className="text-white font-medium text-sm">
                    {new Date(attendance.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => handleAttendance('check-in')}
                  disabled={attendanceLoading}
                  className="flex-1 mr-2 bg-blue-500/20 py-3 rounded-xl border border-blue-500/40 items-center justify-center flex-row"
                >
                  {attendanceLoading ? (
                     <ActivityIndicator size="small" color="#60a5fa" />
                  ) : (
                     <>
                        <Clock size={16} className="text-blue-400 mr-2" />
                        <Text className="text-blue-400 font-semibold text-sm">Check In</Text>
                     </>
                  )}
                </TouchableOpacity>
              )}

              {attendance?.checkIn && !attendance?.checkOut ? (
                <TouchableOpacity
                  onPress={() => handleAttendance('check-out')}
                  disabled={attendanceLoading}
                  className="flex-1 ml-2 bg-rose-500/20 py-3 rounded-xl border border-rose-500/40 items-center justify-center flex-row"
                >
                  {attendanceLoading ? (
                     <ActivityIndicator size="small" color="#fb7185" />
                  ) : (
                     <>
                        <Clock size={16} className="text-rose-400 mr-2" />
                        <Text className="text-rose-400 font-semibold text-sm">Check Out</Text>
                     </>
                  )}
                </TouchableOpacity>
              ) : attendance?.checkOut ? (
                <View className="flex-1 ml-2">
                  <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Check Out Time</Text>
                  <Text className="text-white font-medium text-sm">
                    {new Date(attendance.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              ) : (
                <View className="flex-1 ml-2 bg-white/5 py-3 rounded-xl border border-white/5 items-center justify-center">
                  <Text className="text-slate-500 font-semibold text-sm">Check Out</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Hero Stats Grid */}
        <View className="flex-row flex-wrap justify-between mb-2">
          {heroStats.map((stat, index) => (
            <TouchableOpacity
              key={index}
              activeOpacity={0.7}
              onPress={() => router.push('/(tabs)/members')}
              className="w-[48%] mb-4 rounded-[28px] overflow-hidden"
            >
              <View className="bg-white/5 border border-white/10 p-5 h-full rounded-[28px]">
                <View className="absolute right-0 top-0 -mr-4 -mt-4 h-16 w-16 rounded-full bg-gradient-to-br from-white/5 to-white/10"></View>
                <View className="flex-row justify-between items-center mb-4">
                  <View className={`${stat.bgColor} p-2.5 rounded-xl border border-white/5`}>
                    <stat.icon size={20} className={stat.textColor} />
                  </View>
                  <Text className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full overflow-hidden">
                    {stat.trend}
                  </Text>
                </View>
                <Text className="text-3xl font-bold text-white tracking-tight">{stat.value}</Text>
                <Text className="text-slate-200 text-sm font-medium mt-1">{stat.name}</Text>
                <Text className="text-slate-400 text-[11px] mt-0.5">{stat.subtext}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Interactive Gauge Panel */}
        <View className="bg-white/5 border border-white/10 p-5 rounded-[28px] mb-6 overflow-hidden">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-slate-200 text-xs font-semibold uppercase tracking-wider">Active Client Ratio</Text>
            <Text className="text-blue-400 font-bold text-sm">{activePercent}% Active</Text>
          </View>
          {/* Custom Progress Bar */}
          <View className="w-full h-3 bg-black/40 rounded-full overflow-hidden mb-3 border border-white/5">
            <LinearGradient
              colors={['#3b82f6', '#34d399']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: `${activePercent}%`, height: '100%' }}
              className="rounded-full"
            />
          </View>
          <Text className="text-[11px] text-slate-400 font-medium leading-relaxed">
            <Text className="text-white font-bold">{stats?.activeClients}</Text> active members out of <Text className="text-white font-bold">{stats?.totalClients}</Text> total registered gym users.
          </Text>
        </View>

        {/* Daily Operations Section */}
        <View className="bg-white/5 border border-white/10 p-5 rounded-[28px] mb-6 overflow-hidden">
          <View className="flex-row items-center mb-5 border-b border-white/10 pb-4">
            <Activity size={20} className="text-blue-400 mr-2.5" />
            <Text className="text-lg font-semibold text-white">Daily Operations</Text>
          </View>
          <View className="flex-row justify-between">
            <View className="items-center flex-1 py-1">
              <UserCheck size={24} className="text-emerald-400 mb-2" />
              <Text className="text-xl font-bold text-white">{stats?.todaysPresent || 0}</Text>
              <Text className="text-slate-300 text-[10px] text-center font-semibold uppercase tracking-wider mt-1">Present</Text>
            </View>
            <View className="w-px bg-white/10" />
            <View className="items-center flex-1 py-1">
              <UserX size={24} className="text-rose-400 mb-2" />
              <Text className="text-xl font-bold text-white">{stats?.todaysAbsent || 0}</Text>
              <Text className="text-slate-300 text-[10px] text-center font-semibold uppercase tracking-wider mt-1">Absent</Text>
            </View>
            <View className="w-px bg-white/10" />
            <View className="items-center flex-1 py-1">
              <Users size={24} className="text-blue-400 mb-2" />
              <Text className="text-xl font-bold text-white">{stats?.totalTrainers || 0}</Text>
              <Text className="text-slate-300 text-[10px] text-center font-semibold uppercase tracking-wider mt-1">Trainers</Text>
            </View>
            <View className="w-px bg-white/10" />
            <View className="items-center flex-1 py-1">
              <Clock size={24} className="text-amber-400 mb-2" />
              <Text className="text-xl font-bold text-white">0</Text>
              <Text className="text-slate-300 text-[10px] text-center font-semibold uppercase tracking-wider mt-1">Follows</Text>
            </View>
          </View>
        </View>

        {/* Financials & Statuses */}
        <View className="flex-row justify-between mb-6">
          {/* Financial Overview Card */}
          <View className="w-[48%] bg-white/5 border border-white/10 p-5 rounded-[28px] justify-between overflow-hidden">
            <View className="border-b border-white/10 pb-3 mb-4 flex-row items-center">
              <Wallet size={16} className="text-emerald-400 mr-2" />
              <Text className="text-sm font-semibold text-white">Financials</Text>
            </View>
            <View className="space-y-3">
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/(tabs)/finance')}
                className="bg-white/5 border border-white/5 p-3 rounded-2xl flex-row items-center justify-between"
              >
                <View className="flex-row items-center">
                  <AlertCircle size={14} className="text-rose-500 mr-2" />
                  <Text className="text-slate-300 text-[10px] font-semibold uppercase tracking-wide">Overdue</Text>
                </View>
                <Text className="text-white font-bold text-sm">{stats?.totalOverdue || 0}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => router.push('/(tabs)/finance')}
                className="bg-white/5 border border-white/5 p-3 rounded-2xl flex-row items-center justify-between"
              >
                <View className="flex-row items-center">
                  <Calendar size={14} className="text-blue-500 mr-2" />
                  <Text className="text-slate-300 text-[10px] font-semibold uppercase tracking-wide">Today</Text>
                </View>
                <Text className="text-white font-bold text-sm">{stats?.todaysDues || 0}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Client Status Badge Grid */}
          <View className="w-[48%] bg-white/5 border border-white/10 p-5 rounded-[28px] overflow-hidden">
            <View className="border-b border-white/10 pb-3 mb-4 flex-row items-center">
              <Users size={16} className="text-violet-400 mr-2" />
              <Text className="text-sm font-semibold text-white">Statuses</Text>
            </View>
            <View className="flex-row flex-wrap justify-between gap-y-3">
              <View className="w-[47%] bg-white/5 p-2.5 rounded-xl items-center border border-white/10">
                <Text className="text-slate-200 font-bold text-sm">{stats?.inactiveClients || 0}</Text>
                <Text className="text-[9px] text-slate-400 font-semibold uppercase mt-1 text-center">Inactive</Text>
              </View>
              <View className="w-[47%] bg-emerald-500/10 p-2.5 rounded-xl items-center border border-emerald-500/20">
                <Text className="text-emerald-400 font-bold text-sm">{stats?.renewedThisMonth || 0}</Text>
                <Text className="text-[9px] text-emerald-500 font-semibold uppercase mt-1 text-center">Renewed</Text>
              </View>
              <View className="w-[47%] bg-rose-500/10 p-2.5 rounded-xl items-center border border-rose-500/20">
                <Text className="text-rose-400 font-bold text-sm">{stats?.noMembership || 0}</Text>
                <Text className="text-[9px] text-rose-500 font-semibold uppercase mt-1 text-center">No Plan</Text>
              </View>
              <View className="w-[47%] bg-amber-500/10 p-2.5 rounded-xl items-center border border-amber-500/20">
                <Text className="text-amber-400 font-bold text-sm">{stats?.pendingClients || 0}</Text>
                <Text className="text-[9px] text-amber-500 font-semibold uppercase mt-1 text-center">Pending</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Expiring Soon Section */}
        <View className="bg-white/5 border border-white/10 p-5 rounded-[28px] mb-6 overflow-hidden">
          <View className="flex-row items-center justify-between mb-5 border-b border-white/10 pb-4">
            <View className="flex-row items-center">
              <Clock size={20} className="text-rose-500 mr-2.5" />
              <Text className="text-lg font-semibold text-white">Expiring Soon</Text>
            </View>
            <View className="bg-rose-500/20 border border-rose-500/30 px-3.5 py-1 rounded-full">
              <Text className="text-rose-400 text-[11px] font-bold">
                {(stats?.membershipExpiring.today || 0) + (stats?.membershipExpiring.days1to3 || 0)} Immediate
              </Text>
            </View>
          </View>

          <View className="space-y-3.5">
            {/* Today */}
            <View className="flex-row justify-between items-center bg-white/5 p-3 rounded-2xl border border-white/5">
              <View className="flex-row items-center">
                <View className="h-2.5 w-2.5 rounded-full bg-rose-500 mr-3 shadow-md shadow-rose-500" />
                <Text className="text-slate-200 text-sm font-semibold">Expiring Today</Text>
              </View>
              <Text className="text-white font-bold text-sm">{stats?.membershipExpiring.today || 0}</Text>
            </View>

            {/* 1-3 Days */}
            <View className="flex-row justify-between items-center px-2 py-1">
              <View className="flex-row items-center">
                <View className="h-2 w-2 rounded-full bg-orange-500 mr-3 shadow-md shadow-orange-500" />
                <Text className="text-slate-300 text-sm font-medium">1-3 Days</Text>
              </View>
              <Text className="text-white font-semibold text-sm">{stats?.membershipExpiring.days1to3 || 0}</Text>
            </View>

            {/* 4-8 Days */}
            <View className="flex-row justify-between items-center px-2 py-1">
              <View className="flex-row items-center">
                <View className="h-2 w-2 rounded-full bg-yellow-500 mr-3" />
                <Text className="text-slate-300 text-sm font-medium">4-8 Days</Text>
              </View>
              <Text className="text-white font-semibold text-sm">{stats?.membershipExpiring.days4to8 || 0}</Text>
            </View>

            {/* 9-15 Days */}
            <View className="flex-row justify-between items-center px-2 py-1">
              <View className="flex-row items-center">
                <View className="h-2 w-2 rounded-full bg-blue-400 mr-3" />
                <Text className="text-slate-300 text-sm font-medium">9-15 Days</Text>
              </View>
              <Text className="text-white font-semibold text-sm">{stats?.membershipExpiring.days9to15 || 0}</Text>
            </View>

            <View className="h-px bg-white/10 my-1" />

            {/* This Month */}
            <View className="flex-row justify-between items-center px-2 py-1">
              <View className="flex-row items-center">
                <View className="h-2 w-2 rounded-full bg-slate-400 mr-3" />
                <Text className="text-slate-300 text-sm font-medium">This Month</Text>
              </View>
              <Text className="text-white font-semibold text-sm">{stats?.membershipExpiring.expiringThisMonth || 0}</Text>
            </View>

            {/* Expired < 30 days */}
            <View className="flex-row justify-between items-center px-2 py-1 bg-rose-500/10 rounded-xl mt-2 p-2 border border-rose-500/20">
              <View className="flex-row items-center">
                <View className="h-2 w-2 rounded-full bg-red-500 mr-3 border border-red-400" />
                <Text className="text-rose-300 text-sm font-medium">Expired (&lt;30d)</Text>
              </View>
              <Text className="text-rose-400 font-bold text-sm">{stats?.membershipExpiring.expiredUnder30Days || 0}</Text>
            </View>
          </View>
        </View>

        {/* Bottom Padding */}
        <View className="h-10" />
      </ScrollView>
    </View>
  );
}
