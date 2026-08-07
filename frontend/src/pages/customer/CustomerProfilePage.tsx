import React, { useState } from 'react';
import { User, Mail, Phone, KeyRound, ShieldCheck, Check, AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { useNavigate } from 'react-router-dom';

export const CustomerProfilePage: React.FC = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(user?.date_of_birth || '');
  const [studentIdNumber, setStudentIdNumber] = useState(user?.student_id_number || '');
  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);

  const handleClaimReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCode.trim()) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      setClaiming(true);
      const res = await api.post('/orders/claim-receipt', { claim_code: claimCode.trim() });
      setSuccessMsg(res.data.message);
      setClaimCode('');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to claim receipt');
    } finally {
      setClaiming(false);
    }
  };

  // OTP Verification States
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailOtpVerified, setEmailOtpVerified] = useState(false);
  const [demoEmailOtp, setDemoEmailOtp] = useState('');

  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [phoneOtpVerified, setPhoneOtpVerified] = useState(false);
  const [demoPhoneOtp, setDemoPhoneOtp] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Send OTP for Email
  const handleSendEmailOtp = async () => {
    if (!email.trim()) {
      setErrorMsg('Please enter a valid email address');
      return;
    }
    setErrorMsg('');
    try {
      const res = await api.post('/users/send-otp', { target: email.trim(), type: 'email' });
      setEmailOtpSent(true);
      setEmailOtpVerified(false);
      setDemoEmailOtp(res.data.otp || '');
      if (res.data.delivered_real) {
        setSuccessMsg(`Real OTP code dispatched to ${email}. Please check your inbox.`);
      } else {
        setSuccessMsg(`OTP generated for ${email}. (${res.data.status_detail} Code: ${res.data.otp})`);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to send Email OTP');
    }
  };

  // Verify Email OTP
  const handleVerifyEmailOtp = async () => {
    if (!emailOtpCode.trim()) {
      setErrorMsg('Please enter the 6-digit OTP code received on email');
      return;
    }
    setErrorMsg('');
    try {
      await api.post('/users/verify-otp', { target: email.trim(), otp: emailOtpCode.trim() });
      setEmailOtpVerified(true);
      setSuccessMsg('Email address verified successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Invalid Email OTP');
    }
  };

  // Send OTP for Phone
  const handleSendPhoneOtp = async () => {
    if (!phone.trim()) {
      setErrorMsg('Please enter a valid mobile number');
      return;
    }
    setErrorMsg('');
    try {
      const res = await api.post('/users/send-otp', { target: phone.trim(), type: 'phone' });
      setPhoneOtpSent(true);
      setPhoneOtpVerified(false);
      setDemoPhoneOtp(res.data.otp || '');
      if (res.data.delivered_real) {
        setSuccessMsg(`Real SMS OTP code sent to ${phone}. Please check your SMS inbox.`);
      } else {
        setSuccessMsg(`OTP generated for ${phone}. (${res.data.status_detail} Code: ${res.data.otp})`);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to send Mobile OTP');
    }
  };

  // Verify Phone OTP
  const handleVerifyPhoneOtp = async () => {
    if (!phoneOtpCode.trim()) {
      setErrorMsg('Please enter the 6-digit OTP code received on mobile');
      return;
    }
    setErrorMsg('');
    try {
      await api.post('/users/verify-otp', { target: phone.trim(), otp: phoneOtpCode.trim() });
      setPhoneOtpVerified(true);
      setSuccessMsg('Mobile number verified successfully!');
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Invalid Mobile OTP');
    }
  };

  // Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const emailChanged = email.trim().toLowerCase() !== (user?.email || '').toLowerCase();
    const phoneChanged = phone.trim() !== (user?.phone || '');

    if (emailChanged && !emailOtpVerified) {
      setErrorMsg('Please verify your new email address with OTP before saving.');
      return;
    }

    if (phoneChanged && !phoneOtpVerified) {
      setErrorMsg('Please verify your mobile number with OTP before saving.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.put('/users/me', {
        full_name: fullName.trim(),
        email: emailChanged ? email.trim() : undefined,
        phone: phoneChanged ? phone.trim() : undefined,
        date_of_birth: dateOfBirth.trim() || undefined,
        student_id_number: studentIdNumber.trim() || undefined,
        email_otp: emailChanged ? emailOtpCode : undefined,
        phone_otp: phoneChanged ? phoneOtpCode : undefined,
      });

      setSuccessMsg('Profile details updated and verified successfully!');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Failed to update profile details');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">My Profile</h1>
          <p className="text-xs text-slate-500">Update your personal details & verify contact info with OTP</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-2xl text-red-600 dark:text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 rounded-2xl text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-5 h-5 flex-shrink-0" />
          {successMsg}
        </div>
      )}

      {/* CK Streak Rewards Card */}
      <div className="glass-panel p-5 bg-gradient-to-tr from-amber-500/10 via-brand-500/5 to-purple-500/10 border-amber-300 dark:border-amber-700/50 space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔥</span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">CK Streak Rewards</h2>
              <p className="text-[11px] text-slate-500">Spend ₹199+ for 9 consecutive days to unlock ₹199 OFF on your 10th order!</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-amber-500 text-white font-black text-xs rounded-full shadow-sm">
            Day {user?.current_streak_days || 0} of 9
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-3 overflow-hidden p-0.5 border border-slate-300 dark:border-slate-700">
          <div
            className="bg-gradient-to-r from-amber-500 to-brand-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, ((user?.current_streak_days || 0) / 9) * 100)}%` }}
          />
        </div>

        {user?.streak_reward_available && (
          <div className="p-3 bg-emerald-500 text-white rounded-xl text-xs font-black text-center shadow-md animate-bounce">
            🎉 REWARD UNLOCKED: ₹199 OFF on your next order! Use code <span className="underline">STREAK199</span> at checkout.
          </div>
        )}
      </div>

      {/* Claim Guest Receipt Card */}
      <form onSubmit={handleClaimReceipt} className="glass-panel p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧾</span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Claim Receipt Code</h3>
            <p className="text-[11px] text-slate-500">Ordered as guest? Enter the 8-character Claim Code from your bill to get points & streak progress!</p>
          </div>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={claimCode}
            onChange={(e) => setClaimCode(e.target.value)}
            placeholder="e.g. CK8A3F12"
            maxLength={10}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-black text-sm uppercase tracking-widest focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={claiming}
            className="px-5 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md transition-all disabled:opacity-50"
          >
            {claiming ? 'Claiming...' : 'Claim Points'}
          </button>
        </div>
      </form>

      <form onSubmit={handleSaveProfile} className="glass-panel p-6 space-y-5">
        
        {/* Full Name */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Full Name
          </label>
          <div className="relative">
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              className="w-full px-4 py-3 pl-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        {/* Email Address with OTP */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Email Address
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailOtpVerified(false);
                }}
                required
                className="w-full px-4 py-2.5 pl-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>

            {email.trim().toLowerCase() !== (user?.email || '').toLowerCase() && (
              <button
                type="button"
                onClick={handleSendEmailOtp}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md shadow-brand-500/20 whitespace-nowrap"
              >
                {emailOtpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            )}
          </div>

          {/* Email OTP Input */}
          {email.trim().toLowerCase() !== (user?.email || '').toLowerCase() && emailOtpSent && !emailOtpVerified && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                <span>Enter 6-Digit Email OTP</span>
                {demoEmailOtp && <span className="text-[10px] text-amber-600 font-extrabold">(Demo Code: {demoEmailOtp})</span>}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={emailOtpCode}
                  onChange={(e) => setEmailOtpCode(e.target.value)}
                  placeholder="e.g. 123456"
                  maxLength={6}
                  className="flex-1 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-black text-center tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleVerifyEmailOtp}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-lg shadow-sm"
                >
                  Verify Email
                </button>
              </div>
            </div>
          )}

          {emailOtpVerified && (
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> Email Verified with OTP
            </div>
          )}
        </div>

        {/* Mobile Number with OTP */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Mobile Number
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setPhoneOtpVerified(false);
                }}
                placeholder="+91 9876543210"
                className="w-full px-4 py-2.5 pl-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>

            {phone.trim() !== (user?.phone || '') && phone.trim() && (
              <button
                type="button"
                onClick={handleSendPhoneOtp}
                className="px-4 py-2.5 bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs rounded-xl shadow-md shadow-brand-500/20 whitespace-nowrap"
              >
                {phoneOtpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            )}
          </div>

          {/* Phone OTP Input */}
          {phone.trim() !== (user?.phone || '') && phoneOtpSent && !phoneOtpVerified && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl space-y-2">
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                <span>Enter 6-Digit Mobile OTP</span>
                {demoPhoneOtp && <span className="text-[10px] text-amber-600 font-extrabold">(Demo Code: {demoPhoneOtp})</span>}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={phoneOtpCode}
                  onChange={(e) => setPhoneOtpCode(e.target.value)}
                  placeholder="e.g. 123456"
                  maxLength={6}
                  className="flex-1 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-black text-center tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleVerifyPhoneOtp}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-lg shadow-sm"
                >
                  Verify Mobile
                </button>
              </div>
            </div>
          )}

          {phoneOtpVerified && (
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4" /> Mobile Number Verified with OTP
            </div>
          )}
        </div>

        {/* Date of Birth for Birthday Offer */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Date of Birth (Birthday Offer Eligibility) 🎂
          </label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          <p className="text-[10px] text-slate-400">
            Provides bill discount equal to your age on your birthday!
          </p>
        </div>

        {/* Student ID for Student Discount */}
        <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Student ID Number (10% Student Discount) 🎓
          </label>
          <input
            type="text"
            value={studentIdNumber}
            onChange={(e) => setStudentIdNumber(e.target.value)}
            placeholder="e.g. STU-2026-9812"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-xs focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          <p className="text-[10px] text-slate-400">
            Enter valid college/school ID to unlock 10% student discount (code: STUDENT10).
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white font-black text-sm rounded-xl shadow-lg shadow-brand-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-4"
        >
          {isSubmitting ? 'Saving Profile Details...' : 'Save & Update Profile'}
        </button>
      </form>
    </div>
  );
};
