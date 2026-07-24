import React, { useState, useEffect, useRef } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { LayoutDashboard, Users, CreditCard, Settings, Bell, X, CheckCheck, AlertCircle, Clock, TrendingUp, Plus, ClipboardList } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { Alert, TouchableOpacity, View, Image, Text, Modal, ScrollView, Animated, Dimensions, LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

function TabIcon({ isFocused, icon: IconComponent }: any) {
  const translateYAnim = useRef(new Animated.Value(isFocused ? -24 : 0)).current;

  useEffect(() => {
    if (isFocused) {
      Animated.spring(translateYAnim, {
        toValue: -24,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.spring(translateYAnim, {
        toValue: 0,
        friction: 6,
        tension: 100,
        useNativeDriver: true,
      }).start();
    }
  }, [isFocused]);

  return (
    <Animated.View style={{ transform: [{ translateY: translateYAnim }] }}>
      <IconComponent size={24} color={isFocused ? "#ffffff" : "#64748b"} />
    </Animated.View>
  );
}

function CustomTabBar({ state, descriptors, navigation }: any) {
  const [dockWidth, setDockWidth] = useState(screenWidth - 32);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const onLayout = (event: LayoutChangeEvent) => {
    setDockWidth(event.nativeEvent.layout.width);
  };

  const { user } = useAuth();
  const visibleRoutes = state.routes.filter((r: any) => {
    const role = user?.role || 'admin'; // fallback for old sessions
    if (r.name === 'settings') return false;
    if (r.name === 'staff' && role !== 'admin' && role !== 'support') return false;
    return true;
  });
  const tabWidth = dockWidth / visibleRoutes.length;

  const sliderWidth = 100;

  const activeVisibleIndex = visibleRoutes.findIndex((r: any) => r.key === state.routes[state.index].key);
  const activeIdx = activeVisibleIndex !== -1 ? activeVisibleIndex : 0;

  const targetX = activeIdx * tabWidth + (tabWidth / 2) - (sliderWidth / 2);

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: targetX,
      friction: 6,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [targetX]);

  // U-shaped cutout path
  const pathData = `
    M 0 0
    C 20 0, 28 38, 50 38
    C 72 38, 80 0, 100 0
    Z
  `;

  return (
    <View className="absolute bottom-6 left-4 right-4 z-50 bg-transparent">
      <View
        onLayout={onLayout}
        className="w-full bg-[#151c2c] rounded-3xl h-16 flex-row items-center px-0 shadow-2xl relative"
        style={{ overflow: 'visible' }}
      >
        {/* The Sliding Cutout Mask & Active Button Background */}
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: sliderWidth,
            height: 64,
            transform: [{ translateX: slideAnim }],
            zIndex: 10,
          }}
        >
          {/* Fake Cutout Mask (Matches Screen Background #090d16) */}
          <Svg width={sliderWidth} height={40} viewBox={`0 0 ${sliderWidth} 40`}>
            <Path d={pathData} fill="#090d16" />
          </Svg>

          {/* Active Orange Button Background */}
          <View
            style={{
              position: 'absolute',
              top: -18,
              left: 24, // (100 - 52) / 2 = 24
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: '#ff6000',
              shadowColor: '#ff5a00',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.5,
              shadowRadius: 8,
              elevation: 8,
            }}
          />
        </Animated.View>

        {/* The Tab Icons Row */}
        <View style={{ flex: 1, flexDirection: 'row', height: '100%', zIndex: 20 }}>
          {visibleRoutes.map((route: any, index: number) => {
            const { options } = descriptors[route.key];
            const isFocused = state.routes[state.index].key === route.key;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            let IconComponent = LayoutDashboard;
            if (route.name === 'index') IconComponent = LayoutDashboard;
            if (route.name === 'members') IconComponent = Users;
            if (route.name === 'finance') IconComponent = CreditCard;
            if (route.name === 'staff') IconComponent = ClipboardList;

            return (
              <TouchableOpacity
                key={route.key}
                onPress={onPress}
                style={{ flex: 1, outlineStyle: 'none' } as any}
                className="items-center justify-center h-full"
              >
                <TabIcon isFocused={isFocused} icon={IconComponent} />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { logout, user } = useAuth();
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
    <View style={{ flex: 1, backgroundColor: '#020617' }}>

      <Tabs
        tabBar={(props) => <CustomTabBar {...props} />}
        sceneContainerStyle={{ backgroundColor: 'transparent' }}
        screenOptions={{
          headerTransparent: true,
          header: ({ route, options, navigation }) => {
            const title = options.title !== undefined ? options.title : route.name;

            return (
              <LinearGradient
                colors={['rgba(2,6,23,1)', 'rgba(2,6,23,0.95)', 'rgba(2,6,23,0.8)', 'rgba(2,6,23,0)']}
                locations={[0, 0.4, 0.7, 1]}
                className="pt-14 pb-4 px-5"
                style={{ pointerEvents: 'box-none' }}
              >
                <View className="bg-[#151c2c] rounded-[24px] h-16 flex-row justify-between items-center mt-4 mx-3 px-4 shadow-xl border border-white/5">

                  {/* Left: Logo & Title */}
                  <View className="flex-row items-center space-x-3">
                    <Image
                      source={require('../../../assets/images/logo.png')}
                      style={{ width: 36, height: 36 }}
                      resizeMode="contain"
                    />
                    <Text className="text-white font-bold text-xl tracking-tight">{title}</Text>
                  </View>

                  {/* Right: Actions */}
                  <View className="flex-row items-center space-x-2">
                    <TouchableOpacity
                      onPress={() => router.push('/(tabs)/settings')}
                      style={{ outlineStyle: 'none' } as any}
                      className="h-10 w-10 bg-white/5 rounded-full items-center justify-center border border-white/10 active:bg-white/10"
                    >
                      <Settings size={18} color="#cbd5e1" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => setNotifModalVisible(true)}
                      style={{ outlineStyle: 'none' } as any}
                      className="h-10 w-10 bg-white/5 rounded-full items-center justify-center border border-white/10 active:bg-white/10 relative"
                    >
                      <Bell size={18} color="#cbd5e1" />
                      {unreadCount > 0 ? (
                        <View className="absolute top-0 right-0 h-3.5 w-3.5 bg-[#ff6000] rounded-full items-center justify-center border-[1.5px] border-[#151c2c]">
                          <Text className="text-[8px] font-bold text-white">{unreadCount}</Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  </View>
                </View>
              </LinearGradient>
            );
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Dashboard',
          }}
        />
        <Tabs.Screen
          name="members"
          options={{
            title: 'Members',
          }}
        />
        <Tabs.Screen
          name="finance"
          options={{
            title: 'Finance Hub',
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            href: null,
          }}
        />
        <Tabs.Screen
          name="staff"
          options={{
            title: 'Staff',
            href: (!user?.role || user?.role === 'admin' || user?.role === 'support') ? '/(tabs)/staff' : null,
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
                <Text className="text-white font-medium text-base">Notifications</Text>
                {unreadCount > 0 ? (
                  <View className="bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-500/40">
                    <Text className="text-rose-400 text-[10px] font-medium">{unreadCount} new</Text>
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
                        <Text className={`text-xs font-medium ${item.color}`}>{item.title}</Text>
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
    </View>
  );
}
