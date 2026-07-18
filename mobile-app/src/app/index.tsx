import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Dumbbell, Mail, Lock, Eye, EyeOff } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading } = useAuth();

  // Focus states for input rings
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    
    const res = await login(email, password);
    if (!res.success) {
      setError(res.error || 'Invalid email or password');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-slate-950"
    >
      <StatusBar style="light" />
      
      {/* Background glow effects */}
      <View className="absolute top-[-100] left-[-100] w-[300] h-[300] rounded-full bg-blue-600/10 blur-[80px]" />
      <View className="absolute bottom-[-100] right-[-100] w-[300] h-[300] rounded-full bg-violet-600/10 blur-[80px]" />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View className="flex-1 justify-center px-6 py-12">
          {/* Logo & Header */}
          <View className="items-center mb-10">
            <View className="bg-gradient-to-br from-blue-500 to-violet-600 p-4 rounded-3xl mb-4 shadow-2xl shadow-blue-500/20">
              <Dumbbell size={40} color="#ffffff" />
            </View>
            <Text className="text-4xl font-black text-white tracking-tight text-center">
              Fitness <Text className="text-blue-500">Garage</Text>
            </Text>
            <Text className="text-sm text-slate-400 text-center mt-2 font-medium">
              Gym Management Admin Portal
            </Text>
          </View>

          {/* Form Card */}
          <View className="bg-slate-900/60 border border-slate-800/80 p-6 rounded-3xl shadow-2xl backdrop-blur-md space-y-6">
            {error ? (
              <View className="bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl">
                <Text className="text-rose-500 text-xs font-semibold text-center">{error}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View className="space-y-2">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Email Address</Text>
              <View 
                className={`flex-row items-center bg-slate-950/60 rounded-2xl border px-4 py-3 transition-colors ${
                  emailFocused ? 'border-blue-500 shadow-lg shadow-blue-500/10' : 'border-slate-800'
                }`}
              >
                <Mail size={18} className={`mr-3 ${emailFocused ? 'text-blue-500' : 'text-slate-500'}`} />
                <TextInput
                  className="flex-1 text-white text-base font-medium"
                  placeholder="admin@fitapp.com"
                  placeholderTextColor="#475569"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                />
              </View>
            </View>

            {/* Password Input */}
            <View className="space-y-2">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Password</Text>
              <View 
                className={`flex-row items-center bg-slate-950/60 rounded-2xl border px-4 py-3 transition-colors ${
                  passwordFocused ? 'border-blue-500 shadow-lg shadow-blue-500/10' : 'border-slate-800'
                }`}
              >
                <Lock size={18} className={`mr-3 ${passwordFocused ? 'text-blue-500' : 'text-slate-500'}`} />
                <TextInput
                  className="flex-1 text-white text-base font-medium"
                  placeholder="••••••••"
                  placeholderTextColor="#475569"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="pl-2">
                  {showPassword ? (
                    <EyeOff size={18} className="text-slate-500" />
                  ) : (
                    <Eye size={18} className="text-slate-500" />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Sign In Button */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
              className="w-full bg-blue-600 active:bg-blue-700 rounded-2xl py-4 items-center justify-center mt-6 shadow-xl shadow-blue-500/30"
            >
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-white font-extrabold text-base tracking-wide">Sign In to Dashboard</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer note */}
          <Text className="text-[10px] font-semibold text-slate-600 text-center uppercase tracking-widest mt-8">
            Default credentials: admin@fitapp.com / admin123
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
