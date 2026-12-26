import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout, type NavTab } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ClientsPage } from './pages/ClientsPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { DocumentFormModal } from './components/DocumentFormModal';
import { PaymentModal } from './components/PaymentModal';
import { supabase } from './lib/supabase';
import type { Client, CompanySettings, DocumentType, InvoiceDocument, PaymentRecord } from './types';

const PAGE_TITLES: Record<NavTab, string> = {
  dashboard: 'Dashboard',
  quotations: 'Quotations',
  invoices: 'Invoices',
  payments: 'Payment Receipts',
  clients: 'Clients',
  reports: 'Simple Reporting',
  users: 'User Management',
  settings: 'Company Settings',
};

function AppContent() {
  const { user, profile, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [clients, setClients] = useState<Client[]>([]);
  const [documents, setDocuments] = useState<InvoiceDocument[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [company, setCompany] = useState<CompanySettings | null>(null);

  const [docModal, setDocModal] = useState<{ type: DocumentType; doc: InvoiceDocument | null } | null>(null);
  const [paymentModalInv, setPaymentModalInv] = useState<InvoiceDocument | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    const [clientsRes, docsRes, paymentsRes, settingsRes] = await Promise.all([
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase
        .from('documents')
        .select('*, client:clients(*), items:document_items(*)')
        .order('created_at', { ascending: false }),
      supabase
        .from('payments')
        .select('*, invoice:documents(*, client:clients(*))')
        .order('created_at', { ascending: false }),
      supabase.from('company_settings').select('*').eq('id', 1).single(),
    ]);

    if (clientsRes.data) setClients(clientsRes.data as Client[]);
    if (docsRes.data) setDocuments(docsRes.data as InvoiceDocument[]);
    if (paymentsRes.data) setPayments(paymentsRes.data as PaymentRecord[]);
    if (settingsRes.data) setCompany(settingsRes.data as CompanySettings);
  }, [user]);

  useEffect(() => {
    if (user && profile?.status === 'active') {
      loadData();
    }
  }, [user, profile?.status, loadData]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        Loading FX Invoicing...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (profile && profile.status === 'inactive') {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: '8px' }}>Account Deactivated</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
            Your account is currently inactive. Please contact an administrator to restore access.
          </p>
          <button type="button" className="btn btn-secondary" onClick={signOut}>
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const quotations = documents.filter((d) => d.type === 'quotation');
  const invoices = documents.filter((d) => d.type === 'invoice');

  return (
    <Layout activeTab={activeTab} onSelectTab={setActiveTab} pageTitle={PAGE_TITLES[activeTab]}>
      {activeTab === 'dashboard' && (
        <DashboardPage
          documents={documents}
          payments={payments}
          company={company}
          onNavigate={setActiveTab}
          onNewQuotation={() => setDocModal({ type: 'quotation', doc: null })}
          onNewInvoice={() => setDocModal({ type: 'invoice', doc: null })}
        />
      )}

      {activeTab === 'quotations' && (
        <DocumentsPage
          type="quotation"
          documents={quotations}
          allDocuments={documents}
          company={company}
          onNew={() => setDocModal({ type: 'quotation', doc: null })}
          onEdit={(doc) => setDocModal({ type: 'quotation', doc })}
          onRecordPayment={() => {}}
          onRefresh={loadData}
        />
      )}

      {activeTab === 'invoices' && (
        <DocumentsPage
          type="invoice"
          documents={invoices}
          allDocuments={documents}
          company={company}
          onNew={() => setDocModal({ type: 'invoice', doc: null })}
          onEdit={(doc) => setDocModal({ type: 'invoice', doc })}
          onRecordPayment={(inv) => setPaymentModalInv(inv)}
          onRefresh={loadData}
        />
      )}

      {activeTab === 'payments' && (
        <PaymentsPage
          payments={payments}
          invoices={invoices}
          company={company}
          onRecordPayment={(inv) => setPaymentModalInv(inv)}
          onRefresh={loadData}
        />
      )}

      {activeTab === 'clients' && <ClientsPage clients={clients} onRefresh={loadData} />}

      {activeTab === 'reports' && (
        <ReportsPage documents={documents} payments={payments} company={company} />
      )}

      {activeTab === 'users' && profile?.role === 'admin' && <UsersPage />}

      {activeTab === 'settings' && profile?.role === 'admin' && (
        <SettingsPage company={company} onRefresh={loadData} />
      )}

      {docModal && (
        <DocumentFormModal
          type={docModal.type}
          editingDoc={docModal.doc}
          clients={clients}
          existingNumbers={documents
            .filter((d) => d.type === docModal.type)
            .map((d) => d.doc_number)}
          company={company}
          onClose={() => setDocModal(null)}
          onSaved={loadData}
        />
      )}

      {paymentModalInv && (
        <PaymentModal
          invoice={paymentModalInv}
          existingReceiptNumbers={payments.map((p) => p.receipt_number)}
          onClose={() => setPaymentModalInv(null)}
          onSaved={loadData}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
