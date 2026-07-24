import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Linking, ActivityIndicator, Modal } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Phone, Mail, User, Shield, Wallet, Target, Landmark, Users, Clock, IndianRupee, History, CalendarDays, ChevronDown, Check } from 'lucide-react-native';
import ScreenBackground from '../components/ScreenBackground';
import { apiService } from '../services/api';

export default function StaffDetailScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const id = params.id as string;
  const initialName = params.name as string || 'Unknown Staff';
  const initialPhone = params.phone as string || '';
  const initialEmail = params.email as string || '';
  const initialTrainerId = params.trainerId as string || '';

  const [staffData, setStaffData] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [ptHistory, setPtHistory] = useState<any[]>([]);
  const [salaryEstimate, setSalaryEstimate] = useState<any>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const TABS = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'clients', label: 'PT Members', icon: Users },
    { id: 'salary', label: 'Salary & Payments', icon: IndianRupee },
    { id: 'pt', label: 'PT History', icon: History },
    { id: 'attendance', label: 'Attendance', icon: Clock }
  ];

  const activeTabObj = TABS.find(t => t.id === activeTab) || TABS[0];

  useEffect(() => {
    if (id) {
      fetchStaffDetails();
    }
  }, [id]);

  const fetchStaffDetails = async () => {
    try {
      const [resTrainer, resClients, resPayments, resPt, resSalary, resAtt] = await Promise.all([
        apiService.getTrainerById(id),
        apiService.getTrainerClients(id).catch(() => ({ success: false })),
        apiService.getTrainerPayments(id).catch(() => ({ success: false })),
        apiService.getTrainerPtHistory(id).catch(() => ({ success: false })),
        apiService.getTrainerSalaryEstimate(id).catch(() => ({ success: false })),
        apiService.getAttendanceHistory(id, 'Trainer').catch(() => ({ success: false }))
      ]);

      if (resTrainer?.success) setStaffData(resTrainer.data);
      if (resClients?.success) setClients(resClients.data || []);
      if (resPayments?.success) setPayments(resPayments.data || []);
      if (resPt?.success) setPtHistory(resPt.data || []);
      if (resSalary?.success) setSalaryEstimate(resSalary.data);
      if (resAtt?.success) setAttendanceHistory(resAtt.data || []);

    } catch (e) {
      console.error('Failed to fetch staff details:', e);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (nameStr: string) => {
    if (!nameStr) return 'S';
    const parts = nameStr.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return nameStr.slice(0, 2).toUpperCase();
  };

  const handleCall = () => {
    const p = staffData?.phone || initialPhone;
    if (p) Linking.openURL(`tel:${p}`);
  };

  const handleEmail = () => {
    const e = staffData?.email || initialEmail;
    if (e) Linking.openURL(`mailto:${e}`);
  };

  const displayData = {
    name: staffData?.name || initialName,
    phone: staffData?.phone || initialPhone,
    email: staffData?.email || initialEmail,
    trainerId: staffData?.trainerId || initialTrainerId,
  };

  const renderOverview = () => (
    <View className="mt-4">
      {/* Overview Stats */}
      <View className="flex-row flex-wrap justify-between mb-2">
        <View className="w-[48%] bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 shadow-sm">
          <Text className="text-slate-500 text-xs font-medium mb-1">Base Salary</Text>
          <Text className="text-slate-100 text-lg font-bold">₹ {staffData?.baseSalary || 0}</Text>
        </View>
        <View className="w-[48%] bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 shadow-sm">
          <Text className="text-slate-500 text-xs font-medium mb-1">PT Fee</Text>
          <Text className="text-slate-100 text-lg font-bold">₹ {staffData?.ptFee || 0}</Text>
        </View>
        <View className="w-[48%] bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 shadow-sm">
          <Text className="text-slate-500 text-xs font-medium mb-1">Commission</Text>
          <Text className="text-slate-100 text-lg font-bold">
            {staffData?.commissionValue || '0'}
            {staffData?.commissionType === 'percentage' ? '%' : ' (Fixed)'}
          </Text>
        </View>
        <View className="w-[48%] bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-4 shadow-sm">
          <Text className="text-slate-500 text-xs font-medium mb-1">Day Off</Text>
          <Text className="text-slate-100 text-lg font-bold">{staffData?.dayOff || 'None'}</Text>
        </View>
      </View>
      
      {/* Target */}
      <View className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl mb-6 shadow-sm flex-row items-center justify-between">
        <View>
          <Text className="text-slate-500 text-xs font-medium mb-1">PT Target</Text>
          <Text className="text-slate-100 text-lg font-bold">{staffData?.ptTarget || 20}</Text>
        </View>
        <View className="h-10 w-10 rounded-full bg-blue-600/20 border border-blue-500/30 items-center justify-center">
          <Target size={20} color="#60a5fa" />
        </View>
      </View>

      {/* Bank Information */}
      <Text className="text-slate-400 font-semibold text-sm uppercase tracking-wider mb-3 px-2">Bank Information</Text>
      <View className="bg-slate-900 border border-slate-800/80 rounded-3xl p-5 mb-6">
        <View className="flex-row items-center py-3 border-b border-white/5">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <User size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Account Name</Text>
            <Text className="text-slate-200 font-medium">{staffData?.bankDetails?.accountName || '-'}</Text>
          </View>
        </View>
        <View className="flex-row items-center py-3 border-b border-white/5">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Wallet size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Account Number</Text>
            <Text className="text-slate-200 font-medium">{staffData?.bankDetails?.accountNumber || '-'}</Text>
          </View>
        </View>
        <View className="flex-row items-center py-3 border-b border-white/5">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Landmark size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Bank Name</Text>
            <Text className="text-slate-200 font-medium">{staffData?.bankDetails?.bankName || '-'}</Text>
          </View>
        </View>
        <View className="flex-row items-center py-3">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Shield size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">IFSC Code</Text>
            <Text className="text-slate-200 font-medium">{staffData?.bankDetails?.ifscCode || '-'}</Text>
          </View>
        </View>
      </View>

      {/* Contact Info */}
      <Text className="text-slate-400 font-semibold text-sm uppercase tracking-wider mb-3 px-2">Contact</Text>
      <View className="bg-slate-900 border border-slate-800/80 rounded-3xl p-5 mb-6">
        <View className="flex-row items-center py-3 border-b border-white/5">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Shield size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Staff ID</Text>
            <Text className="text-slate-200 font-medium">{displayData.trainerId || 'Not Assigned'}</Text>
          </View>
        </View>
        <View className="flex-row items-center py-3 border-b border-white/5">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Phone size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Phone Number</Text>
            <Text className="text-slate-200 font-medium">{displayData.phone || 'Not Provided'}</Text>
          </View>
        </View>
        <View className="flex-row items-center py-3">
          <View className="h-10 w-10 rounded-full bg-slate-800 items-center justify-center mr-4">
            <Mail size={18} color="#94a3b8" />
          </View>
          <View className="flex-1">
            <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Email Address</Text>
            <Text className="text-slate-200 font-medium">{displayData.email || 'Not Provided'}</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderClients = () => (
    <View className="mt-4">
      {clients.length === 0 ? (
        <View className="py-10 items-center">
          <Text className="text-slate-400">No active PT members assigned.</Text>
        </View>
      ) : (
        clients.map((client) => (
          <View key={client._id} className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 mb-3">
            <View className="flex-row items-center justify-between mb-2">
              <View>
                <Text className="text-slate-100 font-semibold">{client.name}</Text>
                <Text className="text-slate-500 text-xs">ID: {client.memberId}</Text>
              </View>
              <View className="bg-blue-500/20 px-2.5 py-1 rounded border border-blue-500/30">
                <Text className="text-blue-400 text-[10px] font-bold uppercase">{client.ptPlanId?.name || 'Assigned'}</Text>
              </View>
            </View>
            <View className="flex-row items-center mt-2">
              <CalendarDays size={14} color="#64748b" className="mr-1.5" />
              <Text className="text-slate-400 text-xs">
                {client.ptStartDate ? new Date(client.ptStartDate).toLocaleDateString('en-GB') : '-'} to{' '}
                {client.ptEndDate ? new Date(client.ptEndDate).toLocaleDateString('en-GB') : '-'}
              </Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderSalary = () => (
    <View className="mt-4">
      {salaryEstimate && (
        <View className="bg-slate-900 border border-slate-700/80 rounded-2xl p-5 mb-6">
          <Text className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-1">Current Cycle Estimate</Text>
          <Text className="text-emerald-400 text-2xl font-bold mb-4">₹{salaryEstimate.totalSalary?.toLocaleString()}</Text>
          
          <View className="flex-row justify-between mb-2">
            <Text className="text-slate-400 text-sm">PT Clients</Text>
            <Text className="text-slate-200 font-medium">{salaryEstimate.totalAssignedMembers}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-slate-400 text-sm">PT Incentive</Text>
            <Text className="text-emerald-400 font-medium">₹{salaryEstimate.commissionAmount?.toLocaleString()}</Text>
          </View>
          {salaryEstimate.leaveDays > 0 && (
            <View className="flex-row justify-between mb-2">
              <Text className="text-slate-400 text-sm">Leave Deductions ({salaryEstimate.leaveDays}d)</Text>
              <Text className="text-rose-400 font-medium">- ₹{salaryEstimate.leaveDeduction?.toLocaleString()}</Text>
            </View>
          )}
        </View>
      )}

      <Text className="text-slate-400 font-semibold text-sm uppercase tracking-wider mb-3 px-2">Payment History</Text>
      {payments.length === 0 ? (
        <View className="py-10 items-center">
          <Text className="text-slate-400">No payment history.</Text>
        </View>
      ) : (
        payments.map((p, idx) => (
          <View key={idx} className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 mb-3">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-slate-100 font-semibold">{p.month} {p.year}</Text>
              <Text className="text-emerald-400 font-bold">₹{p.amount}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-slate-500 text-xs">Paid on {new Date(p.paymentDate).toLocaleDateString('en-GB')}</Text>
              <Text className="text-slate-400 text-xs capitalize">{p.paymentMode?.replace('_', ' ')} • {p.status}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderPtHistory = () => (
    <View className="mt-4">
      {ptHistory.length === 0 ? (
        <View className="py-10 items-center">
          <Text className="text-slate-400">No PT history found.</Text>
        </View>
      ) : (
        ptHistory.map((p, idx) => (
          <View key={idx} className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 mb-3 flex-row justify-between items-center">
            <View>
              <Text className="text-slate-100 font-medium mb-1">Member ID: {p.memberId}</Text>
              <Text className="text-slate-500 text-xs">{new Date(p.date).toLocaleDateString('en-GB')}</Text>
            </View>
            <Text className="text-emerald-400 font-semibold">₹{p.amount}</Text>
          </View>
        ))
      )}
    </View>
  );

  const renderAttendance = () => {
    // Generate Calendar Data
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    const prevMonth = () => setCalendarDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCalendarDate(new Date(year, month + 1, 1));

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    return (
      <View className="mt-4">
        {/* Calendar Header */}
        <View className="flex-row justify-between items-center bg-slate-900 border border-slate-700/80 rounded-t-2xl p-4">
          <TouchableOpacity onPress={prevMonth} className="h-8 w-8 bg-slate-800 rounded-full items-center justify-center">
            <Text className="text-slate-300 font-bold">{"<"}</Text>
          </TouchableOpacity>
          <Text className="text-slate-100 font-semibold">{monthNames[month]} {year}</Text>
          <TouchableOpacity onPress={nextMonth} className="h-8 w-8 bg-slate-800 rounded-full items-center justify-center">
            <Text className="text-slate-300 font-bold">{">"}</Text>
          </TouchableOpacity>
        </View>

        {/* Calendar Grid */}
        <View className="bg-slate-900 border-x border-b border-slate-700/80 rounded-b-2xl p-4 mb-6">
          <View className="flex-row mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <Text key={i} className="flex-1 text-center text-slate-500 text-xs font-medium">{d}</Text>
            ))}
          </View>
          <View className="flex-row flex-wrap">
            {days.map((day, idx) => {
              if (!day) return <View key={idx} style={{ width: '14.28%', aspectRatio: 1 }} />;
              
              // Check if attended this day
              const dateObj = new Date(year, month, day);
              const dateStr = dateObj.toDateString();
              const isSelected = selectedDate.toDateString() === dateStr;
              const records = attendanceHistory.filter(att => {
                const d = new Date(att.date || att.checkInTime);
                return d.toDateString() === dateStr;
              });
              const didAttend = records.length > 0;
              
              return (
                <TouchableOpacity 
                  key={idx} 
                  style={{ width: '14.28%', aspectRatio: 1, padding: 4 }}
                  onPress={() => setSelectedDate(dateObj)}
                >
                  <View className={`flex-1 rounded-full items-center justify-center ${isSelected ? 'bg-blue-600 border border-blue-400' : didAttend ? 'bg-emerald-500/20 border border-emerald-500/40' : 'bg-slate-800/50'}`}>
                    <Text className={`text-xs font-semibold ${isSelected ? 'text-white' : didAttend ? 'text-emerald-400' : 'text-slate-400'}`}>{day}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text className="text-slate-400 font-semibold text-sm uppercase tracking-wider mb-3 px-2">
          Logs for {selectedDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
        
        {attendanceHistory.filter(att => new Date(att.date || att.checkInTime).toDateString() === selectedDate.toDateString()).length === 0 ? (
          <View className="py-6 items-center bg-slate-900 border border-slate-700/80 rounded-2xl">
            <Text className="text-slate-400">No attendance recorded on this date.</Text>
          </View>
        ) : (
          attendanceHistory
            .filter(att => new Date(att.date || att.checkInTime).toDateString() === selectedDate.toDateString())
            .map((att, idx) => (
            <View key={idx} className="bg-slate-900 border border-slate-700/80 rounded-2xl p-4 mb-3">
              <Text className="text-slate-100 font-medium mb-3">
                {new Date(att.date || att.checkInTime).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </Text>
              <View className="flex-row justify-between items-center bg-slate-950/50 p-3 rounded-xl border border-white/5">
                <View>
                  <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1">Check In</Text>
                  <Text className="text-slate-200 font-medium text-sm">
                    {att.checkInTime ? new Date(att.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                  </Text>
                </View>
                <View>
                  <Text className="text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-1 text-right">Check Out</Text>
                  <Text className="text-slate-200 font-medium text-sm text-right">
                    {att.checkOutTime ? new Date(att.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }}>
      <ScreenBackground />

      {/* Header */}
      <View className="px-5 pb-4 flex-row items-center pt-[60px]">
        <TouchableOpacity
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/');
            }
          }}
          className="h-10 w-10 bg-white/5 rounded-full items-center justify-center border border-white/10 active:bg-white/10"
        >
          <ArrowLeft size={20} color="#cbd5e1" />
        </TouchableOpacity>
        <Text className="text-white font-semibold text-lg ml-4">Staff Profile</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }} stickyHeaderIndices={[2]}>
        
        {/* Profile Card (Always Visible at Top) */}
        <View className="bg-slate-900 border border-slate-800/80 rounded-[32px] p-6 mb-6 shadow-sm items-center relative overflow-hidden">
          <View className="h-24 w-24 rounded-full bg-blue-600/20 border-2 border-blue-500/50 items-center justify-center mb-4">
            <Text className="text-blue-400 font-bold text-3xl">{getInitials(displayData.name)}</Text>
          </View>
          <Text className="text-white font-bold text-2xl tracking-tight mb-1 text-center">{displayData.name}</Text>
          <View className="bg-blue-500/20 px-3 py-1 rounded-full border border-blue-500/30 mb-4">
            <Text className="text-blue-400 text-xs font-semibold uppercase tracking-wider">{staffData?.role || 'Trainer'}</Text>
          </View>
          
          <View className="flex-row items-center space-x-6 mt-2">
            <TouchableOpacity onPress={handleCall} className="items-center">
              <View className="h-12 w-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 items-center justify-center mb-2">
                <Phone size={20} color="#34d399" />
              </View>
              <Text className="text-slate-400 text-xs font-medium">Call</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={handleEmail} className="items-center">
              <View className="h-12 w-12 rounded-full bg-slate-800 border border-slate-700 items-center justify-center mb-2">
                <Mail size={20} color="#94a3b8" />
              </View>
              <Text className="text-slate-400 text-xs font-medium">Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Dropdown Selector */}
        <View className="bg-[#090d16] pb-2 z-10 relative">
          <TouchableOpacity
            onPress={() => setDropdownOpen(true)}
            className="flex-row items-center justify-between bg-slate-900 border border-slate-700/80 rounded-2xl p-4 shadow-sm"
          >
            <View className="flex-row items-center">
              {activeTabObj.icon && <activeTabObj.icon size={20} color="#3b82f6" className="mr-3" />}
              <Text className="text-white font-semibold text-base">{activeTabObj.label}</Text>
            </View>
            <ChevronDown size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Dropdown Modal */}
        <Modal
          visible={dropdownOpen}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setDropdownOpen(false)}
        >
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={() => setDropdownOpen(false)}
            className="flex-1 bg-black/60 justify-center items-center px-6"
          >
            <View className="w-full bg-slate-900 border border-slate-700/80 rounded-3xl overflow-hidden shadow-xl">
              <View className="p-4 border-b border-slate-800/80 bg-slate-800/30">
                <Text className="text-slate-300 font-medium text-sm text-center">Select View</Text>
              </View>
              {TABS.map((tab, idx) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    onPress={() => {
                      setActiveTab(tab.id);
                      setDropdownOpen(false);
                    }}
                    className={`flex-row items-center p-4 border-b border-slate-800/50 ${isActive ? 'bg-blue-900/20' : ''}`}
                  >
                    <Icon size={18} color={isActive ? '#3b82f6' : '#94a3b8'} className="mr-4" />
                    <Text className={`flex-1 font-medium ${isActive ? 'text-blue-400' : 'text-slate-200'}`}>
                      {tab.label}
                    </Text>
                    {isActive && <Check size={18} color="#3b82f6" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </Modal>

        {loading ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'clients' && renderClients()}
            {activeTab === 'salary' && renderSalary()}
            {activeTab === 'pt' && renderPtHistory()}
            {activeTab === 'attendance' && renderAttendance()}
          </>
        )}
      </ScrollView>
    </View>
  );
}
