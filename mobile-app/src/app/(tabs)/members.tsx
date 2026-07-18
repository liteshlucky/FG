import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, ScrollView, Modal, Alert } from 'react-native';
import { apiService } from '../../services/api';
import { Plus, Search, Calendar, DollarSign, Edit3, Trash2, Phone, ChevronRight, ChevronDown, Check, X, MoreVertical } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';

interface Member {
  _id: string;
  memberId: string;
  name: string;
  phone: string;
  status: string;
  paymentStatus: string;
  planName?: string;
  membershipEndDate?: string;
}

export default function MembersScreen() {
  const router = useRouter();
  const [members, setMembers] = useState<Member[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Search & Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [searchFocused, setSearchFocused] = useState(false);

  // Bottom Sheet Modals
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [statusPickerVisible, setStatusPickerVisible] = useState(false);
  const [paymentPickerVisible, setPaymentPickerVisible] = useState(false);

  const fetchMembers = async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    try {
      const params: any = { limit: 100 };
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (paymentFilter !== 'all') params.paymentStatus = paymentFilter;

      const res = await apiService.getMembers(params);
      if (res.success && res.data) {
        setMembers(res.data);
        setTotalCount(res.total || res.data.length);
      }
    } catch (e) {
      console.error('Error fetching members:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchMembers();
    }, [search, statusFilter, paymentFilter])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchMembers(true);
  };

  const handleOpenActions = (member: Member) => {
    setSelectedMember(member);
    setActionModalVisible(true);
  };

  const handleDeleteMember = (member: Member) => {
    setActionModalVisible(false);
    setTimeout(() => {
      Alert.alert(
        'Delete Member',
        `Are you sure you want to delete ${toTitleCase(member.name)}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Delete', 
            style: 'destructive', 
            onPress: async () => {
              try {
                const res = await apiService.deleteMember(member._id);
                if (res.success) {
                  fetchMembers();
                } else {
                  Alert.alert('Error', res.error || 'Failed to delete member');
                }
              } catch (err) {
                Alert.alert('Error', 'Failed to delete member');
              }
            } 
          }
        ]
      );
    }, 200);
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

  const getStatusStyles = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'active':
        return {
          container: 'bg-emerald-950/80 border-emerald-900/60',
          text: 'text-emerald-400'
        };
      case 'expired':
        return {
          container: 'bg-rose-950/80 border-rose-900/60',
          text: 'text-rose-400'
        };
      case 'pending':
        return {
          container: 'bg-amber-950/80 border-amber-900/60',
          text: 'text-amber-400'
        };
      default:
        return {
          container: 'bg-slate-800/80 border-slate-700/60',
          text: 'text-slate-400'
        };
    }
  };

  const getDaysLeft = (dateString?: string) => {
    if (!dateString) return { text: 'No active plan', isGreen: false };
    const end = new Date(dateString).getTime();
    const now = new Date().getTime();
    const diffDays = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    
    if (diffDays > 0) {
      return { text: `${diffDays} days left`, isGreen: true };
    } else if (diffDays === 0) {
      return { text: 'Expires today', isGreen: false };
    } else {
      return { text: `Expired ${Math.abs(diffDays)}d ago`, isGreen: false };
    }
  };

  const statusOptions = [
    { label: 'All Statuses', value: 'all' },
    { label: 'Active Members', value: 'Active' },
    { label: 'Expired Members', value: 'Expired' },
    { label: 'Pending Registrations', value: 'Pending' },
    { label: 'Inactive Members', value: 'Inactive' },
  ];

  const paymentOptions = [
    { label: 'All Payments', value: 'all' },
    { label: 'Paid', value: 'paid' },
    { label: 'Partial Payment', value: 'partial' },
    { label: 'Unpaid Dues', value: 'unpaid' },
  ];

  return (
    <View className="flex-1 bg-slate-950">
      {/* Top Header Row */}
      <View className="px-4 pt-4 pb-2 flex-row justify-between items-center">
        <View className="flex-row items-baseline">
          <Text className="text-xl font-semibold text-slate-100 tracking-tight">Members</Text>
          <Text className="text-xs font-normal text-slate-400 ml-1.5">({totalCount})</Text>
        </View>
        
        <TouchableOpacity
          onPress={() => router.push('/member-form')}
          activeOpacity={0.8}
          style={{ outlineStyle: 'none' } as any}
          className="bg-red-600 active:bg-red-700 px-3.5 py-2 rounded-xl flex-row items-center shadow-sm"
        >
          <Plus size={15} color="#ffffff" className="mr-1.5" />
          <Text className="text-white font-medium text-xs">Add Member</Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar & Dropdown Filter Row */}
      <View className="px-4 py-1.5 space-y-2">
        {/* Search Input */}
        <View 
          className={`flex-row items-center bg-slate-900 border rounded-2xl px-3.5 py-2.5 transition-all ${
            searchFocused ? 'border-blue-500/80 shadow-sm' : 'border-slate-800'
          }`}
        >
          <Search size={15} color={searchFocused ? "#3b82f6" : "#64748b"} className="mr-2.5" />
          <TextInput
            className="flex-1 text-slate-100 text-xs font-normal"
            placeholder="Search by name, email, phone, or ID..."
            placeholderTextColor="#64748b"
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            autoCorrect={false}
          />
        </View>

        {/* Compact Dropdown Selectors Bar */}
        <View className="flex-row items-center space-x-2 pb-1">
          {/* Status Dropdown Chip */}
          <TouchableOpacity
            onPress={() => setStatusPickerVisible(true)}
            style={{ outlineStyle: 'none' } as any}
            className="flex-1 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <Text className="text-slate-400 text-xs font-normal mr-1">Status:</Text>
              <Text className="text-blue-400 text-xs font-medium capitalize">
                {statusFilter === 'all' ? 'All' : statusFilter}
              </Text>
            </View>
            <ChevronDown size={14} color="#3b82f6" />
          </TouchableOpacity>

          {/* Payment Dropdown Chip */}
          <TouchableOpacity
            onPress={() => setPaymentPickerVisible(true)}
            style={{ outlineStyle: 'none' } as any}
            className="flex-1 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl flex-row items-center justify-between"
          >
            <View className="flex-row items-center">
              <Text className="text-slate-400 text-xs font-normal mr-1">Payment:</Text>
              <Text className="text-emerald-400 text-xs font-medium capitalize">
                {paymentFilter === 'all' ? 'All' : paymentFilter}
              </Text>
            </View>
            <ChevronDown size={14} color="#10b981" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Members Roster List */}
      {loading && !refreshing ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#3b82f6" />
        </View>
      ) : (
        <FlatList
          data={members}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 90, paddingTop: 4 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />
          }
          ListEmptyComponent={
            <View className="py-20 items-center justify-center">
              <Text className="text-slate-500 text-xs font-normal">No members found</Text>
            </View>
          }
          renderItem={({ item }) => {
            const daysInfo = getDaysLeft(item.membershipEndDate);
            const statusStyle = getStatusStyles(item.status);
            
            return (
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/member-detail', params: { id: item._id } })}
                activeOpacity={0.7}
                style={{ outlineStyle: 'none' } as any}
                className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 mb-3 space-y-2.5 shadow-sm"
              >
                {/* Row 1: Solid Avatar + Coral Red Name + Slate ID Tag */}
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 pr-2">
                    <View className={`h-10 w-10 rounded-full ${getAvatarBg(item.name)} items-center justify-center mr-3`}>
                      <Text className="text-white font-medium text-xs">{getInitials(item.name)}</Text>
                    </View>

                    <Text className="text-rose-400 text-base font-medium tracking-tight" numberOfLines={1}>
                      {toTitleCase(item.name)}
                    </Text>
                  </View>

                  <View className="flex-row items-center space-x-2">
                    <View className="bg-slate-800/80 border border-slate-700/60 px-2.5 py-1 rounded-lg">
                      <Text className="text-slate-400 font-normal text-xs">#{item.memberId || 'N/A'}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={(e) => {
                        e.stopPropagation();
                        handleOpenActions(item);
                      }}
                      style={{ outlineStyle: 'none' } as any}
                      className="p-1 rounded-lg bg-slate-800/60 active:bg-slate-700/60"
                    >
                      <MoreVertical size={16} color="#94a3b8" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Row 2: Dark Red Plan Badge (Left) + Dark Green Status Badge (Right) */}
                <View className="flex-row items-center justify-between pt-0.5">
                  {item.planName ? (
                    <View className="bg-rose-950/80 border border-rose-900/60 px-3 py-0.5 rounded-full">
                      <Text className="text-rose-300 text-xs font-normal">{item.planName}</Text>
                    </View>
                  ) : (
                    <View className="bg-slate-800/60 px-3 py-0.5 rounded-full">
                      <Text className="text-slate-400 text-xs font-normal">No active plan</Text>
                    </View>
                  )}

                  <View className={`px-3 py-0.5 rounded-full border ${statusStyle.container}`}>
                    <Text className={`text-xs font-normal capitalize ${statusStyle.text}`}>
                      {item.status || 'Active'}
                    </Text>
                  </View>
                </View>

                {/* Row 3: Phone + Days Left & Chevron */}
                <View className="flex-row items-center justify-between pt-1 border-t border-slate-800/50">
                  <View className="flex-row items-center">
                    <Phone size={12} color="#94a3b8" />
                    <Text className="text-slate-400 text-xs font-normal ml-1.5">
                      {item.phone || 'No phone'}
                    </Text>
                  </View>

                  <View className="flex-row items-center space-x-1.5">
                    <Text className={`text-xs font-normal ${daysInfo.isGreen ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {daysInfo.text}
                    </Text>
                    <ChevronRight size={15} color="#64748b" className="ml-1" />
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* 1. Status Filter Picker Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={statusPickerVisible}
        onRequestClose={() => setStatusPickerVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setStatusPickerVisible(false)}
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
              <Text className="text-white font-semibold text-base">Select Member Status Filter</Text>
              <TouchableOpacity onPress={() => setStatusPickerVisible(false)}>
                <X size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View className="space-y-2">
              {statusOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    setStatusFilter(opt.value);
                    setStatusPickerVisible(false);
                  }}
                  style={{ outlineStyle: 'none' } as any}
                  className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${
                    statusFilter === opt.value
                      ? 'bg-blue-600/20 border-blue-500/50'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <Text className={`text-sm font-medium ${statusFilter === opt.value ? 'text-blue-400 font-semibold' : 'text-slate-200'}`}>
                    {opt.label}
                  </Text>
                  {statusFilter === opt.value ? <Check size={16} color="#3b82f6" /> : null}
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* 2. Payment Filter Picker Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={paymentPickerVisible}
        onRequestClose={() => setPaymentPickerVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPaymentPickerVisible(false)}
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
              <Text className="text-white font-semibold text-base">Select Payment Status Filter</Text>
              <TouchableOpacity onPress={() => setPaymentPickerVisible(false)}>
                <X size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <View className="space-y-2">
              {paymentOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    setPaymentFilter(opt.value);
                    setPaymentPickerVisible(false);
                  }}
                  style={{ outlineStyle: 'none' } as any}
                  className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${
                    paymentFilter === opt.value
                      ? 'bg-emerald-600/20 border-emerald-500/50'
                      : 'bg-slate-950/60 border-slate-800'
                  }`}
                >
                  <Text className={`text-sm font-medium ${paymentFilter === opt.value ? 'text-emerald-400 font-semibold' : 'text-slate-200'}`}>
                    {opt.label}
                  </Text>
                  {paymentFilter === opt.value ? <Check size={16} color="#10b981" /> : null}
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* 3. Quick Actions Bottom Sheet Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={actionModalVisible}
        onRequestClose={() => setActionModalVisible(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setActionModalVisible(false)}
          style={{ outlineStyle: 'none' } as any}
          className="flex-1 bg-black/75 justify-end"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
            style={{ outlineStyle: 'none' } as any}
            className="bg-slate-900 border-t border-slate-800 rounded-t-3xl p-6 space-y-4"
          >
            {selectedMember ? (
              <View className="flex-row items-center justify-between border-b border-slate-800 pb-4 mb-2">
                <View className="flex-row items-center">
                  <View className={`h-12 w-12 rounded-full ${getAvatarBg(selectedMember.name)} items-center justify-center mr-3`}>
                    <Text className="text-white font-medium text-base">{getInitials(selectedMember.name)}</Text>
                  </View>
                  <View>
                    <Text className="text-rose-400 font-medium text-lg">{toTitleCase(selectedMember.name)}</Text>
                    <Text className="text-slate-400 text-xs font-normal">
                      ID #{selectedMember.memberId} • 📞 {selectedMember.phone || 'N/A'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity 
                  onPress={() => setActionModalVisible(false)}
                  style={{ outlineStyle: 'none' } as any}
                  className="bg-slate-800 p-2 rounded-full"
                >
                  <X size={18} color="#94a3b8" />
                </TouchableOpacity>
              </View>
            ) : null}

            <View className="space-y-3">
              {/* Renew */}
              <TouchableOpacity
                onPress={() => {
                  setActionModalVisible(false);
                  router.push({ pathname: '/member-detail', params: { id: selectedMember?._id } });
                }}
                style={{ outlineStyle: 'none' } as any}
                className="bg-purple-500/10 border border-purple-500/20 p-4 rounded-2xl flex-row items-center justify-between active:bg-purple-500/20"
              >
                <View className="flex-row items-center">
                  <View className="bg-purple-500/20 p-2.5 rounded-xl mr-3">
                    <Calendar size={20} color="#c084fc" />
                  </View>
                  <View>
                    <Text className="text-purple-300 font-medium text-base">Renew Membership</Text>
                    <Text className="text-purple-400/70 text-xs font-normal">Extend plan or switch membership</Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#c084fc" />
              </TouchableOpacity>

              {/* Pay */}
              <TouchableOpacity
                onPress={() => {
                  setActionModalVisible(false);
                  router.push({ pathname: '/member-detail', params: { id: selectedMember?._id } });
                }}
                style={{ outlineStyle: 'none' } as any}
                className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl flex-row items-center justify-between active:bg-emerald-500/20"
              >
                <View className="flex-row items-center">
                  <View className="bg-emerald-500/20 p-2.5 rounded-xl mr-3">
                    <DollarSign size={20} color="#4ade80" />
                  </View>
                  <View>
                    <Text className="text-emerald-300 font-medium text-base">Record Payment</Text>
                    <Text className="text-emerald-400/70 text-xs font-normal">Clear dues or add transaction</Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#4ade80" />
              </TouchableOpacity>

              {/* Edit */}
              <TouchableOpacity
                onPress={() => {
                  setActionModalVisible(false);
                  router.push({ pathname: '/member-form', params: { id: selectedMember?._id } });
                }}
                style={{ outlineStyle: 'none' } as any}
                className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl flex-row items-center justify-between active:bg-amber-500/20"
              >
                <View className="flex-row items-center">
                  <View className="bg-amber-500/20 p-2.5 rounded-xl mr-3">
                    <Edit3 size={20} color="#f87171" />
                  </View>
                  <View>
                    <Text className="text-amber-300 font-medium text-base">Edit Member Details</Text>
                    <Text className="text-amber-400/70 text-xs font-normal">Update contact, plan, or personal info</Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#f87171" />
              </TouchableOpacity>

              {/* Delete */}
              <TouchableOpacity
                onPress={() => selectedMember && handleDeleteMember(selectedMember)}
                style={{ outlineStyle: 'none' } as any}
                className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex-row items-center justify-between active:bg-rose-500/20"
              >
                <View className="flex-row items-center">
                  <View className="bg-rose-500/20 p-2.5 rounded-xl mr-3">
                    <Trash2 size={20} color="#ef4444" />
                  </View>
                  <View>
                    <Text className="text-rose-400 font-medium text-base">Delete Member</Text>
                    <Text className="text-rose-500/70 text-xs font-normal">Remove record permanently</Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#ef4444" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
