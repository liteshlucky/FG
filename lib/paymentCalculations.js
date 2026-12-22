
/**
 * Calculate payment status based on plan price, total paid, and admission fee
 * @param {number} totalPlanPrice - The total price of the plan
 * @param {number} totalPaid - The total amount paid so far
 * @param {number} admissionFee - The admission fee amount (default 0)
 * @returns {string} - 'paid', 'partial', or 'unpaid'
 */
export function calculatePaymentStatus(totalPlanPrice, totalPaid, admissionFee = 0) {
    const totalDue = totalPlanPrice + admissionFee;

    // Handle edge case where totalDue is 0 (e.g. free plan)
    if (totalDue === 0) return 'paid';

    if (!totalPaid || totalPaid === 0) return 'unpaid';
    if (totalPaid >= totalDue) return 'paid';
    return 'partial';
}

/**
 * Calculate current balance dynamically
 * @param {number} totalPlanPrice 
 * @param {number} totalPaid 
 * @param {number} admissionFee 
 * @returns {number} - The remaining balance (non-negative)
 */
export function calculateBalance(totalPlanPrice, totalPaid, admissionFee = 0) {
    const totalDue = totalPlanPrice + admissionFee;
    return Math.max(0, totalDue - (totalPaid || 0));
}

/**
 * Generate a unique receipt number
 * Format: RCP-YYYYMMDD-XXXXX
 * @returns {string}
 */
export function generateReceiptNumber() {
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
    // Generate 5 random digits
    const random = Math.floor(Math.random() * 90000) + 10000;
    return `RCP-${dateStr}-${random}`;
}

/**
 * Calculate membership end date based on start date and duration
 * @param {Date|string} startDate 
 * @param {number} durationMonths 
 * @returns {Date}
 */
export function calculateMembershipEndDate(startDate, durationMonths) {
    const start = new Date(startDate);
    // Clone date to avoid mutating original
    const end = new Date(start);
    end.setMonth(end.getMonth() + durationMonths);
    return end;
}

/**
 * Determine membership status based on end date
 * @param {Date|string} endDate 
 * @returns {string} - 'Active', 'Expired', or 'Expiring Soon'
 */
export function getMembershipStatus(endDate) {
    if (!endDate) return 'Pending';

    const now = new Date();
    const end = new Date(endDate);

    // Reset time parts for accurate day comparison
    const todayNoTime = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endDateNoTime = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    const diffTime = endDateNoTime - todayNoTime;
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (daysRemaining < 0) return 'Expired';
    if (daysRemaining <= 7) return 'Expiring Soon'; // This is a UI status, DB stores 'Active' usually
    return 'Active';
}

const PT_TYPES = ['PTplan', 'pt_plan'];

export function isPTPayment(payment) {
    return PT_TYPES.includes(payment.planType);
}

const createdTime = (payment) => (payment.createdAt || payment._id.getTimestamp()).getTime();

/**
 * Keep only the payments that count towards the member's current plan.
 * A renewal (or new membership) resets the paid total, so anything recorded before it
 * belongs to an earlier cycle. Members with no such record keep their full history.
 * @param {Array} payments - All payments of one member
 * @param {boolean} isPT - true for PT payments, false for membership payments
 */
export function getCurrentCyclePayments(payments, isPT) {
    const sameType = payments.filter(p => isPTPayment(p) === isPT);
    const resetActions = isPT ? ['renewal'] : ['new', 'renewal'];
    const cycleStart = Math.max(
        -Infinity,
        ...sameType.filter(p => resetActions.includes(p.membershipAction)).map(createdTime)
    );
    return sameType.filter(p => createdTime(p) >= cycleStart);
}

/** Amount a payment adds to the paid total (debits don't count). */
export function paidAmount(payment) {
    return payment.transactionType === 'Debit' ? 0 : (payment.amount || 0);
}

/**
 * Set the membership or PT paid total on a member, along with the matching status.
 * Does not save the member.
 */
export function setPaidTotal(member, isPT, total) {
    const totalPaid = Math.max(0, total);
    const price = (isPT ? member.ptTotalPlanPrice : member.totalPlanPrice) || 0;
    const admissionFee = isPT ? 0 : (member.admissionFeeAmount || 0);
    const status = price + admissionFee === 0 && totalPaid === 0
        ? 'unpaid'
        : calculatePaymentStatus(price, totalPaid, admissionFee);

    if (isPT) {
        member.ptTotalPaid = totalPaid;
        member.ptPaymentStatus = status;
    } else {
        member.totalPaid = totalPaid;
        member.paymentStatus = status;
    }
}

/** Rebuild both paid totals from a member's payment records. Does not save the member. */
export function recalculatePaidTotals(member, payments) {
    for (const isPT of [false, true]) {
        const total = getCurrentCyclePayments(payments, isPT).reduce((sum, p) => sum + paidAmount(p), 0);
        setPaidTotal(member, isPT, total);
    }
}
