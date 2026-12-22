'use client';

import { useState, useEffect } from 'react';
import { X, RefreshCw, AlertTriangle } from 'lucide-react';
import { BILLED_BY_OPTIONS, DEFAULT_BILLED_BY } from '@/lib/billedBy';
import { RenewalType, addToDateInput, daysUntil, defaultRenewalStart, toDateInput } from '@/lib/renewal';

interface RenewModalProps {
    member: any;
    type: RenewalType;
    onClose: () => void;
    onSuccess: () => void;
    /** Called when the user chooses to collect the old balance before renewing. */
    onClearDue: () => void;
}

const PT_DEFAULT_DAYS = 30;

const inputClass = 'mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-slate-100 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20';
const labelClass = 'block text-sm font-medium text-slate-400';

const formatDate = (value?: string | null) =>
    value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;

export default function RenewModal({ member, type, onClose, onSuccess, onClearDue }: RenewModalProps) {
    const isPT = type === 'pt_plan';
    const title = isPT ? 'Renew PT' : 'Renew Membership';
    const currentPlan = isPT ? member.ptPlanId : member.planId;
    const currentEnd = isPT ? member.ptEndDate : member.membershipEndDate;
    const previousDue = (isPT ? member.currentPTBalance : member.currentBalance) || 0;
    const daysLeft = daysUntil(currentEnd);
    const initialStart = defaultRenewalStart(currentEnd);

    const [plans, setPlans] = useState<any[]>([]);
    const [trainers, setTrainers] = useState<any[]>([]);
    const [planId, setPlanId] = useState<string>(currentPlan?._id || currentPlan || '');
    const [trainerId, setTrainerId] = useState<string>(member.trainerId?._id || member.trainerId || '');
    const [startDate, setStartDate] = useState(initialStart);
    const [ptEndDate, setPtEndDate] = useState(addToDateInput(initialStart, { days: PT_DEFAULT_DAYS }));
    // null = not edited yet, so follow the selected plan's price
    const [priceInput, setPriceInput] = useState<string | null>(null);
    const [amountInput, setAmountInput] = useState<string | null>(null);
    const [paymentMode, setPaymentMode] = useState('cash');
    const [billedBy, setBilledBy] = useState(DEFAULT_BILLED_BY);
    const [paymentDate, setPaymentDate] = useState(toDateInput(new Date()));
    const [transactionId, setTransactionId] = useState('');
    const [notes, setNotes] = useState('');
    const [dropDue, setDropDue] = useState(false);
    const [loadingPlans, setLoadingPlans] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const load = async (url: string) => {
            const res = await fetch(url);
            const json = await res.json();
            if (!json.success) throw new Error(json.error || 'Failed to load');
            return json.data;
        };
        Promise.all([
            load(isPT ? '/api/pt-plans' : '/api/plans'),
            isPT ? load('/api/trainers') : Promise.resolve([]),
        ])
            .then(([planList, trainerList]) => {
                setPlans(planList);
                setTrainers(trainerList);
            })
            .catch(() => setError('Could not load plans. Close this and try again.'))
            .finally(() => setLoadingPlans(false));
    }, [isPT]);

    const selectedPlan = plans.find((p) => p._id === planId);
    const price = priceInput ?? (selectedPlan ? String(selectedPlan.price) : '');
    const amount = amountInput ?? price;
    const remaining = Number(price) - Number(amount);
    const endDate = isPT
        ? ptEndDate
        : selectedPlan ? addToDateInput(startDate, { months: selectedPlan.duration }) : '';

    const handleStartChange = (value: string) => {
        setStartDate(value);
        if (isPT) setPtEndDate(addToDateInput(value, { days: PT_DEFAULT_DAYS }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPlan) return setError('Please select a plan.');
        if (remaining < 0) return setError('Amount paid cannot be more than the price.');
        if (isPT && ptEndDate <= startDate) return setError('PT end date must be after the start date.');

        setSaving(true);
        setError('');
        try {
            const res = await fetch('/api/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    memberId: member._id,
                    planType: type,
                    planId,
                    isRenewal: true,
                    paymentCategory: 'Plan',
                    customPlanPrice: Number(price),
                    amount: Number(amount),
                    paymentMode,
                    billedBy,
                    paymentDate,
                    transactionId,
                    notes,
                    ...(isPT
                        ? { ptStartDate: startDate, ptEndDate, trainerId: trainerId || undefined }
                        : { renewalStartDate: startDate }),
                }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to renew');
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message);
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto whitespace-normal text-left rounded-xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-xl font-bold text-slate-100">
                        <RefreshCw className="h-5 w-5 text-blue-400" />
                        {title}
                    </h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-white transition-colors">
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <div className="mb-5 rounded-lg bg-blue-500/10 border border-blue-500/20 p-4 text-sm">
                    <span className="font-bold text-lg text-slate-100">{member.name}</span>
                    <span className="block text-blue-400">
                        {daysLeft !== null && daysLeft < 0 ? 'Expired on' : 'Expires on'} {formatDate(currentEnd)}
                    </span>
                </div>

                {previousDue > 0 && (
                    <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
                        <p className="flex items-center gap-2 font-semibold text-amber-300">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            {rupees(previousDue)} is still unpaid from the current plan
                        </p>
                        <p className="mt-1 text-amber-400/80">Renewing starts a new balance, so collect this first.</p>
                        <button type="button" onClick={onClearDue}
                            className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 font-medium text-amber-300 hover:bg-amber-500/20 transition-colors">
                            Collect {rupees(previousDue)} first
                        </button>
                        <label className="mt-3 flex items-center gap-2 text-slate-300">
                            <input type="checkbox" checked={dropDue} onChange={(e) => setDropDue(e.target.checked)} className="h-4 w-4 rounded border-slate-600" />
                            Renew anyway and drop the old due
                        </label>
                    </div>
                )}

                {error && (
                    <div role="alert" className="mb-4 rounded-md bg-rose-500/10 border border-rose-500/20 p-3 text-sm text-rose-400">{error}</div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className={`${labelClass} ${isPT ? '' : 'sm:col-span-2'}`}>
                            {isPT ? 'PT Plan *' : 'Membership Plan *'}
                            <select required value={selectedPlan ? planId : ''} disabled={loadingPlans} className={inputClass}
                                onChange={(e) => {
                                    setPlanId(e.target.value);
                                    setPriceInput(null);
                                    setAmountInput(null);
                                }}>
                                <option value="">{loadingPlans ? 'Loading plans...' : 'Select a plan'}</option>
                                {plans.map((p) => (
                                    <option key={p._id} value={p._id}>
                                        {p.name} - ₹{p.price} ({isPT ? `${p.sessions} sessions` : `${p.duration} ${p.duration === 1 ? 'month' : 'months'}`})
                                    </option>
                                ))}
                            </select>
                        </label>
                        {isPT && (
                            <label className={labelClass}>
                                Trainer
                                <select value={trainerId} onChange={(e) => setTrainerId(e.target.value)} className={inputClass}>
                                    <option value="">Keep current trainer</option>
                                    {trainers.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                                </select>
                            </label>
                        )}

                        <label className={labelClass}>
                            New Start Date *
                            <input type="date" required value={startDate} onChange={(e) => handleStartChange(e.target.value)} style={{ colorScheme: 'dark' }} className={inputClass} />
                        </label>
                        {isPT ? (
                            <label className={labelClass}>
                                New End Date *
                                <input type="date" required value={ptEndDate} onChange={(e) => setPtEndDate(e.target.value)} style={{ colorScheme: 'dark' }} className={inputClass} />
                            </label>
                        ) : (
                            <div className={labelClass}>
                                New End Date
                                <p className="mt-1 rounded-lg border border-slate-800 bg-slate-800/50 px-4 py-2 text-slate-100">{formatDate(endDate)}</p>
                            </div>
                        )}

                        <label className={labelClass}>
                            Price (₹) *
                            <input type="number" required min="1" step="0.01" value={price} onChange={(e) => setPriceInput(e.target.value)} className={inputClass} />
                            <span className="mt-1 block text-xs text-slate-500">Lower this to give a discount</span>
                        </label>
                        <label className={labelClass}>
                            Paying Now (₹) *
                            <input type="number" required min="0" step="0.01" value={amount} onChange={(e) => setAmountInput(e.target.value)} className={inputClass} />
                            {remaining > 0 && (
                                <span className="mt-1 block text-xs text-amber-400">{rupees(remaining)} will be left as due</span>
                            )}
                        </label>

                        <label className={labelClass}>
                            Payment Mode *
                            <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className={inputClass}>
                                <option value="cash">Cash</option>
                                <option value="card">Card</option>
                                <option value="upi">UPI</option>
                                <option value="bank_transfer">Bank Transfer</option>
                                <option value="cheque">Cheque</option>
                            </select>
                        </label>
                        <label className={labelClass}>
                            Payment Date *
                            <input type="date" required value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} style={{ colorScheme: 'dark' }} className={inputClass} />
                        </label>
                        <label className={labelClass}>
                            Billed By *
                            <select required value={billedBy} onChange={(e) => setBilledBy(e.target.value)} className={inputClass}>
                                {BILLED_BY_OPTIONS.map((name) => <option key={name} value={name}>{name}</option>)}
                            </select>
                        </label>
                        <label className={labelClass}>
                            Transaction ID
                            <input type="text" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder="Optional" className={inputClass} />
                        </label>
                        <label className={`${labelClass} sm:col-span-2`}>
                            Notes
                            <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" className={inputClass} />
                        </label>
                    </div>

                    <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-6">
                        <button type="button" onClick={onClose}
                            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors">
                            Cancel
                        </button>
                        <button type="submit" disabled={saving || loadingPlans || (previousDue > 0 && !dropDue)}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-blue-500/20 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                            {saving ? 'Renewing...' : title}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
