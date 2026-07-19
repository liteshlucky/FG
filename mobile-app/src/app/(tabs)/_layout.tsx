import React, { useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { LayoutDashboard, Users, CreditCard, Settings, Bell, X, CheckCheck, AlertCircle, Clock, TrendingUp } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { Alert, TouchableOpacity, View, Image, Text, Modal, ScrollView } from 'react-native';

export default function TabsLayout() {
  const { logout } = useAuth();
  const router = useRouter();
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);

  const notifications = [
    {
      id: '1',
      title: 'Memberships Expiring Soon',
      desc: '3 members (Srijit, Akash, Diptendu) have plans expiring within 48 hours.',
      time: '10m ago',
      type: 'warning',
      icon: Clock,
      color: 'text-amber-400',
      badgeBg: 'bg-amber-500/20',
      route: '/(tabs)/members'
    },
    {
      id: '2',
      title: 'Outstanding Dues Alert',
      desc: '₹48,500 in overdue fees pending collection across 18 members.',
      time: '1h ago',
      type: 'alert',
      icon: AlertCircle,
      color: 'text-rose-400',
      badgeBg: 'bg-rose-500/20',
      route: '/(tabs)/finance'
    },
    {
      id: '3',
      title: 'Revenue Milestone Achieved',
      desc: 'Total income surpassed ₹2,30,000 for the current active month.',
      time: '3h ago',
      type: 'success',
      icon: TrendingUp,
      color: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/20',
      route: '/(tabs)/finance'
    }
  ];

  return (
    <>
      <Tabs
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0f172a', // slate-900
            borderBottomWidth: 1,
            borderBottomColor: '#1e293b', // slate-800
          },
          headerTitleStyle: {
            color: '#f8fafc', // slate-50
            fontWeight: 'bold',
          },
          headerLeft: () => (
            <View className="pl-2 flex-row items-center space-x-2">
              <Image
                source={require('../../../assets/images/logo.png')}
                style={{ width: 48, height: 48 }}
                resizeMode="contain"
              />
            </View>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setNotifModalVisible(true)}
              style={{ outlineStyle: 'none' } as any}
              className="pr-4 justify-center items-center"
            >
              <View className="bg-slate-800 border border-slate-700 p-2 rounded-xl relative">
                <Bell size={18} color="#f8fafc" />
                {unreadCount > 0 ? (
                  <View className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 rounded-full items-center justify-center border border-slate-900 shadow-sm">
                    <Text className="text-[9px] font-bold text-white">{unreadCount}</Text>
                  </View>
                ) : null}
              </View>
            </TouchableOpacity>
          ),
          tabBarStyle: {
            backgroundColor: '#0f172a',
            borderTopWidth: 1,
            borderTopColor: '#1e293b',
            height: 68,
            paddingBottom: 10,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
          tabBarActiveTintColor: '#3b82f6', // blue-500
          tabBarInactiveTintColor: '#64748b', // slate-500
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="members"
        options={{
          title: 'Members',
          tabBarLabel: 'Members',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Finance Hub',
          tabBarLabel: 'Finance',
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      />
      </Tabs>

      {/* Notifications Bottom Sheet Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={notifModalVisible}
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setNotifModalVisible(false)}
          style={{ outlineStyle: 'none' } as any}
          className="flex-1 bg-black/75 justify-end"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={{ outlineStyle: 'none' } as any}
            className="bg-slate-900 border-t border-slate-800 rounded-t-3xl p-5 space-y-4 max-h-[80%]"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between border-b border-slate-800 pb-3 mb-1">
              <View className="flex-row items-center space-x-2">
                <Bell size={18} color="#3b82f6" />
                <Text className="text-white font-bold text-base">Notifications</Text>
                {unreadCount > 0 ? (
                  <View className="bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-500/40">
                    <Text className="text-rose-400 text-[10px] font-bold">{unreadCount} new</Text>
                  </View>
                ) : null}
              </View>

              <View className="flex-row items-center space-x-3">
                {unreadCount > 0 ? (
                  <TouchableOpacity
                    onPress={() => setUnreadCount(0)}
                    style={{ outlineStyle: 'none' } as any}
                    className="flex-row items-center space-x-1"
                  >
                    <CheckCheck size={14} color="#64748b" />
                    <Text className="text-slate-400 text-xs font-medium">Clear</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                  <X size={18} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Notifications List */}
            <ScrollView className="space-y-2 my-1">
              {notifications.map((item) => {
                const IconComponent = item.icon;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => {
                      setNotifModalVisible(false);
                      router.push(item.route as any);
                    }}
                    style={{ outlineStyle: 'none' } as any}
                    className="bg-slate-950/70 border border-slate-800/80 p-3.5 rounded-2xl flex-row items-start space-x-3 active:bg-slate-800/80 mb-2 shadow-sm"
                  >
                    <View className={`p-2.5 rounded-xl ${item.badgeBg}`}>
                      <IconComponent size={18} color={item.type === 'warning' ? '#fb923c' : item.type === 'alert' ? '#f87171' : '#4ade80'} />
                    </View>

                    <View className="flex-1">
                      <View className="flex-row justify-between items-center mb-0.5">
                        <Text className={`text-xs font-bold ${item.color}`}>{item.title}</Text>
                        <Text className="text-slate-500 text-[10px] font-normal">{item.time}</Text>
                      </View>
                      <Text className="text-slate-300 text-xs font-normal leading-relaxed">{item.desc}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}
