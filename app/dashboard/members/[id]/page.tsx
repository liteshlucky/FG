'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, DollarSign, Edit, AlertTriangle, Calendar, Users, Link, X, Plus, RefreshCw } from 'lucide-react';
import PaymentForm from '@/components/PaymentForm';
import DueClearForm from '@/components/DueClearForm';
import RenewModal from '@/components/RenewModal';
import { RenewalType, isRenewalDue } from '@/lib/renewal';
import Avatar from '@/components/Avatar';
import AIAnalysis from '@/components/AIAnalysis';

import QuickEditModal from '@/components/QuickEditModal';
import MemberHistoryModal from '@/components/MemberHistoryModal';

export default function MemberDetailPage() {
    const params = useParams();
    const router = useRouter();
    const [member, setMember] = useState<any>(null);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [showDueClearForm, setShowDueClearForm] = useState<{show: boolean, type?: 'membership' | 'pt_plan'}>({ show: false });
    const [paymentFormType, setPaymentFormType] = useState<'membership' | 'pt_plan' | undefined>();
    const [editingPayment, setEditingPayment] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'all' | 'membership' | 'pt'>('all');
    const [editingSection, setEditingSection] = useState<'personal' | 'physical' | 'health' | 'membership' | 'pt' | 'financials' | null>(null);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [renewType, setRenewType] = useState<RenewalType | null>(null);

    // Linked Profiles state
    const [linkedProfiles, setLinkedProfiles] = useState<any[]>([]);
    const [linkMemberId, setLinkMemberId] = useState('');
    const [linkRelationship, setLinkRelationship] = useState('buddy');
    const [linkingInProgress, setLinkingInProgress] = useState(false);
    const [searchedMember, setSearchedMember] = useState<any>(null);
    const [searchingMember, setSearchingMember] = useState(false);
    const [searchError, setSearchError] = useState('');

    useEffect(() => {
        if (params.id) {
            fetchMemberDetails();
        }
    }, [params.id]);

    const fetchMemberDetails = async () => {
        try {
            const res = await fetch(`/api/members/${params.id}`);
            const data = await res.json();
            if (data.success) {
                setMember(data.data);
                fetchPayments(data.data._id);
                // Fetch linked profiles using human-readable memberId
                if (data.data.memberId) {
                    fetchLinkedProfiles(data.data.memberId);
                }
            }
        } catch (error) {
            console.error('Failed to fetch member', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchPayments = async (internalId: string) => {
        try {
            const res = await fetch(`/api/payments?memberId=${internalId}`);
            const data = await res.json();
            if (data.success) {
                setPayments(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch payments', error);
        }
    };

    const fetchLinkedProfiles = async (memberId: string) => {
        try {
            const res = await fetch(`/api/linked-profiles?memberId=${memberId}`);
            const data = await res.json();
            if (data.success) {
                setLinkedProfiles(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch linked profiles', error);
        }
    };

    const handleSearchLinkMember = async () => {
        if (!linkMemberId.trim()) return;
        setSearchingMember(true);
        setSearchError('');
        setSearchedMember(null);

        try {
            const res = await fetch('/api/attendance/lookup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: linkMemberId.trim() })
            });
            const data = await res.json();
            if (data.success && data.data && data.data.userType === 'Member') {
                setSearchedMember(data.data);
            } else {
                setSearchError('Member not found');
            }
        } catch (error) {
            console.error('Failed to lookup member:', error);
            setSearchError('Failed to lookup member');
        } finally {
            setSearchingMember(false);
        }
    };

    const handleLinkMember = async () => {
        if (!searchedMember || !member?.memberId) return;
        setLinkingInProgress(true);
        try {
            const res = await fetch('/api/linked-profiles', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    memberAId: member.memberId,
                    memberBId: searchedMember.identifier,
                    relationship: linkRelationship
                })
            });
            const data = await res.json();
            if (data.success) {
                setLinkMemberId('');
                setLinkRelationship('buddy');
                setSearchedMember(null);
                fetchLinkedProfiles(member.memberId);
            } else {
                alert(data.error || 'Failed to link member');
            }
        } catch (error) {
            console.error('Failed to link member', error);
            alert('Failed to link member');
        } finally {
            setLinkingInProgress(false);
        }
    };

    const handleUnlinkMember = async (linkId: string) => {
        if (!confirm('Remove this linked profile?')) return;
        try {
            const res = await fetch('/api/linked-profiles', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ linkId })
            });
            const data = await res.json();
            if (data.success) {
                fetchLinkedProfiles(member.memberId);
            } else {
                alert(data.error || 'Failed to unlink');
            }
        } catch (error) {
            console.error('Failed to unlink member', error);
        }
    };

    const handleUpdateRelationship = async (linkId: string, relationship: string) => {
        try {
            const res = await fetch('/api/linked-profiles', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ linkId, relationship })
            });
            const data = await res.json();
            if (data.success) {
                fetchLinkedProfiles(member.memberId);
            }
        } catch (error) {
            console.error('Failed to update relationship', error);
        }
    };

    const handlePaymentSuccess = () => {
        fetchMemberDetails();
    };

    const handleQuickEditSave = async (updatedData: any) => {
        try {
            const res = await fetch(`/api/members/${member._id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedData),
            });
            const data = await res.json();
            if (data.success) {
                setMember(data.data);
                setEditingSection(null);
            } else {
                alert('Failed to update member');
            }
        } catch (error) {
            console.error('Failed to update member', error);
            alert('Failed to update member');
        }
    };

    const handleClearPlan = async (type: 'membership' | 'pt') => {
        const clearPayload = type === 'pt'
            ? { ptPlanId: null, ptStartDate: null, ptEndDate: null, trainerId: null }
            : { planId: null, membershipStartDate: null, membershipEndDate: null };
        const res = await fetch(`/api/members/${member._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(clearPayload),
        });
        const data = await res.json();
        if (data.success) {
            setMember(data.data);
        } else {
            throw new Error('Failed to clear plan');
        }
    };

    if (loading) return <div className="p-4">Loading...</div>;
    if (!member) return <div className="p-4">Member not found</div>;

    const isExpiredByDate = member.membershipEndDate && new Date(member.membershipEndDate).getTime() < new Date().getTime();
    const effectiveStatus = isExpiredByDate ? 'Expired' : (member.status || 'Active');

    const membershipBalance = member.currentBalance ?? Math.max(
        0,
        (member.totalPlanPrice || 0) + (member.admissionFeeAmount || 0) - (member.totalPaid || 0)
    );
    const ptBalance = member.currentPTBalance ?? Math.max(
        0,
        (member.ptTotalPlanPrice || 0) - (member.ptTotalPaid || 0)
    );
    const totalDue = (member.totalPlanPrice || 0) + (member.admissionFeeAmount || 0) + (member.ptTotalPlanPrice || 0);
    const balance = membershipBalance + ptBalance;

    const formatDate = (dateString: string | Date) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <button
                        onClick={() => router.back()}
                        className="text-slate-400 hover:text-slate-100"
                    >
                        <ArrowLeft className="h-6 w-6" />
                    </button>
                    <Avatar src={member.profilePicture} name={member.name} size="lg" />
                    <div>
                        <h1 className="text-2xl font-bold text-slate-100">{member.name}</h1>
                        <p className="text-sm text-slate-400">Member since {formatDate(member.joinDate)}</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {isRenewalDue(member, 'membership') && (
                        <button
                            onClick={() => setRenewType('membership')}
                            className="flex items-center rounded-md bg-blue-500/10 border border-blue-500/30 px-3 py-2 text-sm font-medium text-blue-400 hover:bg-blue-500/20 transition-colors"
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Renew Membership
                        </button>
                    )}
                    {isRenewalDue(member, 'pt_plan') && (
                        <button
                            onClick={() => setRenewType('pt_plan')}
                            className="flex items-center rounded-md bg-purple-500/10 border border-purple-500/30 px-3 py-2 text-sm font-medium text-purple-400 hover:bg-purple-500/20 transition-colors"
                        >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Renew PT
                        </button>
                    )}
                    {membershipBalance > 0 && (
                        <button
                            onClick={() => {
                                setShowDueClearForm({ show: true, type: 'membership' });
                            }}
                            className="flex items-center rounded-md bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-sm font-medium text-amber-500 hover:bg-amber-500/20 transition-colors"
                        >
                            <AlertTriangle className="mr-2 h-4 w-4" />
                            Membership Due: ₹{membershipBalance.toLocaleString()}
                        </button>
                    )}
                    {ptBalance > 0 && (
                        <button
                            onClick={() => {
                                setShowDueClearForm({ show: true, type: 'pt_plan' });
                            }}
                            className="flex items-center rounded-md bg-orange-500/10 border border-orange-500/30 px-3 py-2 text-sm font-medium text-orange-500 hover:bg-orange-500/20 transition-colors"
                        >
                            <AlertTriangle className="mr-2 h-4 w-4" />
                            PT Due: ₹{ptBalance.toLocaleString()}
                        </button>
                    )}
                    <button
                        onClick={() => setShowHistoryModal(true)}
                        className="flex items-center rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 transition-colors"
                    >
                        <Calendar className="mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">Attendance</span>
                    </button>
                    <button
                        onClick={() => {
                            setPaymentFormType(undefined);
                            setShowPaymentForm(true);
                        }}
                        className="flex items-center rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                    >
                        <DollarSign className="mr-2 h-4 w-4" />
                        Record Payment
                    </button>
                    <button
                        onClick={() => router.push(`/dashboard/members/${member._id}/edit`)}
                        className="flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Edit className="mr-2 h-4 w-4" />
                        Full Edit
                    </button>
                </div>
            </div>

            {/* Member Info Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Contact Information */}
                <div className="rounded-lg bg-slate-800 p-6 shadow relative group border border-slate-700">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">Personal Information</h2>
                        <button
                            onClick={() => setEditingSection('personal')}
                            className="text-gray-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        <div>
                            <p className="text-sm text-slate-400">Member ID</p>
                            <p className="text-sm font-medium text-slate-100">{member.memberId || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Email</p>
                            <p className="text-sm font-medium text-slate-100">{member.email}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Phone</p>
                            <p className="text-sm font-medium text-slate-100">{member.phone}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-400">Date of Birth</p>
                                <p className="text-sm font-medium text-slate-100">{member.dateOfBirth ? formatDate(member.dateOfBirth) : '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-400">Emergency Contact</p>
                                <p className="text-sm font-medium text-slate-100">{member.emergencyContact || '-'}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-slate-400">Age</p>
                                <p className="text-sm font-medium text-slate-100">{member.age || '-'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-slate-400">Gender</p>
                                <p className="text-sm font-medium text-slate-100">{member.gender || '-'}</p>
                            </div>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Status</p>
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${effectiveStatus === 'Active' ? 'bg-green-100 text-green-800' :
                                effectiveStatus === 'Expired' ? 'bg-red-100 text-red-800' :
                                    'bg-yellow-100 text-yellow-800'
                                }`}>
                                {effectiveStatus}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Physical Details */}
                <div className="rounded-lg bg-slate-800 p-6 shadow relative group border border-slate-700">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">Physical Details</h2>
                        <button
                            onClick={() => setEditingSection('physical')}
                            className="text-gray-400 hover:text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-4">
                        {member.bodyMeasurements ? (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-slate-400">Height</p>
                                        <p className="text-sm font-medium text-slate-100">{member.bodyMeasurements.height ? `${member.bodyMeasurements.height} cm` : '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-400">Weight</p>
                                        <p className="text-sm font-medium text-slate-100">{member.bodyMeasurements.weight ? `${member.bodyMeasurements.weight} kg` : '-'}</p>
                                    </div>
                                    {member.bodyMeasurements.height && member.bodyMeasurements.weight && (
                                        <div className="col-span-2">
                                            <p className="text-sm text-slate-400">BMI</p>
                                            <p className="text-sm font-medium text-slate-100">
                                                {(() => {
                                                    const heightInMeters = member.bodyMeasurements.height / 100;
                                                    const bmi = (member.bodyMeasurements.weight / (heightInMeters * heightInMeters)).toFixed(1);
                                                    const category = parseFloat(bmi) < 18.5 ? 'Underweight' :
                                                        parseFloat(bmi) < 25 ? 'Normal' :
                                                            parseFloat(bmi) < 30 ? 'Overweight' : 'Obese';
                                                    const categoryColor = parseFloat(bmi) < 18.5 ? 'text-blue-400' :
                                                        parseFloat(bmi) < 25 ? 'text-green-400' :
                                                            parseFloat(bmi) < 30 ? 'text-yellow-400' : 'text-red-400';
                                                    return (
                                                        <>
                                                            {bmi} <span className={`ml-2 ${categoryColor}`}>({category})</span>
                                                        </>
                                                    );
                                                })()}
                                            </p>
                                        </div>
                                    )}
                                    {['chest', 'waist', 'hips', 'arms', 'thighs'].map((field) => (
                                        <div key={field}>
                                            <p className="text-sm text-slate-400 capitalize">{field}</p>
                                            <p className="text-sm font-medium text-slate-100">
                                                {member.bodyMeasurements[field] ? `${member.bodyMeasurements[field]} in` : '-'}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-slate-500">No measurements recorded.</p>
                        )}
                    </div>
                </div>

                {/* Health & Goals */}
                <div className="rounded-lg bg-slate-800 p-6 shadow relative group border border-slate-700">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">Health & Goals</h2>
                        <button
                            onClick={() => setEditingSection('health')}
                            className="text-slate-400 hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-4">
                        <div>
                            <p className="text-sm text-slate-400">Dietary Preferences</p>
                            <p className="text-sm font-medium text-slate-100">
                                {Array.isArray(member.dietaryPreferences) && member.dietaryPreferences.length > 0
                                    ? member.dietaryPreferences.join(', ')
                                    : member.dietaryPreferences || 'Not specified'}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Allergies</p>
                            <p className="text-sm font-medium text-slate-100">{member.allergies || 'None'}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Medical History</p>
                            <p className="text-sm font-medium text-slate-100 whitespace-pre-wrap">{member.medicalHistory || 'None recorded.'}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Goals</p>
                            <p className="text-sm font-medium text-slate-100 whitespace-pre-wrap">{member.goals || 'None recorded.'}</p>
                        </div>
                    </div>
                </div>

                {/* Quick Edit Modal */}
                {editingSection && (
                    <QuickEditModal
                        isOpen={!!editingSection}
                        onClose={() => setEditingSection(null)}
                        onSave={handleQuickEditSave}
                        onClearPlan={
                            editingSection === 'membership' ? () => handleClearPlan('membership') :
                            editingSection === 'pt' ? () => handleClearPlan('pt') :
                            undefined
                        }
                        section={editingSection}
                        initialData={member}
                    />
                )}

                {/* Membership Details */}
                <div className="rounded-lg bg-slate-800 p-6 shadow border border-slate-700 relative group">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">Membership Details</h2>
                        <button
                            onClick={() => setEditingSection('membership')}
                            className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        <div>
                            <p className="text-sm text-slate-400">Plan</p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.planId?.name || 'No Plan'} {member.planId && `(₹${member.planId.price})`}
                            </p>
                        </div>
                        {member.discountId && (
                            <div>
                                <p className="text-sm text-slate-400">Discount</p>
                                <p className="text-sm font-medium text-slate-100">
                                    {member.discountId.code} - {member.discountId.type === 'percentage'
                                        ? `${member.discountId.value}%`
                                        : `₹${member.discountId.value}`}
                                </p>
                            </div>
                        )}
                        <div>
                            <p className="text-sm text-slate-400">Membership Start Date</p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.membershipStartDate ? formatDate(member.membershipStartDate) : 'Not set'}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">
                                {effectiveStatus === 'Expired' ? 'Expired On' : 'Membership End Date'}
                            </p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.membershipEndDate ? formatDate(member.membershipEndDate) : 'Not set'}
                            </p>
                        </div>
                        {member.membershipEndDate && (
                            <div>
                                <p className="text-sm text-slate-400">Days Remaining</p>
                                {(() => {
                                    const daysRemaining = Math.ceil((new Date(member.membershipEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                                    if (daysRemaining < 0) {
                                        return (
                                            <p className="text-sm font-semibold text-rose-500">
                                                Expired ({Math.abs(daysRemaining)} days ago)
                                            </p>
                                        );
                                    }
                                    const colorClass = daysRemaining <= 7 ? 'text-orange-500' : daysRemaining <= 30 ? 'text-yellow-500' : 'text-green-500';
                                    return (
                                        <p className={`text-sm font-semibold ${colorClass}`}>
                                            {daysRemaining} days
                                        </p>
                                    );
                                })()}
                            </div>
                        )}
                        <div>
                            <p className="text-sm text-slate-400">Membership Status</p>
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${effectiveStatus === 'Active' ? 'bg-green-100 text-green-800' :
                                effectiveStatus === 'Expired' ? 'bg-red-100 text-red-800' :
                                    'bg-yellow-100 text-yellow-800'
                                }`}>
                                {effectiveStatus}
                            </span>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Payment Status</p>
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${member.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                                member.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                                }`}>
                                {member.paymentStatus?.toUpperCase() || 'UNPAID'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* PT Details */}
                <div className="rounded-lg bg-slate-800 p-6 shadow border border-slate-700 relative group">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">PT Details</h2>
                        <button
                            onClick={() => setEditingSection('pt')}
                            className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        <div>
                            <p className="text-sm text-slate-400">PT Plan</p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.ptPlanId ? `${member.ptPlanId.name} (₹${member.ptPlanId.price})` : 'No PT Plan'}
                            </p>
                        </div>
                        {member.trainerId && (
                            <div>
                                <p className="text-sm text-slate-400">Assigned Trainer</p>
                                <p className="text-sm font-medium text-slate-100">
                                    {member.trainerId.name}
                                </p>
                            </div>
                        )}
                        <div>
                            <p className="text-sm text-slate-400">PT Start Date</p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.ptStartDate ? formatDate(member.ptStartDate) : 'Not set'}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">PT End Date</p>
                            <p className="text-sm font-medium text-slate-100">
                                {member.ptEndDate ? formatDate(member.ptEndDate) : 'Not set'}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Days Remaining</p>
                            <p className={`text-sm font-semibold ${(() => {
                                if (!member.ptEndDate) return 'text-slate-500';
                                const daysRemaining = Math.ceil((new Date(member.ptEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                                if (daysRemaining < 0) return 'text-slate-500';
                                if (daysRemaining <= 7) return 'text-orange-500';
                                if (daysRemaining <= 30) return 'text-yellow-500';
                                return 'text-green-500';
                            })()}`}>
                                {(() => {
                                    if (!member.ptEndDate) return 'N/A';
                                    const daysRemaining = Math.ceil((new Date(member.ptEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                                    if (daysRemaining < 0) return 'Expired';
                                    return `${daysRemaining} days`;
                                })()}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">PT Payment Status</p>
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${member.ptPaymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                                member.ptPaymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                                }`}>
                                {member.ptPaymentStatus?.toUpperCase() || 'UNPAID'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Payment Summary */}
                <div className="rounded-lg bg-slate-800 p-6 shadow border border-slate-700 relative group">
                    <div className="flex justify-between items-start">
                        <h2 className="text-lg font-medium text-slate-100">Payment Summary</h2>
                        <button
                            onClick={() => setEditingSection('financials')}
                            className="text-slate-400 hover:text-green-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <Edit className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-4 space-y-3">
                        <div>
                            <p className="text-sm text-slate-400">Total Price</p>
                            <p className="text-lg font-semibold text-slate-100">₹{totalDue.toLocaleString()}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Total Paid</p>
                            <p className="text-lg font-semibold text-green-500">₹{((member.totalPaid || 0) + (member.ptTotalPaid || 0)).toLocaleString()}</p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Balance</p>
                            <p className={`text-lg font-semibold ${balance > 0 ? 'text-red-500' : 'text-green-500'}`}>
                                ₹{balance.toLocaleString()}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Payment Status</p>
                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${member.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                                member.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                                }`}>
                                {member.paymentStatus?.toUpperCase() || 'UNPAID'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Membership History Section */}
            <div className="rounded-lg bg-slate-800 p-6 shadow border border-slate-700">
                <h2 className="text-lg font-medium text-slate-100">Membership History</h2>
                <div className="mt-4 space-y-4">
                    {payments.filter((p: any) => p.planType === 'membership' || p.planType === 'Plan').length === 0 ? (
                        <p className="text-sm text-slate-400">No membership history found.</p>
                    ) : (
                        payments
                            .filter((p: any) => p.planType === 'membership' || p.planType === 'Plan')
                            .map((payment: any) => {
                                // Infer dates if not explicitly stored in payment (fallback logic)
                                const startDate = payment.paymentDate;
                                const duration = payment.planId?.duration || 1; // Default to 1 month if unknown
                                const endDate = new Date(startDate);
                                endDate.setMonth(endDate.getMonth() + duration);

                                return (
                                    <div key={payment._id} className="rounded-md border border-slate-700 p-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-sm text-slate-400">Plan Name</p>
                                                <p className="text-sm font-medium text-slate-100">{payment.planId?.name || 'Unknown Plan'}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm text-slate-400">Amount</p>
                                                <p className="text-sm font-medium text-slate-100">₹{payment.amount.toLocaleString()}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm text-slate-400">Start Date</p>
                                                <p className="text-sm font-medium text-slate-100">{formatDate(startDate)}</p>
                                            </div>
                                            <div>
                                                <p className="text-sm text-slate-400">End Date</p>
                                                <p className="text-sm font-medium text-slate-100">{formatDate(endDate)}</p>
                                            </div>
                                            <div className="col-span-2">
                                                <p className="text-sm text-gray-500">Status</p>
                                                <span className="inline-flex rounded-full bg-green-100 px-2 text-xs font-semibold leading-5 text-green-800">
                                                    Active
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                    )}
                </div>
            </div>

            {/* Linked Profiles Section */}
            <div className="rounded-lg bg-slate-800 p-6 shadow border border-slate-700">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-blue-400" />
                        <h2 className="text-lg font-medium text-slate-100">Linked Profiles</h2>
                        {linkedProfiles.length > 0 && (
                            <span className="inline-flex items-center rounded-full bg-blue-900/30 border border-blue-800/50 px-2 py-0.5 text-xs font-medium text-blue-400">
                                {linkedProfiles.length}
                            </span>
                        )}
                    </div>
                </div>

                {/* Add Link Form (Two-Step: Search then Link) */}
                <div className="mb-4 p-4 rounded-lg bg-slate-900/50 border border-slate-700">
                    <div className="flex flex-wrap items-end gap-2">
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-xs text-slate-400 mb-1">Search Member ID or Phone</label>
                            <input
                                type="text"
                                value={linkMemberId}
                                onChange={(e) => {
                                    setLinkMemberId(e.target.value);
                                    setSearchedMember(null);
                                    setSearchError('');
                                }}
                                onKeyPress={(e) => e.key === 'Enter' && handleSearchLinkMember()}
                                placeholder="e.g. M220 or 220"
                                className="w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>
                        <button
                            onClick={handleSearchLinkMember}
                            disabled={searchingMember || !linkMemberId.trim()}
                            className="flex items-center justify-center gap-1 w-24 rounded-md bg-slate-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-600 disabled:opacity-50 transition-colors"
                        >
                            {searchingMember ? '...' : 'Search'}
                        </button>
                    </div>

                    {searchError && (
                        <p className="mt-2 text-xs text-red-400">{searchError}</p>
                    )}

                    {searchedMember && (
                        <div className="mt-4 p-3 rounded-md bg-slate-800 border border-slate-600 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <Avatar name={searchedMember.name} src={searchedMember.profilePicture} size="sm" />
                                <div>
                                    <p className="text-sm font-medium text-slate-100">{searchedMember.name}</p>
                                    <p className="text-xs text-slate-400">{searchedMember.identifier}</p>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                                <select
                                    value={linkRelationship}
                                    onChange={(e) => setLinkRelationship(e.target.value)}
                                    className="w-32 rounded-md border border-slate-600 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                                >
                                    <option value="buddy">Buddy</option>
                                    <option value="spouse">Spouse</option>
                                    <option value="family">Family</option>
                                    <option value="friend">Friend</option>
                                    <option value="other">Other</option>
                                </select>
                                <button
                                    onClick={handleLinkMember}
                                    disabled={linkingInProgress}
                                    className="flex items-center gap-1 rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 transition-colors"
                                >
                                    <Plus className="h-4 w-4" />
                                    {linkingInProgress ? 'Linking...' : 'Link'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Linked Profiles List */}
                {linkedProfiles.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">No linked profiles yet. Link a member by entering their ID above.</p>
                ) : (
                    <div className="space-y-2">
                        {linkedProfiles.map((lp: any) => (
                            <div key={lp.linkId} className="flex items-center justify-between rounded-lg border border-slate-700 px-4 py-3 hover:bg-slate-700/30 transition-colors">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <Link className="h-4 w-4 text-slate-500 flex-shrink-0" />
                                    <div className="min-w-0">
                                        <a
                                            href={`/dashboard/members/${lp.memberId}`}
                                            className="text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline"
                                        >
                                            {lp.name}
                                        </a>
                                        <span className="ml-2 text-xs text-slate-500">({lp.memberId})</span>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                                lp.status === 'Active' ? 'bg-green-900/30 text-green-400 border border-green-800/50' :
                                                'bg-red-900/30 text-red-400 border border-red-800/50'
                                            }`}>
                                                {lp.status}
                                            </span>
                                            <span className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                                lp.source === 'auto' ? 'bg-purple-900/30 text-purple-400 border border-purple-800/50' :
                                                'bg-blue-900/30 text-blue-400 border border-blue-800/50'
                                            }`}>
                                                {lp.source === 'auto' ? 'Auto' : 'Admin'}
                                            </span>
                                            {lp.source === 'auto' && lp.bulkCheckinCount && (
                                                <span className="text-[10px] text-slate-500">
                                                    {lp.bulkCheckinCount}× together
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <select
                                        value={lp.relationship}
                                        onChange={(e) => handleUpdateRelationship(lp.linkId, e.target.value)}
                                        className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-300 focus:border-blue-500 focus:outline-none"
                                    >
                                        <option value="buddy">Buddy</option>
                                        <option value="spouse">Spouse</option>
                                        <option value="family">Family</option>
                                        <option value="friend">Friend</option>
                                        <option value="other">Other</option>
                                    </select>
                                    <button
                                        onClick={() => handleUnlinkMember(lp.linkId)}
                                        className="rounded-md p-1 text-slate-500 hover:bg-red-900/30 hover:text-red-400 transition-colors"
                                        title="Unlink"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* AI Analysis Section */}
            <div className="mt-8">
                <AIAnalysis
                    memberId={member._id}
                    initialData={member.aiAnalysis}
                    memberInfo={member}
                    onGenerate={fetchMemberDetails}
                />
            </div>

            {/* Payment History with Tabs */}
            <div className="rounded-lg bg-slate-800 shadow border border-slate-700">
                <div className="border-b border-slate-700 px-6 py-4">
                    <h2 className="text-lg font-medium text-slate-100">Payment History</h2>
                </div>

                {/* Tabs */}
                <div className="border-b border-slate-700">
                    <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
                        <button
                            onClick={() => setActiveTab('all')}
                            className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${activeTab === 'all'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-slate-300'
                                }`}
                        >
                            All Payments
                        </button>
                        <button
                            onClick={() => setActiveTab('membership')}
                            className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${activeTab === 'membership'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-slate-300'
                                }`}
                        >
                            Membership
                        </button>
                        <button
                            onClick={() => setActiveTab('pt')}
                            className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${activeTab === 'pt'
                                ? 'border-primary text-primary'
                                : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-slate-300'
                                }`}
                        >
                            PT Plan
                        </button>
                    </nav>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-700">
                        <thead className="bg-slate-900/50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Plan Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Mode</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Billed By</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Transaction ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Notes</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700 bg-slate-800">
                            {(() => {
                                const filteredPayments = payments.filter((payment: any) => {
                                    const planType = (payment.planType || '').toLowerCase();
                                    const isMembership = planType === 'plan' || planType === 'membership';
                                    const isPT = planType === 'ptplan' || planType === 'pt_plan';

                                    if (activeTab === 'membership' && !isMembership) return false;
                                    if (activeTab === 'pt' && !isPT) return false;
                                    return true;
                                });

                                if (filteredPayments.length === 0) {
                                    return (
                                        <tr>
                                            <td colSpan={9} className="px-6 py-8 text-center text-sm text-slate-400">
                                                No payment history for {activeTab === 'all' ? 'this member' : activeTab === 'membership' ? 'membership plans' : 'PT plans'}
                                            </td>
                                        </tr>
                                    );
                                }

                                return filteredPayments.map((payment: any) => {
                                    const planType = (payment.planType || '').toLowerCase();
                                    const isMembership = planType === 'plan' || planType === 'membership';
                                    const isPT = planType === 'ptplan' || planType === 'pt_plan';
                                    const label = isMembership ? 'Membership' :
                                        isPT ? 'PT Plan' :
                                            (payment.paymentCategory || 'Other');

                                    return (
                                        <tr key={payment._id}>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-100">
                                                {formatDate(payment.paymentDate)}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${isMembership
                                                    ? 'bg-purple-100 text-purple-800'
                                                    : label === 'PT Plan' ? 'bg-orange-100 text-orange-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                    }`}>
                                                    {/* Show specific Plan Name if available (e.g., 'Yearly'), otherwise Category */}
                                                    {payment.planId?.name || label}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-slate-100">
                                                ₹{payment.amount.toLocaleString()}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
                                                    {(payment.paymentMode || 'Cash').replace('_', ' ').toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-100">
                                                {payment.billedBy || '-'}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${payment.paymentStatus === 'completed' || !payment.paymentStatus ? 'bg-green-100 text-green-800' :
                                                    payment.paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                                        'bg-red-100 text-red-800'
                                                    }`}>
                                                    {(payment.paymentStatus || 'Completed').toUpperCase()}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-400">
                                                {payment.transactionId || payment.receiptNumber || '-'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-400">
                                                <div className="max-w-xs truncate" title={payment.notes}>
                                                    {payment.notes || '-'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right text-sm font-medium">
                                                <button
                                                    onClick={() => setEditingPayment(payment)}
                                                    className="text-indigo-400 hover:text-indigo-300"
                                                >
                                                    Edit
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                });
                            })()}
                        </tbody>
                    </table>
                </div>
            </div>

            {showPaymentForm && (
                <PaymentForm
                    member={member}
                    initialPlanType={paymentFormType}
                    onClose={() => {
                        setShowPaymentForm(false);
                        setPaymentFormType(undefined);
                    }}
                    onSuccess={handlePaymentSuccess}
                />
            )}

            {renewType && (
                <RenewModal
                    member={member}
                    type={renewType}
                    onClose={() => setRenewType(null)}
                    onSuccess={handlePaymentSuccess}
                    onClearDue={() => {
                        setShowDueClearForm({ show: true, type: renewType });
                        setRenewType(null);
                    }}
                />
            )}

            {showDueClearForm.show && showDueClearForm.type && (
                <DueClearForm 
                    member={member}
                    dueType={showDueClearForm.type}
                    onClose={() => setShowDueClearForm({ show: false })}
                    onSuccess={handlePaymentSuccess}
                />
            )}

            {editingPayment && (
                <PaymentForm
                    member={member}
                    payment={editingPayment}
                    onClose={() => setEditingPayment(null)}
                    onSuccess={() => {
                        fetchMemberDetails();
                    }}
                />
            )}

            {showHistoryModal && member && (
                <MemberHistoryModal
                    member={member}
                    onClose={() => setShowHistoryModal(false)}
                />
            )}
        </div>
    );
}
