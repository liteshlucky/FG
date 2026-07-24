import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    name: {
        type: String,
    },
    role: {
        type: String,
        enum: ['admin', 'trainer', 'sales', 'support'],
        default: 'admin',
    },
    trainerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trainer',
    }
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', UserSchema);
