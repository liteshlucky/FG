import React, { useState, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native';
import { apiService } from '../../services/api';
import ScreenBackground from '../../components/ScreenBackground';
import { Clock, MapPin, CheckCircle2, XCircle, ChevronRight, Fingerprint } from 'lucide-react-native';
import { useFocusEffect, useRouter } from 'expo-router';

export default function StaffScreen() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchStaffData = async () => {
    try {
      const [trainersRes, attendanceRes] = await Promise.all([
        apiService.getAllTrainers(),
        apiService.getAllAttendance('Trainer')
      ]);

      if (trainersRes.success && trainersRes.data) {
        const trainers = trainersRes.data;
        const attendanceData = attendanceRes.success && attendanceRes.data ? attendanceRes.data : [];

        // Merge trainers with their attendance
        const merged = trainers.map((trainer: any) => {
          const attendanceRecord = attendanceData.find((a: any) => a.userId?._id === trainer._id || a.userId?.id === trainer._id);
          return {
            ...trainer,
            attendance: attendanceRecord || null
          };
        });

        setStaffList(merged);
      }
    } catch (e) {
      console.error('Error fetching staff data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchStaffData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchStaffData();
  };

  const getInitials = (name: string) => {
    if (!name) return 'S';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScreenBackground />
      {/* Top Header Row */}
      <View className="px-4 pb-4 flex-row justify-between items-center" style={{ paddingTop: 100 }}>
        <View>
          <Text className="text-xl font-semibold text-slate-100 tracking-tight">Staff Directory</Text>
          <Text className="text-xs font-normal text-slate-400 mt-0.5">View all staff & today's attendance</Text>
        </View>
      </View>

      {loading && !refreshing ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : (
        <FlatList
          data={staffList}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 90, paddingTop: 4 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
          }
          ListEmptyComponent={
            <View className="py-20 items-center justify-center">
              <Text className="text-slate-500 text-sm font-medium">No staff members found</Text>
            </View>
          }
          renderItem={({ item }) => {
            const att = item.attendance;
            const isCheckedIn = att?.status === 'checked-in';
            const isCheckedOut = att?.status === 'checked-out';
            
            return (
              <TouchableOpacity
                onPress={() => router.push(`/staff-detail?id=${item._id}&name=${encodeURIComponent(item.name)}&phone=${encodeURIComponent(item.phone || '')}&email=${encodeURIComponent(item.email || '')}&trainerId=${item.trainerId || ''}`)}
                className="mb-4 shadow-sm"
                activeOpacity={0.7}
              >
                <View className="rounded-[24px] overflow-hidden border border-slate-700/60 p-5 bg-slate-900/80">
                  <View className="flex-row items-center justify-between mb-4">
                    <View className="flex-row items-center flex-1 pr-2">
                      <View className="h-12 w-12 rounded-full items-center justify-center mr-4 bg-blue-600 shadow-sm border border-blue-400/30">
                        <Text className="text-white font-bold text-sm tracking-widest">{getInitials(item.name)}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-slate-100 text-lg font-bold tracking-tight" numberOfLines={1}>
                          {item.name || 'Unknown Staff'}
                        </Text>
                        <View className="flex-row items-center mt-1">
                          <Fingerprint size={12} color="#94a3b8" className="mr-1" />
                          <Text className="text-slate-400 text-xs">{item.trainerId || 'N/A'}</Text>
                        </View>
                      </View>
                    </View>
                    
                    <View className="shrink-0">
                      {isCheckedIn ? (
                        <View className="px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 flex-row items-center">
                          <CheckCircle2 size={14} color="#34d399" className="mr-1.5" />
                          <Text className="text-emerald-400 text-xs font-bold tracking-wider uppercase">Present</Text>
                        </View>
                      ) : isCheckedOut ? (
                        <View className="px-3 py-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 flex-row items-center">
                          <Clock size={14} color="#60a5fa" className="mr-1.5" />
                          <Text className="text-blue-400 text-xs font-bold tracking-wider uppercase">Completed</Text>
                        </View>
                      ) : (
                        <View className="px-3 py-1.5 rounded-full border border-slate-600/50 bg-slate-800/80 flex-row items-center">
                          <XCircle size={14} color="#94a3b8" className="mr-1.5" />
                          <Text className="text-slate-400 text-xs font-bold tracking-wider uppercase">Absent</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Timings */}
                  <View className="flex-row items-center justify-between bg-slate-950/60 p-4 rounded-2xl border border-white/5">
                    <View className="flex-1">
                      <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-widest mb-1.5">Check In</Text>
                      <Text className="text-slate-100 font-medium text-base">
                        {att?.checkInTime ? new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                      </Text>
                    </View>
                    
                    <View className="h-full w-[1px] bg-slate-700/50 mx-4" />
                    
                    <View className="flex-1">
                      <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-widest mb-1.5 text-right">Check Out</Text>
                      <Text className="text-slate-100 font-medium text-base text-right">
                        {att?.checkOutTime ? new Date(att.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                      </Text>
                    </View>
                  </View>

                  {/* Location Status */}
                  {att?.locationStatus && (
                    <View className="mt-4 flex-row items-center justify-end">
                      <MapPin size={14} color={att.locationStatus === 'verified' ? '#34d399' : '#fbbf24'} className="mr-1.5" />
                      <Text className={`text-xs font-semibold tracking-wide ${att.locationStatus === 'verified' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {att.locationStatus === 'verified' ? 'Location Verified' : 'Location Not Matched'}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}
