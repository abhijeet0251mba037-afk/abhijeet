import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { OrdersPage } from './pages/OrdersPage';
import { RodtepPage } from './pages/RodtepPage';
import { AmazonGlobalPage } from './pages/AmazonGlobalPage';
import { ShippingPage } from './pages/ShippingPage';
import { ProfilePage } from './pages/ProfilePage';
import type {
  DocStatus,
  ExportOrder,
  PageRoute,
  RodtepCalculation,
  ShipmentStatus,
  ToastMessage,
  UserProfile,
} from './types';
import { DEMO_PROFILE } from './data/demoData';
import { computeDocStatus } from './utils/format';
import {
  createCloudOrder,
  createCloudRodtep,
  createInitialUserProfile,
  deleteCloudOrder,
  deleteCloudRodtep,
  fetchUserOrders,
  fetchUserProfile,
  fetchUserRodtep,
  loadLocalOrders,
  loadLocalProfile,
  loadLocalRodtep,
  resetLocalDemoData,
  saveLocalOrders,
  saveLocalProfile,
  saveLocalRodtep,
  updateCloudOrderChecklist,
  updateCloudOrderStatus,
  updateUserOnboarding,
  updateUserProfileFields,
} from './services/storageService';

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function ExportMitraApp() {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [activePage, setActivePage] = useState<PageRoute>('dashboard');
  const [selectedDocOrderId, setSelectedDocOrderId] = useState<string | null>(null);
  const [addOrderSignal, setAddOrderSignal] = useState(0);

  const [dataLoading, setDataLoading] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(() => loadLocalProfile());
  const [orders, setOrders] = useState<ExportOrder[]>(() => loadLocalOrders());
  const [rodtepCalculations, setRodtepCalculations] = useState<RodtepCalculation[]>(() =>
    loadLocalRodtep()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = makeLocalId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadDemoWorkspace = useCallback(() => {
    const localProfile = loadLocalProfile();
    const localOrders = loadLocalOrders();
    const localRodtep = loadLocalRodtep();
    setProfile(localProfile);
    setOrders(localOrders);
    setRodtepCalculations(localRodtep);
    setSelectedDocOrderId(localOrders[0]?.id ?? null);
  }, []);

  const loadCloudWorkspace = useCallback(
    async (firebaseUser: User) => {
      setDataLoading(true);
      try {
        const [cloudProfile, cloudOrders, cloudRodtep] = await Promise.all([
          fetchUserProfile(firebaseUser.uid),
          fetchUserOrders(firebaseUser.uid),
          fetchUserRodtep(firebaseUser.uid),
        ]);

        if (cloudProfile) {
          setProfile(cloudProfile);
        } else {
          const starter: UserProfile = {
            ownerId: firebaseUser.uid,
            businessName: firebaseUser.displayName
              ? `${firebaseUser.displayName} Exports`
              : 'My MSME Business',
            ownerName: firebaseUser.displayName || '',
            email: firebaseUser.email || '',
            phone: '',
            city: '',
            gstNumber: '',
            iecNumber: '',
            selectedMarketplaces: [],
            completedOnboardingSteps: [],
          };
          setProfile(starter);
          if (firebaseUser.emailVerified) {
            await createInitialUserProfile(firebaseUser.uid, starter);
          }
        }

        setOrders(cloudOrders);
        setRodtepCalculations(cloudRodtep);
        setSelectedDocOrderId(cloudOrders[0]?.id ?? null);
      } catch (err) {
        console.error('Failed to load cloud workspace:', err);
        notify('error', 'Could not load cloud records. Please check your connection and permissions.');
      } finally {
        setDataLoading(false);
      }
    },
    [notify]
  );

  // Subscribe to Firebase Auth state changes
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      setIsDemoMode(true);
      loadDemoWorkspace();
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemoMode(false);
        setShowAuthScreen(false);
        void loadCloudWorkspace(firebaseUser);
      } else {
        setIsDemoMode(true);
        loadDemoWorkspace();
      }
    });

    return unsubscribe;
  }, [loadCloudWorkspace, loadDemoWorkspace]);

  const canWriteCloud = Boolean(!isDemoMode && user && user.emailVerified);
  const needsEmailVerification = Boolean(!isDemoMode && user && !user.emailVerified);

  const guardUnverifiedCloud = (): boolean => {
    if (needsEmailVerification) {
      notify(
        'info',
        'Please verify your email address to save changes to your account. Click "Resend Link" in the top banner.'
      );
      return true;
    }
    return false;
  };

  // ---------- Mutation Handlers (Cloud or Local Demo Mode) ----------

  const handleCreateOrder = async (
    payload: Omit<ExportOrder, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ExportOrder | null> => {
    if (guardUnverifiedCloud()) return null;

    const newOrder: ExportOrder = {
      ...payload,
      id: makeLocalId('ord'),
      isDemo: isDemoMode,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (canWriteCloud && user) {
      try {
        await createCloudOrder(user.uid, newOrder);
      } catch {
        notify('error', 'Could not save order to your account.');
        return null;
      }
    } else {
      const next = [newOrder, ...orders];
      saveLocalOrders(next);
    }

    setOrders((prev) => [newOrder, ...prev]);
    setSelectedDocOrderId(newOrder.id);
    return newOrder;
  };

  const handleUpdateChecklist = async (
    orderId: string,
    completedDocs: string[],
    notRequiredDocs: string[]
  ) => {
    if (guardUnverifiedCloud()) return;

    const nextDocStatus = computeDocStatus(completedDocs, notRequiredDocs);

    if (canWriteCloud && user) {
      try {
        await updateCloudOrderChecklist(
          user.uid,
          orderId,
          completedDocs,
          notRequiredDocs,
          nextDocStatus
        );
      } catch {
        notify('error', 'Could not update document checklist.');
        return;
      }
    }

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              completedDocs,
              notRequiredDocs,
              docStatus: nextDocStatus,
              updatedAt: new Date().toISOString(),
            }
          : o
      );
      if (isDemoMode) saveLocalOrders(next);
      return next;
    });
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    shipmentStatus: ShipmentStatus,
    docStatus: DocStatus,
    notes: string
  ) => {
    if (guardUnverifiedCloud()) return;

    if (canWriteCloud && user) {
      try {
        await updateCloudOrderStatus(user.uid, orderId, shipmentStatus, docStatus, notes);
      } catch {
        notify('error', 'Could not update order status.');
        return;
      }
    }

    setOrders((prev) => {
      const next = prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              shipmentStatus,
              docStatus,
              notes,
              updatedAt: new Date().toISOString(),
            }
          : o
      );
      if (isDemoMode) saveLocalOrders(next);
      return next;
    });
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (guardUnverifiedCloud()) return;

    if (canWriteCloud && user) {
      try {
        await deleteCloudOrder(user.uid, orderId);
      } catch {
        notify('error', 'Could not delete order from your account.');
        return;
      }
    }

    setOrders((prev) => {
      const next = prev.filter((o) => o.id !== orderId);
      if (isDemoMode) saveLocalOrders(next);
      if (selectedDocOrderId === orderId) {
        setSelectedDocOrderId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleSaveRodtep = async (
    payload: Omit<RodtepCalculation, 'id' | 'createdAt'>
  ) => {
    if (guardUnverifiedCloud()) return;

    const newCalc: RodtepCalculation = {
      ...payload,
      id: makeLocalId('rodtep'),
      createdAt: new Date().toISOString(),
    };

    if (canWriteCloud && user) {
      try {
        await createCloudRodtep(user.uid, newCalc);
      } catch {
        notify('error', 'Could not save RoDTEP estimate.');
        return;
      }
    }

    setRodtepCalculations((prev) => {
      const next = [newCalc, ...prev];
      if (isDemoMode) saveLocalRodtep(next);
      return next;
    });
  };

  const handleDeleteRodtep = async (calcId: string) => {
    if (guardUnverifiedCloud()) return;

    if (canWriteCloud && user) {
      try {
        await deleteCloudRodtep(user.uid, calcId);
      } catch {
        notify('error', 'Could not delete estimate.');
        return;
      }
    }

    setRodtepCalculations((prev) => {
      const next = prev.filter((c) => c.id !== calcId);
      if (isDemoMode) saveLocalRodtep(next);
      return next;
    });
  };

  const handleToggleMarketplace = async (code: string) => {
    if (guardUnverifiedCloud()) return;

    const current = new Set(profile.selectedMarketplaces);
    if (current.has(code)) current.delete(code);
    else current.add(code);
    const updated = Array.from(current);

    if (canWriteCloud && user) {
      try {
        await updateUserOnboarding(
          user.uid,
          updated,
          profile.completedOnboardingSteps,
          profile
        );
      } catch {
        notify('error', 'Could not save marketplace selection.');
        return;
      }
    }

    setProfile((prev) => {
      const next = { ...prev, selectedMarketplaces: updated };
      if (isDemoMode) saveLocalProfile(next);
      return next;
    });
  };

  const handleToggleOnboardingStep = async (stepId: string) => {
    if (guardUnverifiedCloud()) return;

    const current = new Set(profile.completedOnboardingSteps);
    if (current.has(stepId)) current.delete(stepId);
    else current.add(stepId);
    const updated = Array.from(current);

    if (canWriteCloud && user) {
      try {
        await updateUserOnboarding(
          user.uid,
          profile.selectedMarketplaces,
          updated,
          profile
        );
      } catch {
        notify('error', 'Could not save onboarding progress.');
        return;
      }
    }

    setProfile((prev) => {
      const next = { ...prev, completedOnboardingSteps: updated };
      if (isDemoMode) saveLocalProfile(next);
      return next;
    });
  };

  const handleSaveProfile = async (
    fields: Pick<
      UserProfile,
      'businessName' | 'ownerName' | 'email' | 'phone' | 'city' | 'gstNumber' | 'iecNumber'
    >
  ) => {
    if (guardUnverifiedCloud()) return;

    if (canWriteCloud && user) {
      try {
        await updateUserProfileFields(user.uid, fields, profile);
      } catch {
        notify('error', 'Could not save business profile to your account.');
        return;
      }
    }

    setProfile((prev) => {
      const next = { ...prev, ...fields };
      if (isDemoMode) saveLocalProfile(next);
      return next;
    });
  };

  const handleResetDemoData = () => {
    const fresh = resetLocalDemoData();
    setProfile(fresh.profile);
    setOrders(fresh.orders);
    setRodtepCalculations(fresh.rodtep);
    setSelectedDocOrderId(fresh.orders[0]?.id ?? null);
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      notify('success', 'Verification email sent. Check your inbox and spam folder.');
    } catch {
      notify('error', 'Please wait a moment before requesting another verification email.');
    }
  };

  const handleRefreshVerification = async () => {
    if (!user) return;
    try {
      await user.reload();
      await user.getIdToken(true);
      if (user.emailVerified) {
        notify('success', 'Email verified! Your changes now sync with your account.');
        setUser(auth?.currentUser ?? user);
        await loadCloudWorkspace(user);
      } else {
        notify('info', 'Email is not verified yet. Please click the link sent to your inbox.');
      }
    } catch {
      notify('error', 'Could not refresh verification status.');
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseConfigured || !auth) {
      notify('info', 'Google Sign-In is unavailable right now. You are in Demo Mode.');
      return;
    }
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      notify(
        'success',
        cred.user.displayName
          ? `Welcome, ${cred.user.displayName}!`
          : `Signed in with Google.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('auth/popup-closed-by-user')) {
        notify('error', 'Google Sign-In could not complete. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      notify('info', 'Signed out. Switched back to Demo Mode.');
      setActivePage('dashboard');
    } catch {
      notify('error', 'Failed to sign out.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#0B2545] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Loading ExportMitra...</p>
        </div>
      </div>
    );
  }

  if (showAuthScreen) {
    return (
      <>
        <AuthPage
          onEnterDemo={() => {
            setShowAuthScreen(false);
            setIsDemoMode(true);
          }}
          onCancelToApp={() => setShowAuthScreen(false)}
          onAuthSuccess={(email) => {
            setShowAuthScreen(false);
            notify(
              'success',
              email ? `Signed in as ${email}.` : 'Signed in successfully.'
            );
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const displayName = isDemoMode
    ? DEMO_PROFILE.ownerName && profile.ownerName
      ? profile.ownerName
      : 'Demo Exporter'
    : profile.ownerName || user?.displayName || user?.email?.split('@')[0] || 'Exporter';

  return (
    <Layout
      activePage={activePage}
      onNavigate={setActivePage}
      isDemoMode={isDemoMode}
      userEmail={user?.email ?? null}
      userDisplayName={user?.displayName ?? null}
      userPhotoURL={user?.photoURL ?? null}
      signingIn={signingIn}
      businessName={profile.businessName}
      needsEmailVerification={needsEmailVerification}
      onResendVerification={() => void handleResendVerification()}
      onRefreshVerification={() => void handleRefreshVerification()}
      onGoogleSignIn={() => void handleGoogleSignIn()}
      onOpenAuth={() => setShowAuthScreen(true)}
      onLogout={() => void handleLogout()}
      onNewOrder={() => {
        setActivePage('orders');
        setAddOrderSignal((n) => n + 1);
      }}
    >
      {dataLoading ? (
        <div className="space-y-4">
          <div className="h-40 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
            <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
            <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          </div>
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : activePage === 'dashboard' ? (
        <DashboardPage
          ownerName={displayName}
          businessName={profile.businessName}
          orders={orders}
          rodtepCalculations={rodtepCalculations}
          completedOnboardingSteps={profile.completedOnboardingSteps}
          isDemoMode={isDemoMode}
          signingIn={signingIn}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onNavigate={setActivePage}
          onSelectOrderForDocs={(orderId) => {
            setSelectedDocOrderId(orderId);
            setActivePage('documentation');
          }}
        />
      ) : activePage === 'documentation' ? (
        <DocumentationPage
          orders={orders}
          selectedOrderId={selectedDocOrderId}
          profile={profile}
          onSelectOrder={setSelectedDocOrderId}
          onCreateOrder={handleCreateOrder}
          onUpdateChecklist={handleUpdateChecklist}
          onNotify={notify}
        />
      ) : activePage === 'orders' ? (
        <OrdersPage
          orders={orders}
          isDemoMode={isDemoMode}
          openAddModalSignal={addOrderSignal}
          onCreateOrder={handleCreateOrder}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={handleDeleteOrder}
          onOpenChecklist={(orderId) => {
            setSelectedDocOrderId(orderId);
            setActivePage('documentation');
          }}
          onNotify={notify}
        />
      ) : activePage === 'rodtep' ? (
        <RodtepPage
          calculations={rodtepCalculations}
          isDemoMode={isDemoMode}
          onSaveCalculation={handleSaveRodtep}
          onDeleteCalculation={handleDeleteRodtep}
          onNotify={notify}
        />
      ) : activePage === 'amazon' ? (
        <AmazonGlobalPage
          selectedMarketplaces={profile.selectedMarketplaces}
          completedSteps={profile.completedOnboardingSteps}
          onToggleMarketplace={handleToggleMarketplace}
          onToggleStep={handleToggleOnboardingStep}
        />
      ) : activePage === 'shipping' ? (
        <ShippingPage />
      ) : (
        <ProfilePage
          profile={profile}
          isDemoMode={isDemoMode}
          onSaveProfile={handleSaveProfile}
          onResetDemoData={handleResetDemoData}
          onNotify={notify}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ExportMitraApp />
    </ErrorBoundary>
  );
}
