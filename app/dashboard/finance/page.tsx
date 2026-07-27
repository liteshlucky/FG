'use client';

import { useState, useEffect } from 'react';
import { DollarSign, Filter, Download, Search, Plus, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import TransactionModal from '@/components/TransactionModal';

export default function FinancePage() {
    const [transactions, setTransactions] = useState<any[]>([]);
    const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [totalRecords, setTotalRecords] = useState(0);
    const [modalOpen, setModalOpen] = useState(false);
    const [filters, setFilters] = useState({
        search: '',
        type: '', // 'income', 'expense'
        dateRange: 'this_month',
        startDate: '',
        endDate: '',
    });

    useEffect(() => {
        // Set default date range to current month
        handleDateRangeChange('this_month');
    }, []);

    const formatDateLocal = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const handleDateRangeChange = (range: string) => {
        const now = new Date();
        let start = '', end = '';

        switch (range) {
            case 'today':
                start = formatDateLocal(now);
                end = formatDateLocal(now);
                break;
            case 'yesterday':
                const yesterday = new Date(now);
                yesterday.setDate(now.getDate() - 1);
                start = formatDateLocal(yesterday);
                end = formatDateLocal(yesterday);
                break;
            case 'this_week':
                const startOfWeek = new Date(now);
                startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday as start
                const endOfWeek = new Date(startOfWeek);
                endOfWeek.setDate(startOfWeek.getDate() + 6);
                start = formatDateLocal(startOfWeek);
                end = formatDateLocal(endOfWeek);
                break;
            case 'last_week':
                const startOfLastWeek = new Date(now);
                startOfLastWeek.setDate(now.getDate() - now.getDay() - 7);
                const endOfLastWeek = new Date(startOfLastWeek);
                endOfLastWeek.setDate(startOfLastWeek.getDate() + 6);
                start = formatDateLocal(startOfLastWeek);
                end = formatDateLocal(endOfLastWeek);
                break;
            case 'this_month':
                start = formatDateLocal(new Date(now.getFullYear(), now.getMonth(), 1));
                end = formatDateLocal(new Date(now.getFullYear(), now.getMonth() + 1, 0));
                break;
            case 'last_month':
                start = formatDateLocal(new Date(now.getFullYear(), now.getMonth() - 1, 1));
                end = formatDateLocal(new Date(now.getFullYear(), now.getMonth(), 0));
                break;
            case 'custom':
                setFilters(prev => ({ ...prev, dateRange: range }));
                return;
        }
        
        setFilters(prev => ({ ...prev, dateRange: range, startDate: start, endDate: end }));
    };

    useEffect(() => {
        if (filters.startDate && filters.endDate) {
            setPage(1);
            fetchFinanceData(1, false);
        }
    }, [filters.startDate, filters.endDate, filters.type]);

    const fetchFinanceData = async (pageNum = 1, isAppending = false) => {
        if (isAppending) {
            setLoadingMore(true);
        } else {
            setLoading(true);
        }
        try {
            const params = new URLSearchParams();
            if (filters.startDate) params.append('startDate', filters.startDate);
            if (filters.endDate) params.append('endDate', filters.endDate);
            if (filters.type) params.append('type', filters.type);
            params.append('page', pageNum.toString());
            params.append('limit', '20');
            params.append('_t', Date.now().toString());

            const res = await fetch(`/api/finance?${params.toString()}`, { cache: 'no-store' });
            const data = await res.json();
            if (data.success) {
                const newRecords = data.data.records || [];
                if (isAppending) {
                    setTransactions(prev => [...prev, ...newRecords]);
                } else {
                    setTransactions(newRecords);
                }
                setSummary(data.data.summary);
                setHasMore(data.data.pagination?.hasMore || false);
                setTotalRecords(data.data.pagination?.totalRecords || newRecords.length);
                setPage(pageNum);
            }
        } catch (error) {
            console.error('Failed to fetch finance data', error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    const handleLoadMore = () => {
        if (!loadingMore && hasMore) {
            fetchFinanceData(page + 1, true);
        }
    };

    useEffect(() => {
        const handleScroll = () => {
            if (loading || loadingMore || !hasMore) return;
            if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 300) {
                handleLoadMore();
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [loading, loadingMore, hasMore, page, filters]);

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this transaction?')) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/finance?id=${id}`, {
                method: 'DELETE',
            });
            const data = await res.json();
            if (data.success) {
                fetchFinanceData();
            } else {
                alert(data.error || 'Failed to delete transaction');
            }
        } catch (error) {
            console.error('Delete error', error);
            alert('Failed to delete transaction');
        } finally {
            setLoading(false);
        }
    };

    const filteredTransactions = transactions.filter((t: any) => {
        const searchLower = filters.search.toLowerCase();
        return !filters.search ||
            t.title.toLowerCase().includes(searchLower) ||
            t.category?.toLowerCase().includes(searchLower);
    });

    const exportToCSV = () => {
        const headers = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Mode'];
        const rows = filteredTransactions.map((t: any) => [
            new Date(t.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }),
            t.title,
            t.category || '-',
            t.type,
            t.amount,
            t.mode
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `finance-${filters.startDate}-to-${filters.endDate}.csv`;
        a.click();
    };

    if (loading && !transactions.length) return <div className="p-8 text-center">Loading Finance Data...</div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-100">Finance Dashboard</h1>
                    <p className="mt-1 text-sm text-slate-400">
                        Overview from {new Date(filters.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })} to {new Date(filters.endDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={exportToCSV}
                        className="flex items-center rounded-md border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700"
                    >
                        <Download className="mr-2 h-4 w-4" />
                        Export
                    </button>
                    <button
                        onClick={() => setModalOpen(true)}
                        className="flex items-center rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Transaction
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="overflow-hidden rounded-lg bg-slate-800 px-4 py-5 shadow sm:p-6 border border-slate-700">
                    <dt className="truncate text-sm font-medium text-slate-400">Total Income</dt>
                    <dd className="mt-1 text-3xl font-semibold tracking-tight text-green-400">₹ {summary.totalIncome.toLocaleString()}</dd>
                    <div className="mt-2 flex items-center text-sm text-green-400">
                        <TrendingUp className="mr-1 h-4 w-4" /> Income
                    </div>
                </div>
                <div className="overflow-hidden rounded-lg bg-slate-800 px-4 py-5 shadow sm:p-6 border border-slate-700">
                    <dt className="truncate text-sm font-medium text-slate-400">Total Expense</dt>
                    <dd className="mt-1 text-3xl font-semibold tracking-tight text-red-400">₹ {summary.totalExpense.toLocaleString()}</dd>
                    <div className="mt-2 flex items-center text-sm text-red-400">
                        <TrendingDown className="mr-1 h-4 w-4" /> Expenses
                    </div>
                </div>
                <div className="overflow-hidden rounded-lg bg-slate-800 px-4 py-5 shadow sm:p-6 border border-slate-700">
                    <dt className="truncate text-sm font-medium text-slate-400">Net Balance</dt>
                    <dd className={`mt-1 text-3xl font-semibold tracking-tight ${summary.netBalance >= 0 ? 'text-slate-100' : 'text-red-400'}`}>
                        ₹ {summary.netBalance.toLocaleString()}
                    </dd>
                    <div className="mt-2 text-sm text-slate-500">Net Profit/Loss</div>
                </div>
            </div>

            {/* Filters */}
            <div className="rounded-lg bg-slate-800 p-4 shadow border border-slate-700">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search transactions..."
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            className="w-full rounded-md border border-slate-600 bg-slate-900 text-slate-100 pl-10 pr-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                        />
                    </div>
                    <select
                        value={filters.type}
                        onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                        className="rounded-md border border-slate-600 bg-slate-900 text-slate-100 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                    >
                        <option value="">All Types</option>
                        <option value="income">Income Only</option>
                        <option value="expense">Expense Only</option>
                    </select>
                    <select
                        value={filters.dateRange}
                        onChange={(e) => handleDateRangeChange(e.target.value)}
                        className="rounded-md border border-slate-600 bg-slate-900 text-slate-100 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                    >
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="this_week">This Week</option>
                        <option value="last_week">Last Week</option>
                        <option value="this_month">This Month</option>
                        <option value="last_month">Last Month</option>
                        <option value="custom">Custom</option>
                    </select>
                    <input
                        type="date"
                        value={filters.startDate}
                        onChange={(e) => setFilters({ ...filters, startDate: e.target.value, dateRange: 'custom' })}
                        className="rounded-md border border-slate-600 bg-slate-900 text-slate-100 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                        disabled={filters.dateRange !== 'custom'}
                    />
                    <input
                        type="date"
                        value={filters.endDate}
                        onChange={(e) => setFilters({ ...filters, endDate: e.target.value, dateRange: 'custom' })}
                        className="rounded-md border border-slate-600 bg-slate-900 text-slate-100 px-3 py-2 text-sm focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                        disabled={filters.dateRange !== 'custom'}
                    />
                </div>
            </div>

            {/* Transactions Table */}
            <div className="overflow-x-auto rounded-lg border border-slate-700 bg-slate-800 shadow">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-700">
                        <thead className="bg-slate-900">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Title</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Category</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Type</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Amount</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Mode</th>
                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-400">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700 bg-slate-800">
                            {filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-400">
                                        No transactions found for this period.
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map((t: any) => (
                                    <tr key={t._id} className="hover:bg-slate-700/50">
                                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-300">
                                            {new Date(t.date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-slate-100">
                                            {t.title}
                                            {t.isSystem && <span className="ml-2 inline-flex items-center rounded bg-slate-700 px-2 py-0.5 text-xs font-medium text-slate-300">System</span>}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-400">{t.category}</td>
                                        <td className="whitespace-nowrap px-6 py-4">
                                            <span className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${t.type === 'income' ? 'bg-green-900/30 text-green-400 border border-green-800/50' : 'bg-red-900/30 text-red-400 border border-red-800/50'}`}>
                                                {t.type.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className={`whitespace-nowrap px-6 py-4 text-sm font-semibold ${t.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                                            {t.type === 'income' ? '+' : '-'} ₹{t.amount.toLocaleString()}
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-400 capitalize">
                                            {t.mode?.replace('_', ' ') || '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                                            {!t.isSystem && (
                                                <button
                                                    onClick={() => handleDelete(t._id)}
                                                    className="text-red-400 hover:text-red-300"
                                                    title="Delete Transaction"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination & Load More Controls */}
            {hasMore && (
                <div className="flex flex-col items-center justify-center py-4 space-y-2">
                    <p className="text-xs text-slate-400">
                        Showing <span className="font-semibold text-slate-200">{transactions.length}</span> of <span className="font-semibold text-slate-200">{totalRecords}</span> transactions
                    </p>
                    <button
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-700 bg-slate-800 text-sm font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-colors disabled:opacity-50 shadow-sm"
                    >
                        {loadingMore ? (
                            <>
                                <span className="animate-spin rounded-full h-4 w-4 border-2 border-slate-400 border-t-blue-500"></span>
                                Loading more transactions...
                            </>
                        ) : (
                            'Load More Transactions'
                        )}
                    </button>
                </div>
            )}
            {!hasMore && transactions.length > 0 && (
                <div className="text-center py-3 text-xs text-slate-500">
                    Showing all {transactions.length} transactions
                </div>
            )}

            <TransactionModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                onSuccess={fetchFinanceData}
            />
        </div>
    );
}
