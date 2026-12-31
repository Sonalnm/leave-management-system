import { useEffect, useState } from 'react';
import { Save, Mail, Building2, BadgeCheck, Calendar, Phone, User } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { employeeService } from '../services/employeeService';
import { extractErrorMessage, formatDate, getInitials } from '../utils/formatters';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const ProfilePage = () => {
  const { updateUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await employeeService.getProfile();
        setProfile(res.profile);
        setName(res.profile.name || '');
        setPhone(res.profile.phone || '');
        setDesignation(res.profile.designation || '');
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load profile.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await employeeService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
      });
      setProfile(res.profile);
      updateUser(res.profile);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile..." />;
  if (!profile) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Identity Card */}
      <div className="card p-6 text-center space-y-4">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-navy-900 text-white text-2xl font-bold shadow-md">
          {getInitials(profile.name)}
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{profile.name}</h2>
          <p className="text-sm text-slate-500">{profile.designation}</p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Active Account
          </span>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3 text-left text-sm">
          <div className="flex items-center gap-3 text-slate-600">
            <Mail className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="truncate">{profile.email}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-600">
            <BadgeCheck className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Employee ID: {profile.employeeId}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-600">
            <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
            <span>{profile.department}</span>
          </div>
          <div className="flex items-center gap-3 text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Joined {formatDate(profile.joiningDate)}</span>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <div className="lg:col-span-2 card p-6 sm:p-8">
        <h3 className="text-base font-bold text-slate-900">Personal Information</h3>
        <p className="text-sm text-slate-500 mt-0.5 mb-6">
          Update your contact information. Email, Employee ID, and department are managed by HR.
        </p>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="label-text flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="label-text flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="profile-designation" className="label-text">
                Designation
              </label>
              <input
                id="profile-designation"
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="label-text">Department (Read-only)</label>
              <input type="text" value={profile.department} className="input-field" disabled />
            </div>

            <div>
              <label className="label-text">Email Address (Read-only)</label>
              <input type="email" value={profile.email} className="input-field" disabled />
            </div>

            <div>
              <label className="label-text">Employee ID (Read-only)</label>
              <input type="text" value={profile.employeeId} className="input-field" disabled />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button type="submit" disabled={saving} className="btn-primary px-6">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
