import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldAlert, Store, QrCode, Eye, CheckCircle2, XCircle, AlertTriangle, LifeBuoy, FileText, Settings, TrendingUp, DollarSign, Search } from 'lucide-react';

export const SuperAdminDashboard: React.FC = () => {
  const { businesses, updateBusinessStatus, updateBusinessSubscription, tickets, updateTicketStatus, auditLogs } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'businesses' | 'subscriptions' | 'support' | 'logs'>('overview');
  const [searchTerm, setSearchTerm] = useState('');

  // Stats calculation
  const totalBusinesses = businesses.length;
  const activeBusinesses = businesses.filter(b => b.status === 'active').length;
  const pendingBusinesses = businesses.filter(b => b.status === 'pending').length;
  const totalViews = businesses.reduce((acc, b) => acc + b.stats.totalViews, 0);
  const totalQrScans = businesses.reduce((acc, b) => acc + b.stats.qrScans, 0);

  const filteredBusinesses = businesses.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#08261B] flex flex-col md:flex-row">
      
      {/* Admin Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#08261B] text-white p-6 space-y-6 shrink-0 border-r border-[#0F3D2E]">
        <div className="flex items-center gap-3 pb-6 border-b border-[#0F3D2E]">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="font-extrabold text-base">Super Admin</h2>
            <p className="text-xs text-gray-400">AMAL Control Center</p>
          </div>
        </div>

        <nav className="space-y-1.5 text-sm">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'overview' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <TrendingUp className="w-4 h-4 text-amber-400" /> Platform Overview
          </button>
          <button
            onClick={() => setActiveTab('businesses')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'businesses' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <Store className="w-4 h-4 text-emerald-400" /> Businesses ({totalBusinesses})
          </button>
          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'subscriptions' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <DollarSign className="w-4 h-4 text-green-400" /> Subscriptions & Plans
          </button>
          <button
            onClick={() => setActiveTab('support')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'support' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <LifeBuoy className="w-4 h-4 text-blue-400" /> Support Tickets ({tickets.filter(t => t.status === 'open').length})
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all ${activeTab === 'logs' ? 'bg-[#15803D] text-white shadow-lg' : 'text-gray-300 hover:bg-[#0F3D2E]'}`}
          >
            <FileText className="w-4 h-4 text-purple-400" /> Audit Logs
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 sm:p-10 space-y-8 overflow-y-auto">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Platform Intelligence Dashboard</h1>
              <p className="text-sm text-gray-600">Real-time metrics across Jimma hospitality businesses and customer engagement.</p>
            </div>

            {/* Bento Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Businesses</span>
                  <Store className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="text-3xl font-black text-[#08261B]">{totalBusinesses}</div>
                <div className="text-xs text-emerald-600 font-semibold">{activeBusinesses} Active • {pendingBusinesses} Pending</div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Menu Views</span>
                  <Eye className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-3xl font-black text-[#08261B]">{totalViews.toLocaleString()}</div>
                <div className="text-xs text-blue-600 font-semibold">+18% this month</div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">QR Code Scans</span>
                  <QrCode className="w-5 h-5 text-purple-600" />
                </div>
                <div className="text-3xl font-black text-[#08261B]">{totalQrScans.toLocaleString()}</div>
                <div className="text-xs text-purple-600 font-semibold">Mobile browser visits</div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Estimated MRR (ETB)</span>
                  <DollarSign className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-3xl font-black text-[#08261B]">12,500 ETB</div>
                <div className="text-xs text-amber-600 font-semibold">Subscription revenue</div>
              </div>

            </div>

            {/* Recent Pending Business Approvals */}
            <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-200 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-lg text-[#08261B]">Pending Business Registrations</h3>
                  <p className="text-xs text-gray-500">Review and approve new hospitality accounts requesting access.</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {pendingBusinesses} Pending Review
                </span>
              </div>

              <div className="divide-y divide-gray-100">
                {businesses.filter(b => b.status === 'pending').length === 0 ? (
                  <p className="text-sm text-gray-500 py-4 text-center">No pending business registrations at this moment.</p>
                ) : (
                  businesses.filter(b => b.status === 'pending').map(biz => (
                    <div key={biz.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <img src={biz.logoUrl} alt={biz.name} className="w-12 h-12 rounded-xl object-cover" />
                        <div>
                          <h4 className="font-bold text-base text-[#08261B]">{biz.name}</h4>
                          <p className="text-xs text-gray-500">{biz.category} • {biz.address} • Phone: {biz.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateBusinessStatus(biz.id, 'active')}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Approve
                        </button>
                        <button
                          onClick={() => updateBusinessStatus(biz.id, 'rejected')}
                          className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* BUSINESSES TAB */}
        {activeTab === 'businesses' && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black text-[#08261B]">Registered Businesses</h1>
                <p className="text-sm text-gray-600">Manage all tenant accounts, subscription tiers, and access privileges.</p>
              </div>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search businesses..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D] bg-white w-full sm:w-64"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#08261B] text-white text-xs uppercase tracking-wider">
                      <th className="p-4">Business Name</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Subscription</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Stats</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {filteredBusinesses.map(biz => (
                      <tr key={biz.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 flex items-center gap-3">
                          <img src={biz.logoUrl} alt={biz.name} className="w-10 h-10 rounded-lg object-cover" />
                          <div>
                            <div className="font-bold text-[#08261B]">{biz.name}</div>
                            <div className="text-xs text-gray-500">{biz.address}</div>
                          </div>
                        </td>
                        <td className="p-4 text-gray-600 font-medium">{biz.category}</td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                            {biz.subscriptionTier}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${biz.status === 'active' ? 'bg-green-100 text-green-800' : biz.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                            {biz.status}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-gray-600">
                          <div>Views: {biz.stats.totalViews}</div>
                          <div>Scans: {biz.stats.qrScans}</div>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          {biz.status === 'active' ? (
                            <button
                              onClick={() => updateBusinessStatus(biz.id, 'suspended')}
                              className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              onClick={() => updateBusinessStatus(biz.id, 'active')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold text-xs"
                            >
                              Activate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SUBSCRIPTIONS TAB */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Subscription & Tier Management</h1>
              <p className="text-sm text-gray-600">Upgrade or configure tenant subscription plans and feature limits.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {businesses.map(biz => (
                <div key={biz.id} className="bg-white rounded-2xl p-6 shadow-xl border border-gray-200 space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#15803D] uppercase">{biz.category}</span>
                      <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">{biz.subscriptionTier}</span>
                    </div>
                    <h3 className="font-extrabold text-lg text-[#08261B]">{biz.name}</h3>
                    <p className="text-xs text-gray-500">Expires: {biz.subscriptionExpires}</p>
                  </div>

                  <div className="pt-4 border-t border-gray-100 space-y-2">
                    <label className="block text-xs font-bold text-gray-700 uppercase">Change Tier</label>
                    <select
                      value={biz.subscriptionTier}
                      onChange={(e) => updateBusinessSubscription(biz.id, e.target.value as any, biz.subscriptionExpires)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white font-bold"
                    >
                      <option value="STANDARD">STANDARD (1,200 ETB)</option>
                      <option value="PREMIUM">PREMIUM (2,800 ETB)</option>
                      <option value="PREMIUM++">PREMIUM++ (5,500 ETB)</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUPPORT TAB */}
        {activeTab === 'support' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Customer Support Management</h1>
              <p className="text-sm text-gray-600">Handle inquiries and assistance requests from business owners.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 space-y-6">
              {tickets.map(ticket => (
                <div key={ticket.id} className="p-4 rounded-xl border border-gray-200 space-y-3 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#08261B]">{ticket.businessName}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${ticket.priority === 'high' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                        {ticket.priority} priority
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">{ticket.createdAt}</span>
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-[#08261B]">{ticket.subject}</h4>
                    <p className="text-xs text-gray-600 mt-1">{ticket.message}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${ticket.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                      {ticket.status}
                    </span>
                    <div className="space-x-2">
                      {ticket.status === 'open' && (
                        <button
                          onClick={() => updateTicketStatus(ticket.id, 'in_progress')}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs"
                        >
                          Mark In Progress
                        </button>
                      )}
                      <button
                        onClick={() => updateTicketStatus(ticket.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AUDIT LOGS TAB */}
        {activeTab === 'logs' && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="text-3xl font-black text-[#08261B]">Audit Logs & Security Monitoring</h1>
              <p className="text-sm text-gray-600">Track all administrative actions, data changes, and security events.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#08261B] text-white text-xs uppercase tracking-wider">
                      <th className="p-4">Timestamp</th>
                      <th className="p-4">Action</th>
                      <th className="p-4">Actor</th>
                      <th className="p-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {auditLogs.map(log => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="p-4 text-xs font-medium text-gray-500">{log.timestamp}</td>
                        <td className="p-4 font-bold text-[#15803D]">{log.action}</td>
                        <td className="p-4 text-gray-700 font-semibold">{log.actor}</td>
                        <td className="p-4 text-gray-600">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>

    </div>
  );
};
