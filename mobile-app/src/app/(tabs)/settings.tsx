import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { User, Mail, LogOut, Shield } from 'lucide-react-native';
import ScreenBackground from '../../components/ScreenBackground';

export default function SettingsScreen() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout }
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScreenBackground />
      <View className="bg-transparent" style={{ paddingTop: 100, paddingBottom: 32, flex: 1 }}>
      <View className="space-y-6">
        {/* User Card */}
        <View className="bg-slate-900 border border-slate-800 p-6 rounded-2xl items-center mb-6">
          <View className="h-20 w-20 rounded-full bg-blue-600/10 items-center justify-center mb-4 border border-blue-500/20">
            <User size={40} className="text-blue-500" />
          </View>
          <Text className="text-xl font-medium text-white">{user?.name || 'Admin User'}</Text>
          <Text className="text-slate-400 text-sm mt-1">Gym Administrator</Text>
        </View>

        {/* Info Rows */}
        <View className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          <View className="flex-row items-center justify-between py-2 border-b border-slate-800">
            <View className="flex-row items-center">
              <Mail size={16} className="text-slate-400 mr-3" />
              <Text className="text-slate-300 text-sm">Email Address</Text>
            </View>
            <Text className="text-white text-sm font-semibold">{user?.email || 'N/A'}</Text>
          </View>

          <View className="flex-row items-center justify-between py-2">
            <View className="flex-row items-center">
              <Shield size={16} className="text-slate-400 mr-3" />
              <Text className="text-slate-300 text-sm">Role Privilege</Text>
            </View>
            <Text className="text-blue-400 text-sm font-medium uppercase">Super Admin</Text>
          </View>
        </View>
      </View>

      {/* Logout button at the bottom */}
      <TouchableOpacity
        onPress={handleLogout}
        className="w-full bg-rose-500/10 border border-rose-500/20 active:bg-rose-500/20 rounded-xl py-4 items-center justify-center flex-row space-x-2 mb-6"
      >
        <LogOut size={18} className="text-rose-500 mr-2" />
        <Text className="text-rose-500 font-medium text-base">Sign Out</Text>
      </TouchableOpacity>
      </View>
    </View>
  );
}
