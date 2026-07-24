import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiService } from '../services/api';
import { User, Phone, Mail, Award, Users, DollarSign, Save } from 'lucide-react-native';

interface Plan {
  _id: string;
  name: string;
  price: number;
}

interface PTPlan {
  _id: string;
  name: string;
  price: number;
}

interface Trainer {
  _id: string;
  name: string;
}

export default function MemberFormScreen() {
  const { id } = useLocalSearchParams(); // if provided, we are in EDIT mode
  const router = useRouter();
  const isEdit = !!id;

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Lists for dropdown selectors
  const [plans, setPlans] = useState<Plan[]>([]);
  const [ptPlans, setPtPlans] = useState<PTPlan[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);

  // Form Fields State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [status, setStatus] = useState<'Active' | 'Expired' | 'Pending'>('Active');
  
  // Membership Pricing
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [totalPlanPrice, setTotalPlanPrice] = useState('0');
  const [admissionFee, setAdmissionFee] = useState('0');
  const [totalPaid, setTotalPaid] = useState('0');

  // PT Pricing & Trainer
  const [selectedPtPlanId, setSelectedPtPlanId] = useState('');
  const [selectedTrainerId, setSelectedTrainerId] = useState('');
  const [ptTotalPlanPrice, setPtTotalPlanPrice] = useState('0');
  const [ptTotalPaid, setPtTotalPaid] = useState('0');

  // Load plans, trainers, and member details (if in edit mode)
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        const [plansRes, ptPlansRes, trainersRes] = await Promise.all([
          apiService.getPlans(),
          apiService.getPTPlans(),
          apiService.getTrainers()
        ]);

        if (plansRes.success) setPlans(plansRes.data || []);
        if (ptPlansRes.success) setPtPlans(ptPlansRes.data || []);
        if (trainersRes.success) setTrainers(trainersRes.data || []);

        if (isEdit) {
          const memberRes = await apiService.getMember(id as string);
          if (memberRes.success && memberRes.data) {
            const member = memberRes.data;
            setName(member.name || '');
            setPhone(member.phone || '');
            setEmail(member.email || '');
            setGender(member.gender || 'Male');
            setStatus(member.status || 'Active');
            setSelectedPlanId(member.planId?._id || member.planId || '');
            setTotalPlanPrice(String(member.totalPlanPrice || 0));
            setAdmissionFee(String(member.admissionFeeAmount || 0));
            setTotalPaid(String(member.totalPaid || 0));
            setSelectedPtPlanId(member.ptPlanId?._id || member.ptPlanId || '');
            setSelectedTrainerId(member.trainerId?._id || member.trainerId || '');
            setPtTotalPlanPrice(String(member.ptTotalPlanPrice || 0));
            setPtTotalPaid(String(member.ptTotalPaid || 0));
          }
        }
      } catch (e) {
        console.error('Error loading setup data:', e);
        Alert.alert('Error', 'Failed to load plans or trainer list.');
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [id, isEdit]);

  // Handle plan select and auto-fill price
  const handlePlanSelect = (planId: string) => {
    setSelectedPlanId(planId);
    const plan = plans.find(p => p._id === planId);
    if (plan) {
      setTotalPlanPrice(String(plan.price));
    } else {
      setTotalPlanPrice('0');
    }
  };

  // Handle PT plan select and auto-fill price
  const handlePtPlanSelect = (ptPlanId: string) => {
    setSelectedPtPlanId(ptPlanId);
    const ptPlan = ptPlans.find(p => p._id === ptPlanId);
    if (ptPlan) {
      setPtTotalPlanPrice(String(ptPlan.price));
    } else {
      setPtTotalPlanPrice('0');
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Required Info', 'Please enter a name.');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Required Info', 'Please enter a phone number.');
      return;
    }

    setSubmitting(true);
    
    // Construct request body matching database models
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      gender,
      status,
      planId: selectedPlanId || '',
      totalPlanPrice: Number(totalPlanPrice),
      admissionFeeAmount: Number(admissionFee),
      totalPaid: Number(totalPaid),
      ptPlanId: selectedPtPlanId || '',
      trainerId: selectedTrainerId || '',
      ptTotalPlanPrice: Number(ptTotalPlanPrice),
      ptTotalPaid: Number(ptTotalPaid)
    };

    try {
      let res;
      if (isEdit) {
        res = await apiService.updateMember(id as string, payload);
      } else {
        res = await apiService.createMember(payload);
      }

      if (res.success) {
        Alert.alert('Success', `Member ${isEdit ? 'updated' : 'registered'} successfully.`);
        router.back();
      } else {
        Alert.alert('Failed', res.error || 'Server returned an error.');
      }
    } catch (e: any) {
      console.error('Error submitting form:', e);
      Alert.alert('Error', e.response?.data?.error || 'Failed to submit form.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-slate-950"
    >
      <ScrollView className="flex-1 px-4 py-4" contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Personal Details Section */}
        <View className="bg-slate-900 border border-slate-800 p-5 rounded-2xl mb-5 space-y-4">
          <Text className="text-base font-medium text-white border-b border-slate-800 pb-2 flex-row items-center">
            <User size={16} className="text-blue-500 mr-2" /> Personal Details
          </Text>

          <View className="space-y-2 mt-2">
            <Text className="text-xs font-semibold text-slate-400">Full Name *</Text>
            <TextInput
              className="w-full bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
              placeholder="Enter name"
              placeholderTextColor="#64748b"
              value={name}
              onChangeText={setName}
            />
          </View>

          <View className="space-y-2">
            <Text className="text-xs font-semibold text-slate-400">Phone Number *</Text>
            <TextInput
              className="w-full bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
              placeholder="Enter phone number"
              placeholderTextColor="#64748b"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <View className="space-y-2">
            <Text className="text-xs font-semibold text-slate-400">Email Address</Text>
            <TextInput
              className="w-full bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
              placeholder="Enter email address"
              placeholderTextColor="#64748b"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          {/* Gender */}
          <View className="space-y-2">
            <Text className="text-xs font-semibold text-slate-400">Gender *</Text>
            <View className="flex-row justify-between">
              {(['Male', 'Female', 'Other'] as const).map((g) => (
                <TouchableOpacity
                  key={g}
                  onPress={() => setGender(g)}
                  className={`flex-1 py-2.5 rounded-xl items-center border mx-1 ${
                    gender === g ? 'bg-blue-600 border-blue-600' : 'bg-slate-800 border-slate-750'
                  }`}
                >
                  <Text className={`text-xs font-medium ${gender === g ? 'text-white' : 'text-slate-400'}`}>
                    {g}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Status */}
          <View className="space-y-2">
            <Text className="text-xs font-semibold text-slate-400">Membership Status *</Text>
            <View className="flex-row justify-between">
              {(['Active', 'Expired', 'Pending'] as const).map((s) => {
                let activeStyle = 'bg-blue-600 border-blue-600';
                if (s === 'Active') activeStyle = 'bg-emerald-600 border-emerald-600';
                if (s === 'Expired') activeStyle = 'bg-rose-600 border-rose-600';
                if (s === 'Pending') activeStyle = 'bg-amber-600 border-amber-600';

                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setStatus(s)}
                    className={`flex-1 py-2.5 rounded-xl items-center border mx-1 ${
                      status === s ? activeStyle : 'bg-slate-800 border-slate-750'
                    }`}
                  >
                    <Text className={`text-xs font-medium ${status === s ? 'text-white' : 'text-slate-400'}`}>
                      {s}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Membership Details Section */}
        <View className="bg-slate-900 border border-slate-800 p-5 rounded-2xl mb-5 space-y-4">
          <Text className="text-base font-medium text-white border-b border-slate-800 pb-2 flex-row items-center">
            <Award size={16} className="text-blue-500 mr-2" /> Membership Package
          </Text>

          {/* Plan Selector */}
          <View className="space-y-2 mt-2">
            <Text className="text-xs font-semibold text-slate-400">Select Plan</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-1">
              {plans.map((p) => (
                <TouchableOpacity
                  key={p._id}
                  onPress={() => handlePlanSelect(p._id)}
                  className={`px-4 py-2.5 rounded-xl border mr-2 items-center ${
                    selectedPlanId === p._id ? 'bg-blue-600 border-blue-600' : 'bg-slate-800 border-slate-750'
                  }`}
                >
                  <Text className={`text-xs font-medium ${selectedPlanId === p._id ? 'text-white' : 'text-slate-300'}`}>
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View className="flex-row justify-between">
            <View className="w-[48%] space-y-2">
              <Text className="text-xs font-semibold text-slate-400">Plan Rate (INR)</Text>
              <TextInput
                className="bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
                keyboardType="numeric"
                value={totalPlanPrice}
                onChangeText={setTotalPlanPrice}
              />
            </View>
            <View className="w-[48%] space-y-2">
              <Text className="text-xs font-semibold text-slate-400">Admission Fee (INR)</Text>
              <TextInput
                className="bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
                keyboardType="numeric"
                value={admissionFee}
                onChangeText={setAdmissionFee}
              />
            </View>
          </View>

          <View className="space-y-2">
            <Text className="text-xs font-semibold text-slate-400">Total Paid (INR)</Text>
            <TextInput
              className="w-full bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
              keyboardType="numeric"
              value={totalPaid}
              onChangeText={setTotalPaid}
            />
          </View>
        </View>

        {/* PT Section (Optional) */}
        <View className="bg-slate-900 border border-slate-800 p-5 rounded-2xl mb-6 space-y-4">
          <Text className="text-base font-medium text-white border-b border-slate-800 pb-2 flex-row items-center">
            <Users size={16} className="text-blue-500 mr-2" /> Personal Training (Optional)
          </Text>

          {/* PT Plan Selector */}
          <View className="space-y-2 mt-2">
            <Text className="text-xs font-semibold text-slate-400">Select PT Plan</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-1">
              <TouchableOpacity
                onPress={() => handlePtPlanSelect('')}
                className={`px-4 py-2.5 rounded-xl border mr-2 items-center ${
                  selectedPtPlanId === '' ? 'bg-blue-600 border-blue-600' : 'bg-slate-800 border-slate-750'
                }`}
              >
                <Text className={`text-xs font-medium ${selectedPtPlanId === '' ? 'text-white' : 'text-slate-300'}`}>
                  No PT Plan
                </Text>
              </TouchableOpacity>
              {ptPlans.map((p) => (
                <TouchableOpacity
                  key={p._id}
                  onPress={() => handlePtPlanSelect(p._id)}
                  className={`px-4 py-2.5 rounded-xl border mr-2 items-center ${
                    selectedPtPlanId === p._id ? 'bg-blue-600 border-blue-600' : 'bg-slate-800 border-slate-750'
                  }`}
                >
                  <Text className={`text-xs font-medium ${selectedPtPlanId === p._id ? 'text-white' : 'text-slate-300'}`}>
                    {p.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Trainer Selector */}
          {selectedPtPlanId ? (
            <>
              <View className="space-y-2">
                <Text className="text-xs font-semibold text-slate-400">Assign Trainer</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-1">
                  {trainers.map((t) => (
                    <TouchableOpacity
                      key={t._id}
                      onPress={() => setSelectedTrainerId(t._id)}
                      className={`px-4 py-2.5 rounded-xl border mr-2 items-center ${
                        selectedTrainerId === t._id ? 'bg-blue-600 border-blue-600' : 'bg-slate-800 border-slate-750'
                      }`}
                    >
                      <Text className={`text-xs font-medium ${selectedTrainerId === t._id ? 'text-white' : 'text-slate-300'}`}>
                        {t.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View className="flex-row justify-between">
                <View className="w-[48%] space-y-2">
                  <Text className="text-xs font-semibold text-slate-400">PT Plan Rate (INR)</Text>
                  <TextInput
                    className="bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
                    keyboardType="numeric"
                    value={ptTotalPlanPrice}
                    onChangeText={setPtTotalPlanPrice}
                  />
                </View>
                <View className="w-[48%] space-y-2">
                  <Text className="text-xs font-semibold text-slate-400">PT Amount Paid (INR)</Text>
                  <TextInput
                    className="bg-slate-800 text-white rounded-xl py-2.5 px-4 border border-slate-700 focus:border-blue-500"
                    keyboardType="numeric"
                    value={ptTotalPaid}
                    onChangeText={setPtTotalPaid}
                  />
                </View>
              </View>
            </>
          ) : null}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          className="bg-blue-600 active:bg-blue-700 py-4 rounded-xl items-center justify-center flex-row space-x-2 shadow-lg shadow-blue-500/25"
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Save size={18} color="#ffffff" className="mr-2" />
              <Text className="text-white font-medium text-base">{isEdit ? 'Save Changes' : 'Register Member'}</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
