import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiService } from '../services/api';
import { Phone, Mail, Calendar, CreditCard, User, Edit, Trash2, ArrowLeft, DollarSign, Award, Clock } from 'lucide-react-native';

interface MemberDetails {
  _id: string;
  memberId: string;
  name: string;
  phone: string;
  email?: string;
  status: string;
  joinDate: string;
  membershipStartDate?: string;
  membershipEndDate?: string;
  paymentStatus: string;
  totalPlanPrice: number;
  admissionFeeAmount: number;
  totalPaid: number;
  planId?: {
    name: string;
    price: number;
    duration: number;
  };
  ptPlanId?: {
    name: string;
    price: number;
    sessions: number;
  };
  trainerId?: {
    name: string;
  };
}

export default function MemberDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [member, setMember] = useState<MemberDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMemberDetails = async () => {
    try {
      const res = await apiService.getMember(id as string);
      if (res.success && res.data) {
        setMember(res.data);
      }
    } catch (e) {
      console.error('Error fetching member details:', e);
      Alert.alert('Error', 'Failed to retrieve member details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchMemberDetails();
    }
  }, [id]);

  const handleDelete = () => {
    Alert.alert(
      'Delete Member',
      `Are you sure you want to delete ${toTitleCase(member?.name || '')}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await apiService.deleteMember(id as string);
              if (res.success) {
                Alert.alert('Success', 'Member deleted successfully.');
                router.back();
              }
            } catch (err) {
              console.error('Error deleting member:', err);
              Alert.alert('Error', 'Failed to delete member.');
            }
          }
        }
      ]
    );
  };

  const handleCall = () => {
    if (member?.phone) {
      Linking.openURL(`tel:${member.phone}`);
    }
  };

  const handleEmail = () => {
    if (member?.email) {
      Linking.openURL(`mailto:${member.email}`);
    }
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

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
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

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!member) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950 p-6">
        <Text className="text-slate-100 text-base font-medium">Member not found</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ outlineStyle: 'none' } as any}
          className="mt-4 bg-blue-600 px-6 py-2.5 rounded-xl"
        >
          <Text className="text-white font-medium text-sm">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalCost = (member.totalPlanPrice || 0) + (member.admissionFeeAmount || 0);
  const remainingDue = Math.max(0, totalCost - (member.totalPaid || 0));
  const daysInfo = getDaysLeft(member.membershipEndDate);
  const statusStyle = getStatusStyles(member.status);

  return (
    <ScrollView className="flex-1 bg-slate-950 px-4 py-4">
      {/* Back Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ outlineStyle: 'none' } as any}
          className="flex-row items-center bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-xl"
        >
          <ArrowLeft size={16} color="#94a3b8" className="mr-1.5" />
          <Text className="text-slate-300 font-medium text-xs">Back to Roster</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push({ pathname: '/member-form', params: { id: member._id } })}
          style={{ outlineStyle: 'none' } as any}
          className="bg-blue-600 px-3.5 py-2 rounded-xl flex-row items-center"
        >
          <Edit size={14} color="#ffffff" className="mr-1.5" />
          <Text className="text-white font-medium text-xs">Edit Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Card Header */}
      <View className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl mb-4 items-center">
        {/* Solid Avatar */}
        <View className={`h-16 w-16 rounded-full ${getAvatarBg(member.name)} items-center justify-center mb-3 shadow-md`}>
          <Text className="text-white font-medium text-xl">{getInitials(member.name)}</Text>
        </View>

        {/* Coral Title Case Name */}
        <Text className="text-2xl font-medium text-rose-400 tracking-tight text-center">
          {toTitleCase(member.name)}
        </Text>

        <Text className="text-slate-400 text-xs font-normal mt-1">
          Member ID: <Text className="text-slate-200 font-medium">#{member.memberId || 'N/A'}</Text>
        </Text>

        {/* Status Pill & Days Left */}
        <View className="flex-row items-center space-x-2 mt-3">
          <View className={`px-3 py-0.5 rounded-full border ${statusStyle.container}`}>
            <Text className={`text-xs font-normal capitalize ${statusStyle.text}`}>
              {member.status || 'Active'}
            </Text>
          </View>

          <Text className={`text-xs font-normal ${daysInfo.isGreen ? 'text-emerald-400' : 'text-rose-400'}`}>
            • {daysInfo.text}
          </Text>
        </View>
      </View>

      {/* Quick Contact Controls */}
      <View className="flex-row justify-between mb-4">
        <TouchableOpacity
          onPress={handleCall}
          style={{ outlineStyle: 'none' } as any}
          className="flex-1 flex-row bg-slate-900 border border-slate-800 py-3 px-4 rounded-xl items-center justify-center mr-2"
        >
          <Phone size={15} color="#3b82f6" className="mr-2" />
          <Text className="text-slate-200 font-medium text-xs">Call Member</Text>
        </TouchableOpacity>

        {member.email ? (
          <TouchableOpacity
            onPress={handleEmail}
            style={{ outlineStyle: 'none' } as any}
            className="flex-1 flex-row bg-slate-900 border border-slate-800 py-3 px-4 rounded-xl items-center justify-center ml-2"
          >
            <Mail size={15} color="#3b82f6" className="mr-2" />
            <Text className="text-slate-200 font-medium text-xs">Send Email</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Membership Plan Info */}
      <View className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 space-y-3">
        <View className="flex-row items-center border-b border-slate-800 pb-2.5">
          <CreditCard size={16} color="#3b82f6" className="mr-2" />
          <Text className="text-sm font-semibold text-slate-100">Membership Details</Text>
        </View>
        
        <View className="space-y-2.5">
          <View className="flex-row justify-between items-center">
            <Text className="text-slate-400 text-xs font-normal">Plan Name</Text>
            {member.planId?.name ? (
              <View className="bg-rose-950/80 border border-rose-900/60 px-2.5 py-0.5 rounded-full">
                <Text className="text-rose-300 text-xs font-normal">{member.planId.name}</Text>
              </View>
            ) : (
              <Text className="text-slate-400 text-xs font-normal">No Base Plan</Text>
            )}
          </View>
          
          <View className="flex-row justify-between items-center">
            <Text className="text-slate-400 text-xs font-normal">Start Date</Text>
            <Text className="text-slate-200 font-normal text-xs">{formatDate(member.membershipStartDate || member.joinDate)}</Text>
          </View>

          <View className="flex-row justify-between items-center">
            <Text className="text-slate-400 text-xs font-normal">Expiration Date</Text>
            <Text className="text-slate-200 font-normal text-xs">{formatDate(member.membershipEndDate)}</Text>
          </View>
        </View>
      </View>

      {/* PT Details */}
      {member.ptPlanId ? (
        <View className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 space-y-3">
          <View className="flex-row items-center border-b border-slate-800 pb-2.5">
            <Award size={16} color="#a855f7" className="mr-2" />
            <Text className="text-sm font-semibold text-slate-100">Personal Training Details</Text>
          </View>

          <View className="space-y-2.5">
            <View className="flex-row justify-between items-center">
              <Text className="text-slate-400 text-xs font-normal">PT Package</Text>
              <Text className="text-purple-300 font-normal text-xs">{member.ptPlanId.name}</Text>
            </View>

            <View className="flex-row justify-between items-center">
              <Text className="text-slate-400 text-xs font-normal">Assigned Trainer</Text>
              <Text className="text-slate-200 font-normal text-xs">{member.trainerId?.name || 'Unassigned'}</Text>
            </View>

            <View className="flex-row justify-between items-center">
              <Text className="text-slate-400 text-xs font-normal">Sessions</Text>
              <Text className="text-slate-200 font-normal text-xs">{member.ptPlanId.sessions} Sessions</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Financial Details / Billing summary */}
      <View className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-6 space-y-3">
        <View className="flex-row items-center border-b border-slate-800 pb-2.5">
          <DollarSign size={16} color="#10b981" className="mr-2" />
          <Text className="text-sm font-semibold text-slate-100">Billing & Dues Summary</Text>
        </View>

        <View className="space-y-2.5">
          <View className="flex-row justify-between items-center">
            <Text className="text-slate-400 text-xs font-normal">Plan Rate</Text>
            <Text className="text-slate-200 font-normal text-xs">{formatCurrency(member.totalPlanPrice)}</Text>
          </View>

          <View className="flex-row justify-between items-center">
            <Text className="text-slate-400 text-xs font-normal">Admission Fee</Text>
            <Text className="text-slate-200 font-normal text-xs">{formatCurrency(member.admissionFeeAmount)}</Text>
          </View>

          <View className="flex-row justify-between items-center">
            <Text className="text-slate-300 font-medium text-xs">Total Expected</Text>
            <Text className="text-slate-100 font-medium text-xs">{formatCurrency(totalCost)}</Text>
          </View>

          <View className="flex-row justify-between items-center">
            <Text className="text-emerald-400 font-normal text-xs">Total Paid</Text>
            <Text className="text-emerald-400 font-medium text-xs">{formatCurrency(member.totalPaid)}</Text>
          </View>

          <View className="h-px bg-slate-800/60 my-1" />

          <View className="flex-row justify-between items-center">
            <Text className="text-slate-200 font-medium text-xs">Remaining Due Balance</Text>
            <Text className={`text-sm font-medium ${remainingDue > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {formatCurrency(remainingDue)}
            </Text>
          </View>
        </View>
      </View>

      {/* Delete Action Button */}
      <TouchableOpacity
        onPress={handleDelete}
        style={{ outlineStyle: 'none' } as any}
        className="w-full bg-rose-950/60 border border-rose-900/60 active:bg-rose-900/40 py-3.5 rounded-xl items-center justify-center flex-row mb-10"
      >
        <Trash2 size={16} color="#f87171" className="mr-2" />
        <Text className="text-rose-400 font-medium text-sm">Delete Member Record</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
