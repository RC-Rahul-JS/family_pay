/**
 * Mock NPCI UPI Gateway Service
 * Simulates real NPCI payment processing
 */

class NPCIGateway {
    constructor() {
        this.successRate = 0.95; // 95% success rate
    }

    /**
     * Validate UPI ID format
     */
    validateUpiId(upiId) {
        const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
        return upiRegex.test(upiId);
    }

    /**
     * Generate transaction reference number
     */
    generateTransactionRef() {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 1000000);
        return `UPI${timestamp}${random}`;
    }

    /**
     * Process UPI payment
     * @param {Object} paymentData - Payment details
     * @returns {Promise<Object>} - Payment result
     */
    async processPayment(paymentData) {
        const { fromUpiId, toUpiId, amount } = paymentData;

        // Validate UPI IDs
        if (!this.validateUpiId(fromUpiId) || !this.validateUpiId(toUpiId)) {
            return {
                success: false,
                message: 'Invalid UPI ID format',
                transactionRef: null
            };
        }

        // Simulate network delay (500ms - 2s)
        const delay = Math.random() * 1500 + 500;
        await new Promise(resolve => setTimeout(resolve, delay));

        // Simulate success/failure
        const isSuccess = Math.random() < this.successRate;

        if (isSuccess) {
            return {
                success: true,
                message: 'Payment processed successfully',
                transactionRef: this.generateTransactionRef(),
                timestamp: new Date(),
                amount
            };
        } else {
            // Random failure reasons
            const failureReasons = [
                'Insufficient funds',
                'Transaction declined by bank',
                'Network timeout',
                'Invalid beneficiary account'
            ];
            const randomReason = failureReasons[Math.floor(Math.random() * failureReasons.length)];

            return {
                success: false,
                message: randomReason,
                transactionRef: null
            };
        }
    }

    /**
     * Verify transaction status
     */
    async verifyTransaction(transactionRef) {
        // Simulate verification delay
        await new Promise(resolve => setTimeout(resolve, 300));

        return {
            success: true,
            status: 'COMPLETED',
            transactionRef
        };
    }
}

module.exports = new NPCIGateway();
